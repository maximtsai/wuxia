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
  enemyAct,
  newSession,
  slottedBottle,
  unavailable,
  type Session,
} from '../core/session';
import {
  addExperience,
  chooseStat,
  effectiveSkill,
  allocateNode,
  freeSkillPoints,
  pathTo,
  techniqueNode,
  selectClass,
  skillRank,
  xpToNext,
} from '../core/progression';
import { basicAttack, calculateActionPower } from '../core/combat/actions';
import { treeIndex } from '../content/tree';
import type { Player } from '../core/types';

/**
 * The order each class unlocks techniques in, through the skill tree: each is
 * reached by the shortest path of nodes, as soon as points and level allow.
 * Leftover points then take rank II nodes of known techniques, then anything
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
    'shuriken',
    'energyShot',
    'energyField',
    'heal',
    'blastFire',
    'manaBomb',
    'annihilate',
  ],
  shadow: [
    'stab',
    'speedStrike',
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

/**
 * A player of the class at the level, with stat picks spread evenly and only
 * the starting skill, standing at the stage's portal with it unlocked.
 */
export function simPlayer(stage: string, classId: ClassId, level: number) {
  const s = newSession(),
    p = s.player;
  selectClass(p, classId);
  let xp = 0;
  for (let l = 1; l < level; l++) xp += xpToNext(l);
  addExperience(p, xp);
  const picks = ['strength', 'life', 'speed', 'mana'] as const;
  for (let i = 0; i < level - 1; i++) chooseStat(p, picks[i % picks.length]);
  for (const id of BUILDS[classId]) if (!skillRank(p, id)) unlock(p, id);
  // Rank II nodes of known techniques, then whatever is next to the path.
  for (const node of treeIndex.nodes)
    if (
      node.effects.some(
        (e) =>
          e.type === 'grantSkill' &&
          e.rank > 1 &&
          skillRank(p, e.skill as SkillId) > 0,
      )
    )
      allocateNode(p, node.id);
  for (let spent = true; spent && freeSkillPoints(p) > 0;) {
    spent = false;
    for (const node of treeIndex.nodes)
      if (allocateNode(p, node.id)) spent = true;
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
  if (goal) for (const id of pathTo(p, goal)) if (!allocateNode(p, id)) return;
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
    rank = id === 'attack' ? 1 : skillRank(p, id as SkillId),
    alive = b.enemies.filter((e) => e.life > 0).length;
  return (
    calculateActionPower(p, d, id, rank, p.mana, foe) *
    Math.max(1, d.hits) *
    (d.target === 'all' ? alive : 1)
  );
}

/**
 * One player turn: a potion or Heal when low, Gather Qi when out of Qi,
 * otherwise whichever usable action hits hardest.
 */
function playTurn(s: Session, random: () => number, potionBelow: number) {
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
  if (life < 0.45 && skillRank(p, 'heal') && can('heal')) {
    act(s, 'heal', b.token, random);
    return 'heal';
  }
  const known = activeSkills.filter((id) => skillRank(p, id) > 0);
  const options = (['attack', ...known] as CombatAction[])
    .filter((id) => id === 'attack' || skills[id as SkillId].kind !== 'passive')
    .filter(can)
    .map((id) => ({ id, power: score(s, id, target) }))
    .sort((a, c) => c.power - a.power);
  const best = options[0]?.id ?? 'attack';
  if (best === 'attack' && skillRank(p, 'charge') && can('charge')) {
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
  let wins = 0,
    rounds = 0,
    lifeLeft = 0,
    potions = 0;
  for (let run = 0; run < runs; run++) {
    const s = simPlayer(stage, classId, level);
    if (!beginBattle(s, stage)) throw new Error(`Could not enter ${stage}`);
    const b = s.battle!;
    for (let step = 0; step < 2000; step++) {
      if (b.turn === 'player') {
        if (playTurn(s, random, options.potionBelow ?? 0) === 'potion')
          potions++;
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
