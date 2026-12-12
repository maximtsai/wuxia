/**
 * Balance simulator: fights a stage many times with a simple, fixed play style
 * and reports how it went. Run it with `npm run sim` (see docs/tools.md).
 *
 * It reports numbers, never pass/fail, so balance changes do not break it.
 */
import {
  activeSkills,
  classes,
  encounters,
  skills,
  type ClassId,
  type CombatAction,
  type SkillId,
} from '../content/phase2';
import { enemyTypes } from '../content/enemies';
import { portalStage, portals, type PortalId } from '../content/world';
import {
  act,
  beginBattle,
  copyPlayer,
  enemyAct,
  newSession,
  slottedBottle,
  unavailable,
  type Session,
} from '../core/session';
import {
  addExperience,
  allocateNode,
  effectiveSkill,
  freeSkillPoints,
  giveItem,
  hasSkill,
  pathTo,
  selectClass,
  techniqueNode,
  wear,
  worn,
  xpToNext,
} from '../core/progression';
import { basicAttack, calculateActionPower } from '../core/combat/actions';
import {
  armours,
  headGear,
  itemKind,
  itemName,
  itemPrice,
  itemStrength,
  shields,
  weapons,
  type ItemId,
  type ItemKind,
} from '../content/catalog';
import { kinds } from '../content/itemValues.js';
import { shopStock } from '../core/world';
import { treeIndex } from '../content/tree';
import type { Player } from '../core/types';

/**
 * The order each class unlocks techniques in, through the skill tree: each is
 * reached by the shortest path of nodes, as soon as points and level allow.
 * Leftover points then take masteries of known techniques, then anything
 * reachable.
 */
export const BUILDS: Record<ClassId, SkillId[]> = {
  balanced: [
    'shuriken',
    'stab',
    'doubleStrike',
    'energyShot',
    'charge',
    'heal',
    'blastFire',
    'energyField',
  ],
  warrior: [
    'stab',
    'doubleStrike',
    'verticalStrike',
    'innerStrength',
    'split',
    'avenger',
    'execution',
  ],
  caster: [
    'energyShot',
    'charge',
    'shuriken',
    'energyField',
    'heal',
    'blastFire',
    'manaBomb',
    'annihilate',
  ],
  shadow: [
    'speedStrike',
    'stab',
    'doubleStrike',
    'shuriken',
    'energyShot',
    'energyField',
    'manaBomb',
    'shadowStrike',
  ],
};

export interface SimOptions {
  /** A campaign stage such as `human-4`, `monster-8` or `rift-2`. */
  stage: string;
  classId: ClassId;
  /** Player level; the default is one above the stage's level. */
  level?: number;
  runs?: number;
  /** Drink a slotted potion when Life drops below this share (0 = never). */
  potionBelow?: number;
  seed?: number;
  /** Wear what the shops sold by then (`shopGear`); on unless false. */
  gear?: boolean;
}
export interface SimResult {
  stage: string;
  classId: ClassId;
  level: number;
  runs: number;
  /** Share of fights won, 0–1. */
  winRate: number;
  /** Average rounds per fight. */
  rounds: number;
  /** Average share of Life left after a win. */
  lifeLeft: number;
  /** Average potions drunk per fight. */
  potions: number;
  /** Names of what the player wore. */
  gear: string[];
}

/** Small seeded generator, so the same options always give the same result. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Gold a player has earned before a stage: every campaign stage below it. */
function goldBefore(stage: string) {
  const level = encounters[stage]?.level ?? 1;
  return Object.entries(encounters)
    .filter(([id, e]) => portalStage(id) && e.level < level)
    .reduce((sum, [, e]) => sum + e.gold, 0);
}
/** How much a weapon adds for this class: its main kind of attack in full. */
function weaponScore(classId: ClassId, id: ItemId) {
  const w = weapons[id as keyof typeof weapons],
    gain = (flat: number, scaling: number) =>
      (20 + flat) * (1 + scaling / 100) - 20,
    physical = gain(w.physical, w.physicalScaling),
    qi = gain(w.qi, w.qiScaling);
  return classId === 'caster' ? qi + physical / 2 : physical + qi / 2;
}
/** Worn stats as points, with the item report's weights. */
const wornScore = (id: ItemId) => {
  const kind = itemKind(id),
    d =
      kind === 'shield'
        ? shields[id as keyof typeof shields]
        : kind === 'armour'
          ? armours[id as keyof typeof armours]
          : headGear[id as keyof typeof headGear];
  const k = kinds.find(
    (k) =>
      k.key ===
      (kind === 'shield'
        ? 'shields'
        : kind === 'armour'
          ? 'armour'
          : 'headGear'),
  )!;
  return k.points(d);
};
/** Share of the gold left that each slot may spend, in buying order. */
const SPEND: [ItemKind, number][] = [
  ['weapon', 0.5],
  ['shield', 0.5],
  ['armour', 0.6],
  ['head', 1],
];
/**
 * What a player would have bought before the stage: the open shops' stock
 * (the Rift's only for Rift stages), the gold of every earlier stage, and
 * for each slot the best piece it can afford and has the Strength for. The
 * first win's Balanced blade comes free.
 */
export function shopGear(p: Player, stage: string, classId: ClassId): ItemId[] {
  const rift = portalStage(stage)?.portal === 'rift';
  const forSale = Object.entries(shopStock)
    .filter(([seller]) => seller !== 'masterwork' || rift)
    .flatMap(([, stock]) => [...stock]);
  let gold = goldBefore(stage);
  const bought: ItemId[] = [];
  for (const [slot, share] of SPEND) {
    const budget = gold * share,
      score = (id: ItemId) =>
        slot === 'weapon' ? weaponScore(classId, id) : wornScore(id);
    const choices = [
      ...forSale.filter(
        (id) => itemKind(id) === slot && itemPrice(id) <= budget,
      ),
      ...(slot === 'weapon' && gold > 0 ? (['earned'] as ItemId[]) : []),
    ].filter((id) => itemStrength(id) <= p.strength);
    const best = choices.sort((a, b) => score(b) - score(a))[0];
    if (!best) continue;
    bought.push(best);
    if (best !== 'earned') gold -= itemPrice(best);
  }
  return bought;
}

/**
 * A player of the class at the level, with automatic stats and an allocated
 * skill tree, standing at the stage's portal with it unlocked. With
 * `gear`, it also wears what it could have bought by then (`shopGear`).
 */
export function simPlayer(
  stage: string,
  classId: ClassId,
  level: number,
  gear = false,
) {
  const s = newSession(),
    p = s.player;
  selectClass(p, classId);
  let xp = 0;
  for (let l = 1; l < level; l++) xp += xpToNext(l);
  addExperience(p, xp);
  for (const id of BUILDS[classId]) if (!hasSkill(p, id)) unlock(p, id);
  for (const node of treeIndex.nodes)
    if (
      node.effects.some(
        (e) => e.type === 'skillModifier' && hasSkill(p, e.skill as SkillId),
      )
    )
      allocateNode(p, node.id);
  for (let spent = true; spent && freeSkillPoints(p) > 0;) {
    spent = false;
    for (const node of treeIndex.nodes)
      if (allocateNode(p, node.id)) spent = true;
  }
  if (gear)
    for (const id of shopGear(p, stage, classId)) {
      giveItem(p, id);
      wear(p, id);
    }
  p.life = p.maxLife;
  p.mana = p.maxMana;
  p.energy = p.maxEnergy;
  const at = portalStage(stage);
  if (at) {
    s.world.room = at.portal;
    s.world.cleared[at.portal] = at.stage - 1;
    if (at.portal === 'rift') s.world.cleared.human = portals.human.count;
  }
  return s;
}

/** Allocates the shortest unbought path of tree nodes to a technique's node. */
function unlock(p: Player, skill: SkillId) {
  const goal = techniqueNode(skill);
  if (!goal || p.level < skills[skill].level) return;
  const path = pathTo(p, goal);
  if (path.length <= freeSkillPoints(p))
    for (const id of path) if (!allocateNode(p, id)) return;
}

/** Menders first, then the enemy with the least Life. */
function pickTarget(s: Session) {
  const alive = s.battle!.enemies.filter((e) => e.life > 0);
  const mender = alive.find(
    (e) => e.type && enemyTypes[e.type].role === 'healer',
  );
  return (mender ?? alive.sort((a, b) => a.life - b.life)[0]).id;
}

/** Expected damage of an action against the chosen target, before defense. */
function score(s: Session, id: CombatAction, target: string) {
  const p = s.player,
    b = s.battle!,
    d = id === 'attack' ? basicAttack : effectiveSkill(p, id as SkillId);
  if (d.kind === 'support' || d.kind === 'passive') return 0;
  const foe = b.enemies.find((e) => e.id === target),
    alive = b.enemies.filter((e) => e.life > 0).length;
  return (
    calculateActionPower(p, d, id, p.mana, foe) *
    Math.max(1, d.hits) *
    (d.target === 'all' ? alive : 1)
  );
}

/**
 * One player turn: a potion or Heal when low, Gather Qi or an attack when
 * saving Qi for a stronger technique,
 * otherwise whichever usable action hits hardest.
 */
function playTurn(
  s: Session,
  known: readonly SkillId[],
  random: () => number,
  potionBelow: number,
) {
  const b = s.battle!,
    p = s.player,
    life = p.life / p.maxLife,
    target = pickTarget(s),
    can = (id: CombatAction) => !unavailable(s, id, target);
  if (life < potionBelow)
    for (const slot of [0, 1] as const) {
      const id = slot ? 'potion1' : 'potion0';
      if (slottedBottle(p, slot)?.type !== 'qi' && can(id))
        if (act(s, id, b.token, random)) return 'potion';
    }
  if (life < 0.45 && can('heal')) {
    act(s, 'heal', b.token, random);
    return 'heal';
  }
  // A fight-long buff is worth its turn while enemies are fresh.
  for (const id of known)
    if (skills[id].effect === 'buff' && can(id)) {
      act(s, id, b.token, random);
      return id;
    }
  let best: CombatAction = 'attack';
  let bestPower = can('attack') ? score(s, 'attack', target) : -1;
  for (const id of known) {
    if (!can(id)) continue;
    const power = score(s, id, target);
    if (power > bestPower) {
      bestPower = power;
      best = id;
    }
  }
  // Free techniques give no Qi back. When a stronger one is out of reach only
  // for want of Qi, and the best in reach would not finish the target, gather
  // Qi (or attack for it) instead.
  let dream = 0;
  for (const id of known)
    if (unavailable(s, id, target) === 'Not enough Qi')
      dream = Math.max(dream, score(s, id, target));
  const free = best === 'attack' || skills[best as SkillId].cost === 0,
    foe = b.enemies.find((e) => e.id === target);
  if (free && dream > bestPower && bestPower < (foe?.life ?? 0))
    best = 'attack';
  if (best === 'attack' && can('charge')) {
    act(s, 'charge', b.token, random);
    return 'charge';
  }
  if (!act(s, best, b.token, random, target))
    throw new Error(`No legal action in ${b.encounterId}`);
  return best;
}

export function simulate(options: SimOptions): SimResult {
  const { stage, classId } = options,
    d = encounters[stage];
  if (!d) throw new Error(`Unknown stage "${stage}"`);
  if (!Object.hasOwn(classes, classId))
    throw new Error(`Unknown class "${classId}"`);
  const level = options.level ?? d.level + 1,
    runs = options.runs ?? 300,
    random = mulberry32(options.seed ?? 1);
  // Build the character once per row; each run clones the prepared snapshot.
  const base = simPlayer(stage, classId, level, options.gear !== false);
  const gear = worn(base.player).map(itemName);
  const known = activeSkills.filter((id) => hasSkill(base.player, id));
  const potionBelow = options.potionBelow ?? 0;
  let wins = 0,
    rounds = 0,
    lifeLeft = 0,
    potions = 0;
  for (let run = 0; run < runs; run++) {
    const s: Session = {
      world: {
        ...base.world,
        cleared: { ...base.world.cleared },
      },
      player: copyPlayer(base.player),
      battle: null,
      levelUp: null,
      encounterResult: null,
      position: { ...base.position },
      log: [],
    };
    if (!beginBattle(s, stage)) throw new Error(`Could not enter ${stage}`);
    const b = s.battle!;
    for (let step = 0; step < 2000; step++) {
      if (b.turn === 'player') {
        if (playTurn(s, known, random, potionBelow) === 'potion') potions++;
      } else if (b.turn === 'enemy' || b.turn === 'shadow') enemyAct(s, random);
      else break;
    }
    rounds += b.round;
    if (b.turn === 'victory') {
      wins++;
      lifeLeft += Math.max(0, s.player.life) / s.player.maxLife;
    }
  }
  return {
    stage,
    classId,
    level,
    runs,
    winRate: wins / runs,
    rounds: rounds / runs,
    lifeLeft: wins ? lifeLeft / wins : 0,
    potions: potions / runs,
    gear,
  };
}

/** Every stage of a portal, each at its own default level. */
export function simulateGate(
  portal: PortalId,
  options: Omit<SimOptions, 'stage' | 'level'> & { levelOffset?: number },
) {
  return Array.from({ length: portals[portal].count }, (_, i) => {
    const stage = `${portal}-${i + 1}`;
    return simulate({
      ...options,
      stage,
      level: encounters[stage].level + (options.levelOffset ?? 1),
    });
  });
}

export const classIds = Object.keys(classes) as ClassId[];
