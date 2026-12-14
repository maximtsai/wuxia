import { shields, WARD_REDUCTION } from '../../content/catalog';
import {
  enemyTypes,
  type EnemyMove,
  type EnemyType,
} from '../../content/enemies';
import { log } from '../log';
import { heldWeapon, playerDefense } from '../progression';
import type { Fighter, Session, Status } from '../types';
import { STATUS_TURNS, VULNERABLE_FACTOR, WEAKEN_FACTOR } from './actions';
import { recordCombatEvent } from './events';
import { repriceIntent } from './intents';
import { fighter, nameOf } from './state';

/** Applies a move's persistent self-buff and returns its new stack count. */
export function applyBuff(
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

/** Drops every stack of one buff at once (an Ogre's smash spends its anger). */
export function spendBuff(e: Fighter, id: string) {
  if (!e.stacks?.[id]) return 0;
  const n = e.stacks[id];
  e.stacks[id] = 0;
  refreshBuffs(e);
  return n;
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
export function tickBuffs(s: Session, e: Fighter) {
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

/**
 * Each parry made during the action just finished strikes back at the player,
 * now that the attack it caught is over.
 */
export function answerParries(s: Session) {
  const b = s.battle!,
    list = b.ripostes;
  if (!list?.length) return;
  b.ripostes = [];
  for (const { id, power } of list) {
    const e = fighter(s, id);
    if (!e || e.life <= 0 || s.player.life <= 0) continue;
    recordCombatEvent(b, {
      type: 'action-used',
      actorId: id,
      actionId: 'Riposte',
      targetIds: ['player'],
      motion: 'thrust',
      riposte: true,
    });
    log(s, `${e.name}: Riposte → You.`);
    const weak = e.statuses.some((v) => v.kind === 'weaken')
        ? WEAKEN_FACTOR
        : 1,
      warded = b.ward > 0;
    hit(s, 'player', power * weak, 'physical', 0, false, warded);
    if (warded) {
      b.ward--;
      log(s, `Ward: ${b.ward} attacks remain.`);
    }
  }
}

export function status(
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

export function hit(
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
  /** For redirected attacks, preserve the original attacker and their gear. */
  attackerId = 'player',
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
  // A parry turns aside the first physical blow and answers it with a
  // riposte once the whole attack is over.
  const parry =
    id !== 'player' && kind === 'physical' && !pierce
      ? e?.statuses.find((v) => v.kind === 'parry')
      : undefined;
  if (parry) {
    e!.statuses = e!.statuses.filter((v) => v !== parry);
    // An enemy can still parry a redirected blow without countering the player.
    if (attackerId === 'player')
      (b.ripostes ??= []).push({ id, power: parry.power });
    recordCombatEvent(b, {
      type: 'attack-avoided',
      targetId: id,
      source: 'parried',
    });
    log(s, `${nameOf(s, id)} parries the blow!`);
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
        ? playerDefense(p, kind, b.buffs)
        : kind === 'physical'
          ? e!.defense
          : e!.magicDefense,
    shield = skipShield ? 0 : id === 'player' ? b.playerShield : e!.shield,
    // A Shieldbreaker's physical hits do more to an enemy's shield; whatever
    // breaks through goes on at the normal amount.
    breaker =
      attackerId === 'player' &&
      id !== 'player' &&
      kind === 'physical' &&
      !pierce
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
    // Every blow that lands riles an angry fighter a little more.
    if (t?.anger && !pierce && e!.life > 0 && (amount > 0 || shieldAbsorbed)) {
      const n = applyBuff(e!, 'Anger', { stat: 'damage', ...t.anger });
      repriceIntent(s, e!);
      log(s, `${e!.name} grows angrier (×${n}).`);
    }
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
