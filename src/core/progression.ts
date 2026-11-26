import {
  classes,
  skills,
  type ClassId,
  type Skill,
  type SkillId,
  type StatChoice,
} from '../content/phase2';
import { treeIndex, type TreeNodeId } from '../content/tree';
import type { TreeIndex } from '../content/schema';
import type { Player } from './types';
import {
  armours,
  BARE_HANDS,
  headGear,
  isItem,
  itemKind,
  itemName,
  itemPrice,
  itemStrength,
  potions,
  sellPrice,
  shields,
  weapons,
  type ItemId,
  type ItemKind,
  type StatBonus,
} from '../content/catalog';
import {
  allocateTreeNode,
  resetTreeProgress,
  treeAllocationReason,
} from './tree/allocation';
import { applyTreeStat, treeModifiers } from './tree/effects';
import { leveling } from '../content/balance';
export function starter(p: Player): SkillId {
  return classes[p.classId ?? 'balanced'].starter;
}
/**
 * Your Physical Defense or Qi Resistance: class, tree nodes, then worn armour
 * and head gear. It protects only your Life; a shield has its own defense,
 * which protects only it.
 */
export function playerDefense(p: Player, kind: 'physical' | 'magic') {
  const c = classes[p.classId ?? 'balanced'];
  const worn = [
    p.armour ? armours[p.armour] : null,
    p.head ? headGear[p.head] : null,
  ].reduce(
    (sum, d) =>
      sum +
      (d ? (kind === 'physical' ? d.physicalDefense : d.qiResistance) : 0),
    0,
  );
  return (
    applyTreeStat(
      treeModifiers(p.tree),
      kind === 'physical' ? 'defense' : 'qiDefense',
      kind === 'physical' ? c.defense : c.magicDefense,
    ) + worn
  );
}
/** The weapon you fight with: the equipped one, else bare hands. */
export const heldWeapon = (p: Player) =>
  p.weapon ? weapons[p.weapon] : BARE_HANDS;
/** Stats added by the shield, armour and head gear you wear. */
function gearBonus(p: Player): StatBonus {
  const sum = { maxLife: 0, maxMana: 0, speed: 0 };
  for (const d of [
    p.shield ? shields[p.shield] : null,
    p.armour ? armours[p.armour] : null,
    p.head ? headGear[p.head] : null,
  ]) {
    if (!d) continue;
    sum.maxLife += d.maxLife;
    sum.maxMana += d.maxMana;
    sum.speed += d.speed;
  }
  return sum;
}
export function syncStats(p: Player, index: TreeIndex = treeIndex) {
  const c = classes[p.classId ?? 'balanced'],
    bonus =
      Math.floor(p.level / leveling.milestoneLevels) *
      leveling.statsPerMilestone,
    tree = treeModifiers(p.tree, index),
    // Worn shields, armour and head gear may add stats.
    extra = gearBonus(p);
  const count = (id: StatChoice) => p.choices.filter((v) => v === id).length;
  p.strength = applyTreeStat(
    tree,
    'strength',
    c.strength + bonus + count('strength') * c.growth.strength,
  );
  p.speed = applyTreeStat(
    tree,
    'speed',
    c.speed + bonus + count('speed') * c.growth.speed + (extra.speed ?? 0),
  );
  p.maxLife = applyTreeStat(
    tree,
    'maxLife',
    c.life +
      (p.level - 1) * leveling.lifePerLevel +
      count('life') * c.growth.life +
      (extra.maxLife ?? 0),
    1,
  );
  p.maxMana = applyTreeStat(
    tree,
    'maxMana',
    c.mana +
      (p.level - 1) * leveling.qiPerLevel +
      count('mana') * c.growth.mana +
      (extra.maxMana ?? 0),
  );
  p.maxEnergy = applyTreeStat(
    tree,
    'maxEnergy',
    leveling.baseEnergy + (p.level - 1) * leveling.energyPerLevel,
    1,
  );
}
/** A technique's rank: the highest granted by your origin and allocated tree nodes. */
export function skillRank(p: Player, id: SkillId, index = treeIndex) {
  return treeModifiers(p.tree, index).grantedRanks[id] ?? 0;
}
/** Skill definition with tree modifiers applied to cost, power, and hits. */
export function effectiveSkill(
  p: Player,
  id: SkillId,
  index = treeIndex,
): Skill {
  const base: Skill = skills[id],
    mod = treeModifiers(p.tree, index).skillModifiers[id];
  if (!mod) return base;
  return {
    ...base,
    cost: Math.max(0, Math.round(base.cost + mod.cost)),
    power: Math.max(0, base.power + mod.power),
    hits: base.hits > 0 ? Math.max(1, Math.round(base.hits + mod.hits)) : 0,
    // Tree nodes can add uses to limited techniques but never limit unlimited ones.
    uses:
      base.uses === undefined
        ? undefined
        : Math.max(1, Math.round(base.uses + mod.uses)),
    percent:
      base.percent === undefined
        ? undefined
        : Math.max(0, base.percent + mod.percent),
  };
}
export function effectiveSpeed(p: Player) {
  return p.speed + skillRank(p, 'shadowBlend') * 2;
}
export function earnedSkillPoints(p: Player) {
  return (
    (p.level - 1) * leveling.skillPointsPerLevel +
    Math.floor(p.level / leveling.milestoneLevels) *
      leveling.skillPointsPerMilestone
  );
}
/** Each allocated tree node spends one Skill Point; your origin is free. */
export function freeSkillPoints(p: Player) {
  return earnedSkillPoints(p) - (p.tree?.allocated?.length ?? 0);
}
/** Why a tree node cannot be allocated right now, or null when it can. */
export function treeNodeReason(p: Player, id: TreeNodeId): string | null {
  if (!p.classId) return 'Choose a class';
  const reason = treeAllocationReason(p.tree, id);
  if (reason) return reason;
  // A technique node opens at its technique's level.
  const level = Math.max(
    0,
    ...(treeIndex.byId[id]?.effects ?? []).map((e) =>
      e.type === 'grantSkill' && Object.hasOwn(skills, e.skill)
        ? skills[e.skill as SkillId].level
        : 0,
    ),
  );
  if (p.level < level) return `Requires level ${level}`;
  if (freeSkillPoints(p) < 1) return 'No Skill Points';
  return null;
}
/**
 * The node you buy to learn a technique: its lowest-rank grant outside an
 * origin. A class starter comes free with its own origin; other classes learn
 * it from the rank II node beside that origin.
 */
export function techniqueNode(skill: SkillId) {
  const rank = (n: (typeof treeIndex.nodes)[number]) =>
    Math.min(
      ...n.effects.map((e) =>
        e.type === 'grantSkill' && e.skill === skill ? e.rank : Infinity,
      ),
    );
  return treeIndex.nodes
    .filter((n) => n.kind !== 'origin' && rank(n) < Infinity)
    .sort((a, b) => rank(a) - rank(b))[0]?.id as TreeNodeId | undefined;
}
/**
 * The unbought nodes on the shortest path from your origin to `goal`, in the
 * order they must be allocated (origins are free junctions and skipped).
 */
export function pathTo(p: Player, goal: TreeNodeId): TreeNodeId[] {
  if (!p.tree.origin || !treeIndex.byId[goal]) return [];
  const start = treeIndex.originByClass[p.tree.origin] as TreeNodeId;
  const from = new Map<TreeNodeId, TreeNodeId | null>([[start, null]]);
  const queue = [start];
  while (queue.length && !from.has(goal)) {
    const id = queue.shift()!;
    for (const next of treeIndex.byId[id].connections as TreeNodeId[])
      if (!from.has(next)) {
        from.set(next, id);
        queue.push(next);
      }
  }
  const path: TreeNodeId[] = [];
  for (let id: TreeNodeId | null = goal; id; id = from.get(id) ?? null)
    if (treeIndex.byId[id].kind !== 'origin' && !p.tree.allocated.includes(id))
      path.unshift(id);
  return from.has(goal) ? path : [];
}
export function allocateNode(p: Player, id: TreeNodeId) {
  if (treeNodeReason(p, id)) return false;
  allocateTreeNode(p.tree, id);
  syncStats(p);
  p.life = Math.min(p.life, p.maxLife);
  p.mana = Math.min(p.mana, p.maxMana);
  p.energy = Math.min(p.energy, p.maxEnergy);
  return true;
}
export function chooseStat(p: Player, id: StatChoice) {
  if (
    !['strength', 'speed', 'life', 'mana'].includes(id) ||
    p.choices.length >= p.level - 1
  )
    return false;
  p.choices.push(id);
  syncStats(p);
  return true;
}
export function selectClass(p: Player, id: ClassId) {
  if (p.classId || !Object.hasOwn(classes, id)) return false;
  const life = p.life / p.maxLife,
    mana = p.mana / p.maxMana;
  p.classId = id;
  p.tree = { origin: id, allocated: [], masteries: {} };
  // Each class starts with one draught of its own, slotted and full.
  const potion = classes[id].potion;
  p.bottles = [
    { id: `b-${potion}`, type: potion, charges: potions[potion].charges },
  ];
  p.potionSlots = [`b-${potion}`, null];
  syncStats(p);
  p.life = Math.min(p.maxLife, Math.round(life * p.maxLife));
  p.mana = Math.min(p.maxMana, Math.round(mana * p.maxMana));
  return true;
}
/** EXP needed to leave `level`; at the level cap EXP stays capped at the last span. */
export function xpToNext(level: number) {
  return leveling.expPerLevel * Math.min(level, LEVEL_CAP);
}
/** The highest level. A rule, not a tuning number. */
export const LEVEL_CAP = 99;
export function addExperience(p: Player, amount: number) {
  p.xp += amount;
  let levels = 0;
  while (p.level < LEVEL_CAP && p.xp >= xpToNext(p.level)) {
    p.xp -= xpToNext(p.level);
    p.level++;
    levels++;
  }
  if (p.level === LEVEL_CAP) p.xp = Math.min(p.xp, xpToNext(LEVEL_CAP));
  syncStats(p);
  if (levels) {
    p.life = p.maxLife;
    p.mana = p.maxMana;
    p.energy = p.maxEnergy;
  }
  return levels;
}
export function respecPreview(p: Player) {
  const preview = {
    ...p,
    choices: [],
    tree: { origin: p.tree.origin, allocated: [], masteries: {} },
  } as Player;
  syncStats(preview);
  return {
    price: p.level,
    strength: preview.strength,
    speed: preview.speed,
    maxLife: preview.maxLife,
    maxMana: preview.maxMana,
    statPoints: p.level - 1,
    skillPoints: earnedSkillPoints(p),
    treeNodes: p.tree.allocated.length,
    /** Worn items the lower Strength would take off. */
    unequip: worn(p).filter(
      (id) =>
        p.strength >= itemStrength(id) && preview.strength < itemStrength(id),
    ),
  };
}
export function respec(p: Player) {
  const v = respecPreview(p);
  if (
    !p.classId ||
    (!p.choices.length && !p.tree.allocated.length) ||
    p.gold < v.price
  )
    return false;
  p.gold -= v.price;
  p.choices = [];
  resetTreeProgress(p.tree);
  syncStats(p);
  p.life = Math.min(p.life, p.maxLife);
  p.mana = Math.min(p.mana, p.maxMana);
  p.energy = Math.min(p.energy, p.maxEnergy);
  dropTooHeavy(p);
  return true;
}

/** Bag slots a shop fills before it stops selling to you. */
export const BAG_SIZE = 8;
/** The item in one equipment slot, if any. */
export const wornIn = (p: Player, kind: ItemKind): ItemId | null => p[kind];
/** Everything you are wearing. */
export const worn = (p: Player) =>
  [p.head, p.weapon, p.armour, p.shield].filter(
    (id): id is NonNullable<typeof id> => id !== null,
  );
export const owns = (p: Player, id: ItemId) =>
  p.bag.includes(id) || worn(p).includes(id);
export const bagFull = (p: Player) => p.bag.length >= BAG_SIZE;
/** A new item goes in the bag (a reward may push it past `BAG_SIZE`). */
export function giveItem(p: Player, id: ItemId) {
  if (!owns(p, id)) p.bag.push(id);
}
function setWorn(p: Player, kind: ItemKind, id: ItemId | null) {
  (p as unknown as Record<ItemKind, ItemId | null>)[kind] = id;
}
/** Worn stats changed: recompute them and keep Life and Qi inside the maximums. */
function refit(p: Player) {
  syncStats(p);
  p.life = Math.min(p.life, p.maxLife);
  p.mana = Math.min(p.mana, p.maxMana);
}
/** Why a bag item cannot be put on, or null when it can. */
export function wearReason(p: Player, id: ItemId) {
  if (!p.bag.includes(id)) return 'Not in your bag';
  if (p.strength < itemStrength(id))
    return `Needs ${itemStrength(id)} Strength`;
  return null;
}
/** Puts on a bag item; whatever was in its slot takes its place in the bag. */
export function wear(p: Player, id: ItemId) {
  if (wearReason(p, id)) return false;
  const kind = itemKind(id),
    old = wornIn(p, kind),
    at = p.bag.indexOf(id);
  if (old) p.bag[at] = old;
  else p.bag.splice(at, 1);
  setWorn(p, kind, id);
  refit(p);
  return true;
}
/** Takes off what one slot holds and puts it in the bag, if there is room. */
export function takeOff(p: Player, kind: ItemKind) {
  const id = wornIn(p, kind);
  if (!id || bagFull(p)) return false;
  setWorn(p, kind, null);
  p.bag.push(id);
  refit(p);
  return true;
}
/** Why an item cannot be sold, or null when it can. */
export function sellReason(p: Player, id: ItemId) {
  if (!isItem(id) || !owns(p, id)) return 'You don’t have that';
  if (itemPrice(id) === 0) return `The ${itemName(id)} is a keepsake`;
  return null;
}
/** Sells a bag or worn item for half its price. */
export function sellItem(p: Player, id: ItemId) {
  if (sellReason(p, id)) return false;
  const kind = itemKind(id);
  if (wornIn(p, kind) === id) {
    setWorn(p, kind, null);
    refit(p);
  } else p.bag.splice(p.bag.indexOf(id), 1);
  p.gold += sellPrice(id);
  return true;
}
/** After Strength falls, worn items you can no longer use go to the bag. */
export function dropTooHeavy(p: Player) {
  let changed = false;
  for (const kind of ['weapon', 'armour', 'shield', 'head'] as const) {
    const id = wornIn(p, kind);
    if (id && p.strength < itemStrength(id)) {
      setWorn(p, kind, null);
      p.bag.push(id);
      changed = true;
    }
  }
  if (changed) refit(p);
  return changed;
}
