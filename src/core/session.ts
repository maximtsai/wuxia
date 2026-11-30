import {
  FULL_RECOVERY_PRICE,
  newWorld,
  roomBounds,
  portalStage,
  portals,
  TEA_BONUS,
} from '../content/world';
import { roomArt } from '../content/roomArt';
import {
  CRIT_BASE,
  CRIT_CAP,
  CRIT_MULTIPLIER,
  CRIT_PER_SPEED,
  ENTRY_ENERGY,
  WOUNDED_PACE,
} from '../content/balance';
import { enemyTypes, type EnemyMove, type EnemyType } from '../content/enemies';
import { campaignReason, completeStage, travelThroughDoorway } from './world';
import { frameSeconds } from './time';
import {
  potions,
  foods,
  shields,
  WARD_REDUCTION,
  WARD_ATTACKS,
  VICIOUS_MULTIPLIER,
  CLEANSE_TURNS,
  FIERY_DAMAGE,
  FIERY_BURN_TURNS,
  type ItemId,
  type PotionId,
  type FoodId,
} from '../content/catalog';
import {
  skills,
  encounters,
  type SkillId,
  type Skill,
  type CombatAction,
} from '../content/phase2';
import {
  syncStats,
  effectiveSpeed,
  playerDefense,
  addExperience,
  effectiveSkill,
  hasSkill,
  earnedSkillPoints,
  giveItem,
  heldWeapon,
  needsGold,
  owns,
  wear,
} from './progression';
import { t } from '../text';
import type { Player, Session, Battle, Fighter, Status, Intent } from './types';
import {
  addShadowToOrder,
  createOpeningOrder,
  livingCycle,
} from './combat/turnOrder';
import { recordCombatEvent } from './combat/events';
import {
  BASIC_ATTACK_QI_GAIN,
  BURN_SHARE,
  STATUS_TURNS,
  VULNERABLE_FACTOR,
  WEAKEN_FACTOR,
  basicAttack,
  calculateActionPower,
} from './combat/actions';
import { copyTreeProgress, newTreeProgress } from './tree/allocation';
import { hasTreeFlag } from './tree/effects';
export type { Player, Session, Battle, Bottle } from './types';
export const copyPlayer = (p: Player): Player => ({
  ...p,
  bag: [...p.bag],
  bottles: p.bottles.map((b) => ({ ...b })),
  potionSlots: [...p.potionSlots],
  tree: copyTreeProgress(p.tree),
});
export function newSession(): Session {
  const p: Player = {
    life: 75,
    mana: 75,
    energy: 50,
    maxLife: 75,
    maxMana: 75,
    maxEnergy: 50,
    classId: null,
    level: 1,
    weapon: 'starter',
    armour: null,
    shield: null,
    head: null,
    bag: [],
    gold: 0,
    xp: 0,
    wins: 0,
    strength: 15,
    speed: 15,
    // Bottles come with the class (see `selectClass`).
    bottles: [],
    potionSlots: [null, null],
    tree: newTreeProgress(),
  };
  return {
    world: newWorld(),
    player: p,
    battle: null,
    levelUp: null,
    encounterResult: null,
    position: { x: 580, y: 590 },
    log: [
      `Choose a class. Walking is free. Gate fights cost ${ENTRY_ENERGY} Energy.`,
    ],
  };
}
function log(s: Session, message: string) {
  s.log = [...s.log.slice(-39), message];
}
export function criticalChance(speed: number) {
  return Math.min(CRIT_CAP, CRIT_BASE + Math.max(0, speed) * CRIT_PER_SPEED);
}
const definition = (s: Session) => encounters[s.battle!.encounterId];
function fighter(s: Session, id: string) {
  return (
    s.battle!.enemies.find((e) => e.id === id) ??
    (s.battle!.shadow?.id === id ? s.battle!.shadow : undefined)
  );
}
/** Display name for log lines: "You" for the player, otherwise the fighter's name. */
function nameOf(s: Session, id: string) {
  return id === 'player' ? 'You' : (fighter(s, id)?.name ?? id);
}
function alive(s: Session, id: string) {
  return id === 'player' ? s.player.life > 0 : (fighter(s, id)?.life ?? 0) > 0;
}
/**
 * The enemy's next move, chosen from its type's data: a move whose condition
 * holds comes first, otherwise the next legal step of its pattern.
 */
function chooseIntent(s: Session, e: Fighter): Intent {
  const b = s.battle!,
    t: EnemyType = enemyTypes[e.type ?? 'brawler'],
    living = b.enemies.filter((v) => v.life > 0),
    weakest = [...living].sort(
      (a, c) => a.life / a.maxLife - c.life / c.maxLife,
    )[0];
  const legal = (id: string) => {
    const m = t.moves[id];
    if ((m.cost ?? 0) > e.mana) return false;
    if (m.once && e.used?.includes(id)) return false;
    if (m.buff?.cap !== undefined && (e.stacks?.[m.name] ?? 0) >= m.buff.cap)
      return false;
    if (m.kind === 'heal') {
      const target = m.target === 'self' ? e : weakest;
      if (target.life >= target.maxLife) return false;
    }
    return true;
  };
  const holds = (m: EnemyMove) => {
    const w = m.when;
    if (!w) return false;
    if (
      w.allyBelow !== undefined &&
      weakest.life >= weakest.maxLife * w.allyBelow
    )
      return false;
    if (w.selfBelow !== undefined && e.life >= e.maxLife * w.selfBelow)
      return false;
    if (w.playerShielded && b.playerShield <= 0) return false;
    return true;
  };
  let id = Object.keys(t.moves).find((k) => holds(t.moves[k]) && legal(k));
  if (!id) {
    // An elite may fight to its own pattern.
    const pattern = (e.elite && t.elitePattern) || t.pattern,
      n = pattern.length,
      from = e.step ?? 0;
    for (let i = 0; i < n; i++) {
      const k = pattern[(from + i) % n];
      if (!t.moves[k].when && legal(k)) {
        id = k;
        e.step = from + i + 1;
        break;
      }
    }
  }
  id ??= Object.keys(t.moves).find((k) => t.moves[k].kind === 'strike');
  if (!id)
    return {
      name: 'Strike',
      kind: 'physical',
      target: 'player',
      power: e.damage,
      cost: 0,
    };
  const m = t.moves[id],
    power = m.power ?? 1,
    kind: Intent['kind'] =
      m.kind === 'strike' ? 'physical' : m.kind === 'qi' ? 'magic' : m.kind;
  // Heavy blows go for a summoned shadow first. A covering guard goes on
  // the weakest other living ally.
  const others = living.filter((v) => v.id !== e.id),
    covered = [...others].sort(
      (a, c) => a.life / a.maxLife - c.life / c.maxLife,
    )[0];
  const target =
    m.kind === 'guard' && m.target === 'ally' && covered
      ? covered.id
      : m.kind === 'heal'
        ? m.target === 'self'
          ? e.id
          : weakest.id
        : m.kind === 'guard' ||
            m.kind === 'buff' ||
            m.kind === 'rest' ||
            m.kind === 'aim' ||
            m.kind === 'focus'
          ? e.id
          : m.kind === 'strike' && power >= 1.6 && b.shadow && b.shadow.life > 0
            ? 'shadow'
            : 'player';
  return {
    name: m.name,
    kind,
    target,
    power:
      m.kind === 'heal'
        ? Math.round(e.maxLife * power)
        : m.kind === 'guard'
          ? (m.shield ?? Math.max(12, Math.round(e.maxShield * power)))
          : m.kind === 'buff' ||
              m.kind === 'rest' ||
              m.kind === 'aim' ||
              m.kind === 'focus'
            ? 0
            : Math.round(e.damage * power),
    cost: m.cost ?? 0,
    move: id,
    hits: m.hits,
    status: m.status,
    statusTurns: m.statusTurns,
    selfStatus: m.selfStatus,
    selfStatusTurns: m.selfStatusTurns,
    throughShield: m.throughShield,
    finisher: m.finisher,
    shieldBreak: m.shieldBreak
      ? Math.round(e.damage * m.shieldBreak)
      : undefined,
  };
}
/** Applies a move's persistent self-buff and returns its new stack count. */
function applyBuff(
  e: Fighter,
  id: string,
  buff: NonNullable<EnemyMove['buff']>,
) {
  e.stacks ??= {};
  e.buffs ??= {};
  const stacks = (e.stacks[id] ?? 0) + 1;
  // A buff that wears off is renewed by every use, even at its cap.
  e.buffs[id] = { stat: buff.stat, amount: buff.amount, left: buff.turns };
  if (buff.cap !== undefined && stacks > buff.cap) return stacks - 1;
  e.stacks[id] = stacks;
  refreshBuffs(e);
  return stacks;
}
/** Sets damage and defense from the base and every buff stack it holds. */
function refreshBuffs(e: Fighter) {
  let damage = 0,
    defense = 0;
  for (const [id, n] of Object.entries(e.stacks ?? {})) {
    const buff = e.buffs?.[id];
    if (!buff || n <= 0) continue;
    if (buff.stat === 'damage') damage += buff.amount * n;
    else defense += buff.amount * n;
  }
  e.damage = Math.round((e.baseDamage ?? e.damage) * (1 + damage));
  e.defense = (e.baseDefense ?? e.defense) + defense;
}
/** Counts down a fighter's buffs that wear off; spent ones drop every stack. */
function tickBuffs(s: Session, e: Fighter) {
  let changed = false;
  for (const [id, buff] of Object.entries(e.buffs ?? {})) {
    if (buff.left === undefined || !e.stacks?.[id]) continue;
    buff.left--;
    if (buff.left > 0) continue;
    e.stacks[id] = 0;
    changed = true;
    log(s, `${e.name}: ${id} wore off.`);
  }
  if (changed) refreshBuffs(e);
}
const motionForKind: Record<Intent['kind'], string> = {
  physical: 'attack',
  magic: 'bolt',
  heal: 'qi',
  guard: 'guard',
  buff: 'qi',
  drain: 'bolt',
  rest: 'idle',
  aim: 'aim',
  focus: 'qi',
};
/** Chooses a next move for every living enemy that has none yet. */
function setIntents(s: Session) {
  for (const e of s.battle!.enemies.filter((e) => e.life > 0))
    s.battle!.intents[e.id] ??= chooseIntent(s, e);
}
function activate(s: Session) {
  const b = s.battle!;
  b.queue = b.queue.filter((id) => alive(s, id));
  if (!b.queue.length) {
    b.round++;
    b.queue = livingCycle(b.openingOrder, (id) => alive(s, id));
    setIntents(s);
  }
  b.actor = b.queue[0];
  b.turn =
    b.actor === 'player' ? 'player' : b.actor === 'shadow' ? 'shadow' : 'enemy';
  recordCombatEvent(b, {
    type: 'turn-started',
    actorId: b.actor,
    round: b.round,
  });
}
function newBattle(
  s: Session,
  id: string,
  preparation: Player | null,
  token = 0,
) {
  s.levelUp = null;
  s.encounterResult = null;
  const d = encounters[id];
  const b: Battle = {
    encounterId: id,
    preparation,
    enemies: d.enemies.map((e, i) => ({
      ...e,
      id: `enemy${i}`,
      maxLife: e.life,
      maxShield: e.shield,
      statuses: [],
      step: 0,
      stacks: {},
      used: [],
      baseDamage: e.damage,
      baseDefense: e.defense,
      buffs: {},
    })),
    shadow: null,
    turn: 'player',
    openingOrder: [],
    queue: [],
    actor: 'player',
    round: 1,
    token,
    ward: 0,
    vicious: false,
    focused: false,
    cleansed: 0,
    extraTurns: 0,
    quickDraughtUsed: false,
    playerShield: s.player.shield ? shields[s.player.shield].shield : 0,
    statuses: [],
    intents: {},
    selectedTarget: 'enemy0',
    eventSequence: 0,
    events: [],
    usesSpent: {},
    earned: { gold: 0, xp: 0, items: [], cleared: false },
  };
  s.battle = b;
  b.openingOrder = createOpeningOrder(effectiveSpeed(s.player), b.enemies);
  b.queue = livingCycle(b.openingOrder, (actorId) => alive(s, actorId));
  recordCombatEvent(b, {
    type: 'battle-started',
    encounterId: id,
    openingOrder: [...b.openingOrder],
  });
  setIntents(s);
  activate(s);
  s.log = [
    d.training
      ? 'Training: each hit costs Energy. Collect earned EXP when you leave.'
      : `Encounter entry: ${ENTRY_ENERGY} Energy.`,
    b.actor === 'player'
      ? 'You act first.'
      : `${b.enemies.find((e) => e.id === b.actor)?.name ?? 'The enemy'} acts first.`,
  ];
}
/** Energy a non-training fight costs to enter. */
export { ENTRY_ENERGY, WOUNDED_PACE };
const EAT_FOR_ENERGY = 'Eat at the Provision Hall to recover Energy.';
export function entryReason(s: Session, id = 'practice') {
  const d = encounters[id];
  const gate = campaignReason(s, id);
  if (gate) return gate;
  return !d
    ? 'Unknown encounter'
    : s.battle
      ? 'Already in combat'
      : !s.player.classId
        ? 'Choose a class first'
        : s.player.life <= 0
          ? 'Recover Life first'
          : s.player.energy < (d.training?.cost ?? ENTRY_ENERGY)
            ? t('refuse.energy', { energy: d.training?.cost ?? ENTRY_ENERGY })
            : null;
}
export function beginBattle(s: Session, id = 'practice') {
  if (entryReason(s, id)) return false;
  if (!encounters[id].training) s.player.energy -= ENTRY_ENERGY;
  // A cup of the Tea Lady's tea: a little Life and Qi over the usual limit,
  // for this fight. Practice does not use it up.
  if (!encounters[id].training && s.world.tea) {
    s.world.tea = false;
    s.player.life += TEA_BONUS;
    s.player.mana += TEA_BONUS;
  }
  newBattle(s, id, encounters[id].training ? null : copyPlayer(s.player));
  return true;
}
export function retryPrepared(s: Session, token: number) {
  const b = s.battle;
  if (!b?.preparation || b.turn !== 'defeat' || b.token !== token) return false;
  Object.assign(s.player, copyPlayer(b.preparation));
  newBattle(s, b.encounterId, b.preparation, b.token + 1);
  s.log[0] = 'Retry prepared. No extra Energy spent.';
  return true;
}
export function quickDraughtReady(s: Session) {
  const b = s.battle;
  return (
    !!b && !b.quickDraughtUsed && hasTreeFlag(s.player.tree, 'quick-draught')
  );
}
export function slottedBottle(p: Player, slot: number) {
  return p.bottles.find((b) => b.id === p.potionSlots[slot]);
}
export function potionDescription(type: PotionId) {
  const d = potions[type],
    restores = [d.life ? `${d.life} Life` : '', d.mana ? `${d.mana} Qi` : '']
      .filter(Boolean)
      .join(' and ');
  return [
    restores ? `Recover ${restores}` : '',
    d.effect === 'ward'
      ? `Next ${WARD_ATTACKS} enemy attacks deal ${WARD_REDUCTION * 100}% less damage`
      : '',
    d.effect === 'vicious'
      ? `Next attack deals ${VICIOUS_MULTIPLIER}× damage`
      : '',
    d.effect === 'cleanse'
      ? `Clears Burn, Silence, Weaken and Vulnerable and blocks them for ${CLEANSE_TURNS} turns`
      : '',
    d.effect === 'accelerate'
      ? 'Does not use your turn, and you act twice before the enemies'
      : '',
    d.effect === 'fire'
      ? `Deals ${FIERY_DAMAGE} damage to all enemies and Burns them for ${FIERY_BURN_TURNS} turns`
      : '',
  ]
    .filter(Boolean)
    .join('. ');
}
export interface ActionInfo {
  name: string;
  detail: string;
  cost: number;
  target: Skill['target'];
  /** Present for limited-use techniques; `left` counts the current encounter. */
  uses?: { left: number; max: number };
}
export function actionInfo(s: Session, id: CombatAction): ActionInfo {
  if (id === 'potion0' || id === 'potion1') {
    const i = id === 'potion0' ? 0 : 1,
      b = slottedBottle(s.player, i);
    return {
      name: `Slot ${i + 1}: ${b ? potions[b.type].name : 'Empty'}`,
      detail: b
        ? `${potionDescription(b.type)} · ${b.charges}/${potions[b.type].charges} charges${quickDraughtReady(s) ? ' · Quick Draught keeps your turn.' : ''}`
        : 'Choose at the potion seller',
      cost: 0,
      target: 'self' as const,
    };
  }
  if (id === 'attack')
    return {
      name: 'Attack',
      detail: `Free physical attack. One enemy; restores ${BASIC_ATTACK_QI_GAIN} Qi after resolving. Power ${Math.floor(calculateActionPower(s.player, basicAttack, 'attack', s.player.mana))} before defense and critical.`,
      cost: 0,
      target: 'single' as const,
    };
  const d = effectiveSkill(s.player, id);
  const target = s.battle?.enemies.find(
    (e) => e.id === s.battle?.selectedTarget && e.life > 0,
  );
  const power = calculateActionPower(s.player, d, id, s.player.mana, target);
  return {
    name: d.name,
    detail:
      `${d.description}${d.percent !== undefined ? ` Deals ${d.percent}% of ${d.effect === 'avenger' ? 'your missing Life' : "the target's current Life"}.` : ''}${d.noCrit ? ' Cannot critically strike.' : ''}${d.hits ? ` Power ${Math.floor(power)} per hit before defense and critical.` : ''}${d.effect === 'heal' ? ` Restores ${healAmount(s.player, d)} Life.` : ''}${d.effect === 'charge' ? ` Restores ${d.power} Qi.` : ''}`.trim(),
    cost: d.cost,
    target: d.target,
    uses:
      d.uses === undefined
        ? undefined
        : {
            left: Math.max(0, d.uses - (s.battle?.usesSpent[id] ?? 0)),
            max: d.uses,
          },
  };
}
export function unavailable(
  s: Session,
  id: CombatAction,
  target?: string | null,
): string | null {
  const b = s.battle,
    p = s.player;
  if (!b || b.turn !== 'player') return 'Wait for your turn';
  if (id === 'potion0' || id === 'potion1') {
    const bottle = slottedBottle(p, id === 'potion0' ? 0 : 1);
    if (!bottle) return 'Buy at the potion seller';
    // Drinkable at full Life and Qi: potions may carry other effects.
    return bottle.charges ? null : 'Empty. Refills after gate fights';
  }
  if (id !== 'attack') {
    if (!Object.hasOwn(skills, id)) return 'Unknown skill';
    const d: Skill = effectiveSkill(p, id);
    if (d.kind === 'passive') return 'Passive skill';
    if (!hasSkill(p, id)) return 'Not learned';
    if (d.uses !== undefined && (b.usesSpent[id] ?? 0) >= d.uses)
      return 'No uses left';
    if (d.effect === 'avenger' && p.life === p.maxLife)
      return 'No missing Life';
    if (p.mana < d.cost) return 'Not enough Qi';
    // Silence stops every technique that costs Qi; free ones still work.
    if (
      b.statuses.some((v) => v.kind === 'silence') &&
      (d.cost > 0 || d.effect === 'manaBomb')
    )
      return 'Silenced';
    if (d.effect === 'charge' && p.mana === p.maxMana) return 'Qi is full';
    if (d.effect === 'heal' && p.life === p.maxLife) return 'Life is full';
    if (d.effect === 'summon' && b.shadow && b.shadow.life > 0)
      return 'Shadow already active';
  }
  const single = id === 'attack' || skills[id].target === 'single';
  if (
    single &&
    target !== undefined &&
    !b.enemies.some((e) => e.id === target && e.life > 0)
  )
    return 'Choose a living enemy';
  if (
    definition(s).training &&
    (id === 'attack' ||
      skills[id].kind === 'physical' ||
      skills[id].kind === 'magic') &&
    p.energy < definition(s).training!.cost
  )
    return t('refuse.energy', { energy: definition(s).training!.cost });
  return null;
}
function recover(s: Session, life: number, mana: number) {
  // Never less than nothing: tea can leave Life or Qi over its limit.
  const l = Math.max(0, Math.min(life, s.player.maxLife - s.player.life)),
    m = Math.max(0, Math.min(mana, s.player.maxMana - s.player.mana));
  s.player.life += l;
  s.player.mana += m;
  if (l)
    recordCombatEvent(s.battle!, {
      type: 'resource-changed',
      actorId: 'player',
      resource: 'life',
      amount: l,
      source: 'recovery',
    });
  if (m)
    recordCombatEvent(s.battle!, {
      type: 'resource-changed',
      actorId: 'player',
      resource: 'qi',
      amount: m,
      source: 'recovery',
    });
  log(s, `Restored ${l} Life and ${m} Qi.`);
}
function gainQi(s: Session, amount: number, source: string) {
  const gained = Math.min(amount, s.player.maxMana - s.player.mana);
  s.player.mana += gained;
  recordCombatEvent(s.battle!, {
    type: 'resource-changed',
    actorId: 'player',
    resource: 'qi',
    amount: gained,
    source,
  });
  log(s, `${source}: restored ${gained} Qi.`);
}
function healAmount(p: Player, skill: Skill) {
  return Math.floor((p.maxLife * Math.min(100, skill.power)) / 100);
}
function bankExperience(s: Session, amount: number) {
  s.battle!.earned.xp += amount;
  log(s, `+${amount} EXP earned. Collect it when you leave.`);
}
function status(
  s: Session,
  id: string,
  kind: Status['kind'],
  power: number,
  turns = STATUS_TURNS,
) {
  if (id === 'player' && s.battle!.cleansed > 0) {
    log(s, `Cleansed: ${kind} has no effect.`);
    return;
  }
  const list = id === 'player' ? s.battle!.statuses : fighter(s, id)!.statuses;
  const old = list.find((v) => v.kind === kind);
  if (old) {
    old.turns = Math.max(old.turns, turns);
    old.power = power;
  } else list.push({ kind, turns, power });
  recordCombatEvent(s.battle!, {
    type: 'status-applied',
    targetId: id,
    status: kind,
    turns,
  });
  log(
    s,
    `${nameOf(s, id)}: ${kind} for ${turns} turn${turns === 1 ? '' : 's'}.`,
  );
}
function hit(
  s: Session,
  id: string,
  raw: number,
  kind: 'physical' | 'magic',
  shieldBonus = 0,
  crit = false,
  warded = false,
  /** Burn and draught fire: the stated amount, past defense (not shields). */
  pierce = false,
  /** Past the target's shield, straight to Life (the Shade's hits). */
  skipShield = false,
) {
  const b = s.battle!,
    p = s.player,
    e = fighter(s, id),
    whole = Math.floor(raw);
  // Veiled, an enemy is out of reach: attacks miss it (Burn still bites).
  if (
    id !== 'player' &&
    !pierce &&
    e?.statuses.some((v) => v.kind === 'veiled')
  ) {
    recordCombatEvent(b, {
      type: 'attack-avoided',
      targetId: id,
      source: 'veiled',
    });
    log(s, `${nameOf(s, id)} is out of reach. The attack misses.`);
    return false;
  }
  let amount: number,
    shieldAbsorbed = 0;
  // A shield and the body behind it each have their own defense: the
  // shield's protects only the shield, the fighter's protects only Life.
  // Whatever breaks through the shield then meets the fighter's defense.
  // Only your shields have defense of their own; enemy shields have none.
  const gear = id === 'player' && p.shield ? shields[p.shield] : undefined,
    guard =
      pierce || !gear
        ? 0
        : kind === 'physical'
          ? gear.physicalDefense
          : gear.qiResistance,
    own = pierce
      ? 0
      : id === 'player'
        ? playerDefense(p, kind)
        : kind === 'physical'
          ? e!.defense
          : e!.magicDefense,
    shield = skipShield ? 0 : id === 'player' ? b.playerShield : e!.shield,
    // A Shieldbreaker's physical hits do more to an enemy's shield; whatever
    // breaks through goes on at the normal amount.
    breaker =
      id !== 'player' && kind === 'physical' && !pierce
        ? 1 + heldWeapon(p).shieldBreak / 100
        : 1;
  let through = whole;
  if (shield > 0) {
    const onShield = Math.max(1, whole - guard),
      againstShield = Math.floor(onShield * breaker),
      absorbed = Math.min(shield, againstShield),
      left = Math.max(0, shield - absorbed - shieldBonus);
    shieldAbsorbed = absorbed;
    if (id === 'player') b.playerShield = left;
    else e!.shield = left;
    through = Math.floor((againstShield - absorbed) / breaker);
    log(
      s,
      `${id === 'player' ? 'Your' : `${nameOf(s, id)}'s`} shield absorbs ${absorbed}${shieldBonus ? ` and takes ${shieldBonus} more` : ''}.`,
    );
  }
  amount = through > 0 ? Math.max(1, through - own) : 0;
  if (id === 'player' && warded) {
    const before = amount;
    amount = Math.ceil(amount * (1 - WARD_REDUCTION));
    log(s, `Ward blocks ${before - amount}.`);
  }
  // Vulnerable: more of whatever got through, after every defense.
  const exposed = (id === 'player' ? b.statuses : e!.statuses).some(
    (v) => v.kind === 'vulnerable',
  );
  if (exposed && amount > 0) {
    const before = amount;
    amount = Math.round(amount * VULNERABLE_FACTOR);
    log(s, `Vulnerable: ${amount - before} more.`);
  }
  if (id === 'player') p.life = Math.max(0, p.life - amount);
  else {
    const t: EnemyType | undefined = e!.type ? enemyTypes[e!.type] : undefined;
    if (t?.revive && e!.life - amount <= 0 && !e!.used?.includes('revive')) {
      const risen = Math.round(e!.maxLife * t.revive);
      amount = Math.max(0, e!.life - risen);
      e!.life = risen;
      (e!.used ??= []).push('revive');
      log(s, `${e!.name} falls, then rises again!`);
    } else e!.life = Math.max(0, e!.life - amount);
  }
  recordCombatEvent(b, {
    type: 'damage',
    targetId: id,
    amount,
    channel: kind === 'magic' ? 'qi' : 'physical',
    shieldAbsorbed,
    crit,
  });
  const blocked = Math.max(0, whole - amount - shieldAbsorbed);
  log(
    s,
    `${nameOf(s, id)} ${id === 'player' ? 'take' : 'takes'} ${amount} damage${blocked ? ` (${blocked} blocked)` : ''}.`,
  );
  return true;
}
function settlement(s: Session) {
  const b = s.battle!;
  if (!s.player.life) {
    b.turn = 'defeat';
    recordCombatEvent(b, { type: 'battle-ended', outcome: 'defeat' });
    log(
      s,
      definition(s).training
        ? 'Training defeat. Collect earned EXP when you return.'
        : 'Defeat. Retry with your entry supplies or return to the temple.',
    );
    return true;
  }
  if (b.enemies.every((e) => !e.life)) {
    b.turn = 'victory';
    recordCombatEvent(b, { type: 'battle-ended', outcome: 'victory' });
    if (!definition(s).training) {
      const d = definition(s);
      b.earned.gold = d.gold;
      const stage = portalStage(b.encounterId);
      b.earned.cleared =
        !!stage && stage.stage === s.world.cleared[stage.portal] + 1;
      bankExperience(s, d.xp);
      // The first real win hands over a better blade.
      if (s.player.wins === 0 && !owns(s.player, 'earned'))
        b.earned.items.push('earned');
      // A boss stage hands over its equipment on the first clear.
      if (b.earned.cleared && d.reward) b.earned.items.push(d.reward);
      log(s, 'Victory! Return to collect your rewards.');
    } else log(s, 'Training complete.');
    return true;
  }
  return false;
}
function finishTurn(s: Session) {
  const b = s.battle!;
  // Acceleration: the player goes again, with nothing ticking in between.
  if (b.actor === 'player' && b.extraTurns > 0) {
    b.extraTurns--;
    b.token++;
    if (settlement(s)) return;
    log(s, 'Accelerated: you act again.');
    recordCombatEvent(b, {
      type: 'turn-started',
      actorId: 'player',
      round: b.round,
    });
    return;
  }
  const id = b.actor,
    list = id === 'player' ? b.statuses : (fighter(s, id)?.statuses ?? []);
  for (const effect of [...list]) {
    if (effect.kind === 'burn' && alive(s, id)) {
      const max =
        id === 'player' ? s.player.maxLife : (fighter(s, id)?.maxLife ?? 0);
      hit(
        s,
        id,
        Math.max(1, Math.round(max * BURN_SHARE)),
        'magic',
        0,
        false,
        false,
        true,
      );
    }
    effect.turns--;
    if (!effect.turns) log(s, `${nameOf(s, id)}: ${effect.kind} wore off.`);
  }
  if (id === 'player') {
    b.statuses = list.filter((v) => v.turns > 0);
    if (b.cleansed > 0) b.cleansed--;
  } else if (fighter(s, id)) {
    fighter(s, id)!.statuses = list.filter((v) => v.turns > 0);
    tickBuffs(s, fighter(s, id)!);
  }
  b.token++;
  if (settlement(s)) return;
  const training = definition(s).training;
  if (training && s.player.energy < training.cost) {
    b.turn = 'finished';
    recordCombatEvent(b, { type: 'battle-ended', outcome: 'finished' });
    log(s, `Training ended because you ran low on Energy. ${EAT_FOR_ENERGY}`);
    return;
  }
  b.queue.shift();
  activate(s);
}
export function act(
  s: Session,
  id: CombatAction,
  token: number,
  random: () => number = Math.random,
  target?: string | null,
) {
  const b = s.battle;
  if (!b || b.token !== token || unavailable(s, id, target ?? b.selectedTarget))
    return false;
  const p = s.player;
  const targetIds =
    id === 'potion0' || id === 'potion1'
      ? ['player']
      : id === 'attack' || skills[id].target === 'single'
        ? [target ?? b.selectedTarget!]
        : skills[id].target === 'self'
          ? ['player']
          : b.enemies
              .filter((enemy) => enemy.life > 0)
              .map((enemy) => enemy.id);
  recordCombatEvent(b, {
    type: 'action-used',
    actorId: 'player',
    actionId: id,
    targetIds,
  });
  if (id === 'potion0' || id === 'potion1') {
    const bottle = slottedBottle(p, id === 'potion0' ? 0 : 1)!,
      d = potions[bottle.type],
      quick = quickDraughtReady(s);
    bottle.charges--;
    log(
      s,
      `${d.name}: spent 1 charge${quick || d.effect === 'accelerate' ? '' : ', 1 turn'}.`,
    );
    if (d.life || d.mana) recover(s, d.life, d.mana);
    if (d.effect === 'ward') b.ward = WARD_ATTACKS;
    if (d.effect === 'vicious') b.vicious = true;
    if (d.effect === 'cleanse') {
      b.statuses = [];
      // Counted down at the end of each of your turns, this one included.
      b.cleansed = CLEANSE_TURNS + Number(!quick);
      log(s, 'Cleansed: Burn, Silence, Weaken and Vulnerable are gone.');
    }
    // The drink's own turn and one more come back before the enemies act.
    if (d.effect === 'accelerate')
      b.extraTurns = quick ? Math.max(1, b.extraTurns) : 2;
    // Fire through every enemy, past defense (shields still soak it), and
    // it keeps burning.
    if (d.effect === 'fire')
      for (const e of b.enemies.filter((v) => v.life > 0)) {
        hit(s, e.id, FIERY_DAMAGE, 'magic', 0, false, false, true);
        if (e.life > 0) status(s, e.id, 'burn', 0, FIERY_BURN_TURNS);
      }
    if (quick) {
      b.quickDraughtUsed = true;
      b.token++;
      log(s, 'Quick Draught: your turn continues.');
      settlement(s);
      return true;
    }
  } else {
    const d: Skill = id === 'attack' ? basicAttack : effectiveSkill(p, id);
    const mana = p.mana;
    p.mana -= d.cost;
    if (d.effect === 'manaBomb') p.mana = 0;
    if (d.uses !== undefined) {
      const spent = (b.usesSpent[id as SkillId] ?? 0) + 1;
      b.usesSpent[id as SkillId] = spent;
      log(
        s,
        `${d.name}: ${d.uses - spent}/${d.uses} uses left this encounter.`,
      );
    }
    log(s, `${d.name}: ${d.effect === 'manaBomb' ? mana : d.cost} Qi spent.`);
    if (d.effect === 'heal') recover(s, healAmount(p, d), 0);
    else if (d.effect === 'charge') recover(s, 0, d.power);
    else if (d.effect === 'focus') {
      b.focused = true;
      log(s, 'Focused: your next attack is a sure critical hit.');
    } else if (d.effect === 'summon') {
      b.shadow = {
        id: 'shadow',
        name: 'Shadow',
        life: Math.floor(p.maxLife * 0.5),
        maxLife: Math.floor(p.maxLife * 0.5),
        mana: 0,
        speed: effectiveSpeed(p),
        damage: Math.floor(p.strength * 0.5) + d.power,
        defense: 2,
        magicDefense: 2,
        shield: 0,
        maxShield: 0,
        statuses: [],
        behavior: 'shadow',
      };
      b.openingOrder = addShadowToOrder(b.openingOrder);
      log(s, 'Your shadow will join next round.');
    } else {
      const targets =
        d.target === 'all'
          ? b.enemies.filter((e) => e.life > 0)
          : b.enemies.filter((e) => e.id === (target ?? b.selectedTarget));
      let stop = false,
        landed = false,
        focusSpent = false;
      const vicious = b.vicious ? VICIOUS_MULTIPLIER : 1;
      for (let n = 0; n < d.hits && !stop; n++)
        for (const e of targets) {
          if (e.life <= 0) continue;
          const training = definition(s).training;
          if (training && p.energy < training.cost) {
            stop = true;
            log(s, 'You need more Energy for another training hit.');
            break;
          }
          const unshielded = e.shield === 0;
          const power = calculateActionPower(p, d, id, mana, e);
          const weak = b.statuses.some((v) => v.kind === 'weaken')
              ? WEAKEN_FACTOR
              : 1,
            // Focus makes every blow of the next attack a critical hit.
            crit =
              !d.noCrit &&
              (b.focused || random() < criticalChance(effectiveSpeed(p)));
          if (b.focused && !d.noCrit) focusSpent = true;
          if (crit) log(s, 'Critical strike!');
          if (training) p.energy -= training.cost;
          landed = true;
          hit(
            s,
            e.id,
            power * weak * vicious * (crit ? CRIT_MULTIPLIER : 1),
            d.kind === 'magic' ? 'magic' : 'physical',
            d.effect === 'shield' ? 12 : 0,
            crit,
          );
          if (training) {
            log(s, `Training: ${training.cost} Energy spent.`);
            bankExperience(s, training.xp * (unshielded ? 2 : 1));
          }
          if (e.life > 0 && !training && d.effect === 'burn')
            status(s, e.id, 'burn', 0, d.turns);
          if (e.life > 0 && d.effect === 'weaken')
            status(s, e.id, 'weaken', 0, d.turns);
          if (training && p.energy <= 0) {
            stop = true;
            break;
          }
        }
      if (focusSpent) b.focused = false;
      if (landed && b.vicious) {
        b.vicious = false;
        log(s, `Vicious draught: ${VICIOUS_MULTIPLIER}× damage.`);
      }
      if (id === 'attack') gainQi(s, BASIC_ATTACK_QI_GAIN, basicAttack.name);
    }
  }
  finishTurn(s);
  return true;
}
export function enemyAct(s: Session, random: () => number = Math.random) {
  const b = s.battle;
  if (!b || !['enemy', 'shadow'].includes(b.turn)) return false;
  const e = fighter(s, b.actor)!;
  if (b.turn === 'shadow') {
    const target = b.enemies.find((v) => v.life > 0)!;
    recordCombatEvent(b, {
      type: 'action-used',
      actorId: 'shadow',
      actionId: 'attack',
      targetIds: [target.id],
    });
    const training = definition(s).training;
    if (training && s.player.energy < training.cost) {
      b.turn = 'finished';
      b.token++;
      recordCombatEvent(b, { type: 'battle-ended', outcome: 'finished' });
      log(s, `Training ended because you ran low on Energy. ${EAT_FOR_ENERGY}`);
      return true;
    }
    const unshielded = target.shield === 0;
    if (training) s.player.energy -= training.cost;
    const crit = random() < criticalChance(e.speed);
    hit(
      s,
      target.id,
      e.damage * (crit ? CRIT_MULTIPLIER : 1),
      'physical',
      0,
      crit,
    );
    log(s, 'Shadow attacks.');
    if (training) bankExperience(s, training.xp * (unshielded ? 2 : 1));
  } else {
    let intent = b.intents[e.id];
    if (
      !alive(s, intent.target) ||
      (intent.kind === 'heal' &&
        fighter(s, intent.target)!.life === fighter(s, intent.target)!.maxLife)
    ) {
      intent = {
        name: 'Retargeted strike',
        kind: 'physical',
        target: 'player',
        power: e.damage,
        cost: 0,
      };
      b.intents[e.id] = intent;
      log(
        s,
        `${e.name}: intent changed because the original target is unavailable.`,
      );
      return true;
    }
    const t: EnemyType = enemyTypes[e.type ?? 'brawler'],
      move = intent.move ? t.moves[intent.move] : undefined;
    if (intent.kind !== 'rest')
      recordCombatEvent(b, {
        type: 'action-used',
        actorId: e.id,
        actionId: intent.name,
        targetIds: [intent.target],
        motion: move?.motion ?? motionForKind[intent.kind],
        ...(intent.shieldBreak &&
          intent.target === 'player' &&
          b.playerShield > 0 && { shieldBreak: true }),
      });
    e.mana -= intent.cost;
    e.aiming = intent.kind === 'aim';
    if (move?.once) (e.used ??= []).push(intent.move!);
    if (intent.kind !== 'buff')
      log(
        s,
        `${e.name}: ${intent.name}${intent.target === e.id ? '' : ` → ${nameOf(s, intent.target)}`}${intent.cost ? ` (${intent.cost} Qi)` : ''}.`,
      );
    if (intent.kind === 'heal') {
      const target = fighter(s, intent.target)!;
      const gain = Math.min(intent.power, target.maxLife - target.life);
      target.life += gain;
      log(s, `${nameOf(s, target.id)} heals ${gain} Life.`);
    } else if (intent.kind === 'guard') {
      const t = fighter(s, intent.target) ?? e;
      t.shield = Math.min(
        Math.max(t.maxShield, e.maxShield, 20),
        t.shield + intent.power,
      );
      log(
        s,
        t === e
          ? `${e.name} raises its shield.`
          : `${e.name} shields ${t.name}.`,
      );
    } else if (intent.kind === 'drain') {
      const taken = Math.min(s.player.mana, intent.power);
      s.player.mana -= taken;
      e.mana += taken;
      log(s, `${e.name} drains ${taken} of your Qi.`);
    } else if (intent.kind === 'rest') {
      log(s, `${e.name} catches its breath.`);
    } else if (intent.kind === 'aim') {
      log(s, `${e.name} takes aim.`);
    } else if (intent.kind === 'focus') {
      e.focused = true;
      log(s, `${e.name} steadies: its next attack is a sure critical hit.`);
    } else if (intent.kind === 'physical' || intent.kind === 'magic') {
      // Focused, the blow is a sure critical hit, and the focus is spent.
      const crit = !!e.focused || random() < criticalChance(e.speed);
      e.focused = false;
      if (crit) log(s, 'Enemy critical strike!');
      const weak = e.statuses.some((v) => v.kind === 'weaken')
        ? WEAKEN_FACTOR
        : 1;
      // A ward softens every blow of an attack and is spent once per attack.
      const warded = intent.target === 'player' && b.ward > 0;
      // A finisher hits harder at a target already below half its Life.
      const struck = fighter(s, intent.target),
        finish =
          intent.finisher &&
          (intent.target === 'player'
            ? s.player.life < s.player.maxLife / 2
            : !!struck && struck.life < struck.maxLife / 2)
            ? intent.finisher
            : 1;
      if (finish > 1) log(s, `${e.name} goes for the finish.`);
      for (let i = 0; i < (intent.hits ?? 1) && alive(s, intent.target); i++)
        hit(
          s,
          intent.target,
          intent.power * (crit ? CRIT_MULTIPLIER : 1) * weak * finish,
          intent.kind,
          // Shield-breaking moves bite the player's shield on the first hit.
          i === 0 && intent.target === 'player' && b.playerShield > 0
            ? (intent.shieldBreak ?? 0)
            : 0,
          crit,
          warded,
          false,
          !!intent.throughShield,
        );
      if (warded) {
        b.ward--;
        log(s, `Ward: ${b.ward} attacks remain.`);
      }
      if (intent.status && alive(s, intent.target))
        status(s, intent.target, intent.status, 0, intent.statusTurns);
    }
    // Taking aim leaves the marksman open until he fires.
    if (intent.selfStatus && e.life > 0)
      status(s, e.id, intent.selfStatus, 0, intent.selfStatusTurns);
    if (move?.selfShield && e.maxShield > 0) {
      e.shield = Math.min(
        e.maxShield,
        e.shield + Math.round(e.maxShield * move.selfShield),
      );
      log(s, `${e.name} rebuilds its shield.`);
    }
    // Buff moves, and moves that carry a buff (a second wind), stack it.
    if (move?.buff) {
      const buff = move.buff,
        recipients = buff.allies ? b.enemies.filter((v) => v.life > 0) : [e];
      let stacks = 0;
      for (const v of recipients) {
        const n = applyBuff(v, move.name, buff);
        if (v === e) stacks = n;
      }
      log(
        s,
        `${e.name}: ${move.name}${buff.cap === 1 ? '' : ` ×${stacks}`}${buff.allies ? ' (all allies)' : ''}.`,
      );
    }
    // Its next move is chosen as soon as this one is done, so its plaque
    // always shows what comes next, even while others are still to act.
    if (e.life > 0) b.intents[e.id] = chooseIntent(s, e);
  }
  finishTurn(s);
  return true;
}
export function returnToRoom(s: Session) {
  if (!s.battle || ['enemy', 'shadow'].includes(s.battle.turn)) return false;
  const b = s.battle,
    xp = b.earned.xp,
    p = s.player,
    before = { ...p },
    pointsBefore = earnedSkillPoints(p);
  const training = !!definition(s).training;
  const won = b.turn === 'victory' && !training;
  const gold = won ? b.earned.gold : 0;
  const items = won ? b.earned.items.filter((id) => !owns(p, id)) : [];
  p.gold += gold;
  for (const id of items) giveItem(p, id);
  if (won) p.wins++;
  const cleared = won && completeStage(s, b.encounterId);
  const stage = portalStage(b.encounterId);
  s.encounterResult = {
    encounterId: b.encounterId,
    outcome: ['victory', 'defeat', 'finished'].includes(b.turn)
      ? (b.turn as 'victory' | 'defeat' | 'finished')
      : 'retreat',
    xp,
    gold,
    items: [...items],
    cleared,
    nextStage:
      cleared && stage && stage.stage < portals[stage.portal].count
        ? `${stage.portal}-${stage.stage + 1}`
        : null,
    templeUnlocked:
      !!cleared &&
      stage?.portal === 'human' &&
      stage.stage === portals.human.count,
  };
  // Defeat throws you out of the gate barely standing; a level-up below
  // still restores you.
  if (b.turn === 'defeat') {
    p.life = Math.min(p.maxLife, 1);
    p.mana = Math.min(p.maxMana, 1);
    log(s, 'You stagger out of the gate with 1 Life and 1 Qi.');
  }
  const levels = xp > 0 ? addExperience(p, xp) : 0;
  // Bottle charges reset at the return to peace, never during combat or training.
  if (!training) {
    p.bottles.forEach((bottle) => {
      bottle.charges = potions[bottle.type].charges;
    });
    log(s, 'Potions refilled.');
  }
  // Stop every encounter-only effect, including references still held by presentation.
  b.statuses = [];
  b.ward = b.playerShield = b.cleansed = b.extraTurns = 0;
  b.vicious = false;
  b.focused = false;
  b.shadow = null;
  b.usesSpent = {};
  b.intents = {};
  b.events = [];
  b.enemies.forEach((e, i) => {
    e.statuses = [];
    e.stacks = {};
    e.buffs = {};
    e.used = [];
    e.shield = 0;
    e.damage = e.baseDamage ?? e.damage;
    e.defense = encounters[b.encounterId].enemies[i].defense;
  });
  s.battle = null;
  s.levelUp =
    levels > 0
      ? {
          previousLevel: before.level,
          level: p.level,
          xp,
          skillPoints: earnedSkillPoints(p) - pointsBefore,
          gains: {
            life: p.maxLife - before.maxLife,
            qi: p.maxMana - before.maxMana,
            energy: p.maxEnergy - before.maxEnergy,
            strength: p.strength - before.strength,
            speed: p.speed - before.speed,
          },
        }
      : null;
  if (xp > 0)
    log(
      s,
      `Collected ${xp} EXP.${levels ? ` Reached level ${p.level}. Life, Qi and Energy restored.` : ''}`,
    );
  if (gold > 0) log(s, `Collected ${gold} gold.`);
  if (cleared) log(s, 'Stage cleared. New routes are available in the temple.');
  return true;
}
/** Puts on an item from your bag (not mid-fight). */
export function equip(s: Session, id: ItemId) {
  return !s.battle && wear(s.player, id);
}
/** Why a dish cannot be bought and eaten right now, or null when it can. */
export function eatReason(s: Session, id: FoodId) {
  const p = s.player,
    f = foods[id];
  if (s.battle) return 'Return to the room first';
  if (p.gold < f.price) return needsGold(p, f.price);
  if (p.life === p.maxLife && p.mana === p.maxMana)
    return 'Already fully restored';
  return null;
}
export function eat(s: Session, id: FoodId) {
  if (!Object.hasOwn(foods, id) || eatReason(s, id)) return false;
  const p = s.player,
    f = foods[id];
  p.gold -= f.price;
  p.energy = Math.min(p.maxEnergy, p.energy + f.energy);
  p.life = Math.max(p.life, Math.min(p.maxLife, p.life + f.life));
  p.mana = Math.max(p.mana, Math.min(p.maxMana, p.mana + f.mana));
  log(s, `Ate ${f.name}.`);
  return true;
}
/** Charge the full fee when affordable; a waiver preserves the player's remaining gold. */
export function recoveryPrice(s: Session) {
  return s.player.gold >= FULL_RECOVERY_PRICE ? FULL_RECOVERY_PRICE : 0;
}

/** Recovery is unlimited, outside combat, and never charges when already full. */
export function restReason(s: Session) {
  const p = s.player;
  if (s.battle) return 'Return to the room first';
  if (s.world.room !== 'entry') return 'Visit the Keeper in Entry to recover';
  // The Keeper restores Life and Qi; Energy comes back only from food.
  if (p.life === p.maxLife && p.mana === p.maxMana)
    return 'Already fully restored';
  return null;
}
export function rest(s: Session) {
  if (restReason(s)) return false;
  const price = recoveryPrice(s);
  s.player.gold -= price;
  s.player.life = s.player.maxLife;
  s.player.mana = s.player.maxMana;
  log(
    s,
    `Life and Qi restored. ${price ? `Paid ${price} gold.` : 'Recovery fee waived.'}`,
  );
  return true;
}
/** Buys a draught for good; carrying it is `equipPotion`'s job. */
export function buyPotion(s: Session, type: PotionId) {
  const p = s.player;
  if (
    s.battle ||
    !Object.hasOwn(potions, type) ||
    p.bottles.some((b) => b.type === type) ||
    p.gold < potions[type].price
  )
    return false;
  p.gold -= potions[type].price;
  p.bottles.push({ id: `b-${type}`, type, charges: potions[type].charges });
  return true;
}
/**
 * Carries an owned draught in `slot`; whatever was there goes back to the
 * seller's table, still owned. You carry two at most, one per slot.
 */
export function equipPotion(s: Session, type: PotionId, slot: number) {
  const p = s.player,
    id = `b-${type}`;
  if (
    s.battle ||
    (slot !== 0 && slot !== 1) ||
    !p.bottles.some((b) => b.id === id) ||
    p.potionSlots.includes(id)
  )
    return false;
  p.potionSlots[slot] = id;
  return true;
}
/** Stops carrying the bottle in `slot`; it stays owned, back on the table. */
export function unequipPotion(s: Session, slot: number) {
  if (s.battle || (slot !== 0 && slot !== 1) || !s.player.potionSlots[slot])
    return false;
  s.player.potionSlots[slot] = null;
  return true;
}
/** Swaps which bottle sits in slot 1 and slot 2 (their combat buttons and keys). */
export function swapPotionSlots(s: Session) {
  const [a, b] = s.player.potionSlots;
  if (s.battle || (!a && !b)) return false;
  s.player.potionSlots = [b, a];
  return true;
}
/** Walking pace in units per second, and the longest slice resolved at once. */
const WALK_SPEED = 378,
  MAX_SLICE = 0.05;
/** Your walking pace now: slower while you are down to 1 Life. */
export function walkSpeed(p: Player) {
  return WALK_SPEED * (p.life <= 1 ? WOUNDED_PACE : 1);
}
export function move(s: Session, x: number, y: number, seconds: number) {
  if (s.battle) return;
  // A slow frame still covers its full distance, but in slices short enough
  // that the walk cannot step straight over a doorway. Frames longer than
  // `MAX_FRAME_SECONDS` slow the walk down rather than teleporting the player.
  let remaining = frameSeconds(seconds * 1000);
  const room = s.world.room;
  while (remaining > 0) {
    const slice = Math.min(remaining, MAX_SLICE);
    remaining -= slice;
    const dx = x - s.position.x,
      dy = y - s.position.y,
      d = Math.hypot(dx, dy);
    if (!d) return;
    const step = Math.min(d, walkSpeed(s.player) * slice);
    s.position = {
      x: Math.min(
        roomBounds.right,
        Math.max(roomBounds.left, s.position.x + (dx / d) * step),
      ),
      y: Math.min(
        roomBounds.bottom,
        Math.max(
          roomArt[s.world.room]?.walkTop ?? roomBounds.top,
          s.position.y + (dy / d) * step,
        ),
      ),
    };
    travelThroughDoorway(s);
    // Arriving in the next room ends this frame's walk at its entrance.
    if (s.world.room !== room) return;
  }
}
export function normalizePlayer(p: Player) {
  syncStats(p);
  p.life = Math.min(p.life, p.maxLife);
  p.mana = Math.min(p.mana, p.maxMana);
  p.energy = Math.min(p.energy, p.maxEnergy);
}
