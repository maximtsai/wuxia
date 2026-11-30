import { treeIndex } from '../../content/tree';
import {
  type ClassId,
  type SkillModifierField,
  type TreeIndex,
  type TreeNodeDefinition,
  type TreeStat,
} from '../../content/schema';
import type { TreeProgress } from './allocation';

/** Summed gameplay effects of every allocated tree node. */
export interface TreeModifiers {
  flat: Record<TreeStat, number>;
  percent: Record<TreeStat, number>;
  grantedSkills: Set<string>;
  skillModifiers: Record<string, Record<SkillModifierField, number>>;
  flags: Set<string>;
}

const zeroStats = (): Record<TreeStat, number> => ({
  strength: 0,
  speed: 0,
  maxLife: 0,
  maxMana: 0,
  maxEnergy: 0,
  defense: 0,
  qiDefense: 0,
  physicalPower: 0,
  qiPower: 0,
});

interface CachedTreeModifiers {
  origin: ClassId | null;
  allocated: readonly string[];
  mods: TreeModifiers;
}

const modifierCache = new WeakMap<
  TreeIndex,
  WeakMap<TreeProgress, CachedTreeModifiers>
>();

const EMPTY_MODS: TreeModifiers = {
  flat: zeroStats(),
  percent: zeroStats(),
  grantedSkills: new Set(),
  skillModifiers: {},
  flags: new Set(),
};

function sameList(a: readonly string[], b: readonly string[]) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

function accumulateNode(mods: TreeModifiers, node: TreeNodeDefinition) {
  for (const effect of node.effects)
    switch (effect.type) {
      case 'stat':
        mods.flat[effect.stat] += effect.amount;
        break;
      case 'statPercent':
        mods.percent[effect.stat] += effect.percent;
        break;
      case 'grantSkill':
        mods.grantedSkills.add(effect.skill);
        break;
      case 'skillModifier':
        mods.skillModifiers[effect.skill] ??= {
          cost: 0,
          power: 0,
          hits: 0,
          uses: 0,
          percent: 0,
          turns: 0,
        };
        mods.skillModifiers[effect.skill][effect.field] += effect.amount;
        break;
      case 'flag':
        mods.flags.add(effect.flag);
        break;
    }
}

/**
 * Tolerates missing progress and unknown ids so it is safe while a save is still
 * being validated. Results are memoized per `(index, tree)` and automatically
 * invalidated whenever `tree.origin` or `tree.allocated` changes.
 */
export function treeModifiers(
  tree: TreeProgress | undefined,
  index: TreeIndex = treeIndex,
): TreeModifiers {
  if (!tree || !Array.isArray(tree.allocated)) return EMPTY_MODS;
  let byTree = modifierCache.get(index);
  if (!byTree) {
    byTree = new WeakMap();
    modifierCache.set(index, byTree);
  }
  const cached = byTree.get(tree);
  if (
    cached &&
    cached.origin === tree.origin &&
    sameList(cached.allocated, tree.allocated)
  )
    return cached.mods;

  const mods: TreeModifiers = {
    flat: zeroStats(),
    percent: zeroStats(),
    grantedSkills: new Set(),
    skillModifiers: {},
    flags: new Set(),
  };
  // Only your own origin and allocated nodes contribute effects.
  const origin = tree.origin ? index.originByClass[tree.origin] : undefined;
  if (origin) {
    const node = index.byId[origin];
    if (node) accumulateNode(mods, node);
  }
  for (const id of tree.allocated) {
    const node = index.byId[id];
    if (node) accumulateNode(mods, node);
  }
  byTree.set(tree, {
    origin: tree.origin,
    allocated: [...tree.allocated],
    mods,
  });
  return mods;
}

/** Applies flat then percentage bonuses to a base value, floored and never below `min`. */
export function applyTreeStat(
  mods: TreeModifiers,
  stat: TreeStat,
  base: number,
  min = 0,
) {
  return Math.max(
    min,
    Math.floor((base + mods.flat[stat]) * (1 + mods.percent[stat] / 100)),
  );
}

/** For rules implemented in code that a node switches on via a `flag` effect. */
export function hasTreeFlag(tree: TreeProgress | undefined, flag: string) {
  return treeModifiers(tree).flags.has(flag);
}
