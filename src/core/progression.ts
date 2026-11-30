import {
  classes,
  skills,
  type ClassId,
  type Skill,
  type SkillId,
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
import { leveling, STATUS_TURNS } from '../content/balance';
import { t } from '../text';
/**
 * Your Physical Defense or Qi Resistance: class, tree nodes, then worn armour
 * and head gear. It protects only your Life; a shield has its own defense,
 * which protects only it.
 */
export function playerDefense(p: Player, kind: 'physical' | 'magic') {
  const c = classes[p.classId ?? 'balanced'];
  let worn = 0;
  if (p.armour) {
    const d = armours[p.armour];
    worn += kind === 'physical' ? d.physicalDefense : d.qiResistance;
  }
  if (p.head) {
    const d = headGear[p.head];
    worn += kind === 'physical' ? d.physicalDefense : d.qiResistance;
  }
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
  let maxLife = 0,
    maxMana = 0,
    speed = 0;
  if (p.shield) {
    const d = shields[p.shield];
    maxLife += d.maxLife;
    maxMana += d.maxMana;
    speed += d.speed;
  }
  if (p.armour) {
    const d = armours[p.armour];
    maxLife += d.maxLife;
    maxMana += d.maxMana;
    speed += d.speed;
  }
  if (p.head) {
    const d = headGear[p.head];
    maxLife += d.maxLife;
    maxMana += d.maxMana;
    speed += d.speed;
  }
  return { maxLife, maxMana, speed };
}
export function syncStats(p: Player, index: TreeIndex = treeIndex) {
  const c = classes[p.classId ?? 'balanced'],
    bonus =
      Math.floor(p.level / leveling.milestoneLevels) *
      leveling.statsPerMilestone,
    tree = treeModifiers(p.tree, index),
    // Worn shields, armour and head gear may add stats.
    extra = gearBonus(p);
  p.strength = applyTreeStat(tree, 'strength', c.strength + bonus);
  p.speed = applyTreeStat(tree, 'speed', c.speed + bonus + (extra.speed ?? 0));
  p.maxLife = applyTreeStat(
    tree,
    'maxLife',
    c.life + (p.level - 1) * leveling.lifePerLevel + (extra.maxLife ?? 0),
    1,
  );
  p.maxMana = applyTreeStat(
    tree,
    'maxMana',
    c.mana + (p.level - 1) * leveling.qiPerLevel + (extra.maxMana ?? 0),
  );
  p.maxEnergy = applyTreeStat(
    tree,
    'maxEnergy',
    leveling.baseEnergy + (p.level - 1) * leveling.energyPerLevel,
    1,
  );
}
export function hasSkill(p: Player, id: SkillId, index = treeIndex) {
  return treeModifiers(p.tree, index).grantedSkills.has(id);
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
    // A mastery can make a status it applies last longer.
    turns:
      base.turns === undefined && !mod.turns
        ? undefined
        : Math.max(1, Math.round((base.turns ?? STATUS_TURNS) + mod.turns)),
  };
}
export function effectiveSpeed(p: Player) {
  return (
    p.speed +
    (hasSkill(p, 'shadowBlend') ? effectiveSkill(p, 'shadowBlend').power : 0)
  );
}
export function earnedSkillPoints(p: Player) {
  if (!p.classId) return 0;
  return (
    (p.level - 1) * leveling.skillPointsPerLevel +
    Math.floor(p.level / leveling.milestoneLevels) *
      leveling.skillPointsPerMilestone
  );
}
/** Each allocated tree node spends one Skill Point; your origin is free. */
export function freeSkillPoints(p: Player) {
  return earnedSkillPoints(p) - p.tree.allocated.length;
}
/** Why a tree node cannot be allocated right now, or null when it can. */
export function treeNodeReason(
  p: Player,
  id: TreeNodeId,
  connected?: ReadonlySet<TreeNodeId>,
): string | null {
  if (!p.classId) return 'Choose a class';
  const reason = treeAllocationReason(p.tree, id, treeIndex, connected);
  if (reason) return reason;
  // A technique node opens at its technique's level.
  let level = 0;
  for (const e of treeIndex.byId[id]?.effects ?? [])
    if (e.type === 'grantSkill' && Object.hasOwn(skills, e.skill))
      level = Math.max(level, skills[e.skill as SkillId].level);
  if (p.level < level) return `Requires level ${level}`;
  if (freeSkillPoints(p) < 1) return 'No Skill Points';
  return null;
}
export function techniqueNode(skill: SkillId) {
  return treeIndex.bySkill[skill]?.id as TreeNodeId | undefined;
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
  for (let head = 0; head < queue.length && !from.has(goal); head++) {
    const id = queue[head];
    for (const next of treeIndex.byId[id].connections as TreeNodeId[])
      if (!from.has(next)) {
        from.set(next, id);
        queue.push(next);
      }
  }
  if (!from.has(goal)) return [];
  const path: TreeNodeId[] = [];
  for (let id: TreeNodeId | null = goal; id; id = from.get(id) ?? null)
    if (treeIndex.byId[id].kind !== 'origin' && !p.tree.allocated.includes(id))
      path.push(id);
  path.reverse();
  return path;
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
  const preview: Player = {
    ...p,
    bag: [...p.bag],
    tree: { origin: p.tree.origin, allocated: [], masteries: {} },
  };
  syncStats(preview);
  dropTooHeavy(preview);
  return {
    price: p.level,
    strength: preview.strength,
    speed: preview.speed,
    maxLife: preview.maxLife,
    maxMana: preview.maxMana,
    skillPoints: earnedSkillPoints(p),
    treeNodes: p.tree.allocated.length,
    /** Worn items the lower Strength would take off. */
    unequip: preview.bag.slice(p.bag.length),
  };
}
export function respec(p: Player) {
  const v = respecPreview(p);
  if (!p.classId || !p.tree.allocated.length || p.gold < v.price) return false;
  p.gold -= v.price;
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
  p.weapon === id ||
  p.armour === id ||
  p.shield === id ||
  p.head === id ||
  p.bag.includes(id);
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
/** The refusal for a price the player cannot pay: the gold still to earn. */
export function needsGold(p: Player, price: number) {
  return t('refuse.gold', {
    gold: t('gold.amount', { n: Math.max(0, price - p.gold) }),
  });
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
