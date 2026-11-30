import { treeIndex, type TreeNodeId } from '../../content/tree';
import type {
  ClassId,
  TreeIndex,
  TreeNodeDefinition,
} from '../../content/schema';

export interface TreeProgress {
  origin: ClassId | null;
  allocated: TreeNodeId[];
  masteries: Record<string, TreeNodeId>;
}

export const newTreeProgress = (): TreeProgress => ({
  origin: null,
  allocated: [],
  masteries: {},
});

export function copyTreeProgress(progress: TreeProgress): TreeProgress {
  return {
    origin: progress.origin,
    allocated: [...progress.allocated],
    masteries: { ...progress.masteries },
  };
}

/** Nodes currently connected to the player's origin through allocated nodes and free origins. */
export function reachableTreeNodes(
  progress: TreeProgress,
  index: TreeIndex = treeIndex,
): Set<TreeNodeId> {
  if (!progress.origin) return new Set<TreeNodeId>();
  const allowed = new Set<string>(progress.allocated);
  for (const originId of index.originIds) allowed.add(originId);
  const start = index.originByClass[progress.origin];
  const seen = new Set<TreeNodeId>([start]);
  const pending: TreeNodeId[] = [start];
  for (let head = 0; head < pending.length; head++) {
    const current = pending[head];
    for (const next of index.byId[current].connections)
      if (allowed.has(next) && !seen.has(next)) {
        seen.add(next);
        pending.push(next);
      }
  }
  return seen;
}

export function treeAllocationReason(
  progress: TreeProgress,
  id: TreeNodeId,
  index: TreeIndex = treeIndex,
  connected?: ReadonlySet<TreeNodeId>,
) {
  if (!progress.origin) return 'Choose an origin';
  const node: TreeNodeDefinition | undefined = index.byId[id];
  if (!node) return 'Unknown tree node';
  if (node.kind === 'origin') return 'Origin junctions are free';
  if (progress.allocated.includes(id)) return 'Already allocated';
  const reached = connected ?? reachableTreeNodes(progress, index);
  if (!node.connections.some((other) => reached.has(other)))
    return 'Unlock a neighboring node to reach this one.';
  if (
    node.masteryGroup &&
    progress.masteries[node.masteryGroup] &&
    progress.masteries[node.masteryGroup] !== id
  )
    return 'Choose only one mastery in this group';
  return null;
}

export function allocateTreeNode(
  progress: TreeProgress,
  id: TreeNodeId,
  index: TreeIndex = treeIndex,
) {
  if (treeAllocationReason(progress, id, index)) return false;
  progress.allocated.push(id);
  const node = index.byId[id];
  if (node.masteryGroup) progress.masteries[node.masteryGroup] = id;
  return true;
}

/** Clears purchased nodes while preserving the class-specific starting point. */
export function resetTreeProgress(progress: TreeProgress) {
  const refunded = progress.allocated.length;
  progress.allocated = [];
  progress.masteries = {};
  return refunded;
}

function assertShape(progress: TreeProgress) {
  if (
    !progress ||
    typeof progress !== 'object' ||
    !Array.isArray(progress.allocated) ||
    progress.allocated.some((id) => typeof id !== 'string') ||
    !progress.masteries ||
    typeof progress.masteries !== 'object' ||
    Array.isArray(progress.masteries)
  )
    throw new Error('Invalid tree progress');
}

/** Re-allocates stored nodes in any valid order; returns the rebuilt progress and ids that could not be placed. */
function rebuild(progress: TreeProgress, index: TreeIndex) {
  const copy: TreeProgress = {
    origin: progress.origin,
    allocated: [],
    masteries: {},
  };
  const remaining = new Set<TreeNodeId>(progress.allocated);
  const connected = reachableTreeNodes(copy, index);
  const expandFrom = (start: TreeNodeId) => {
    const queue = [start];
    connected.add(start);
    for (let head = 0; head < queue.length; head++) {
      for (const next of index.byId[queue[head]].connections) {
        if (connected.has(next)) continue;
        if (index.byId[next]?.kind === 'origin') {
          connected.add(next);
          queue.push(next);
        }
      }
    }
  };
  let changed = true;
  while (remaining.size && changed) {
    changed = false;
    for (const id of [...remaining])
      if (!treeAllocationReason(copy, id, index, connected)) {
        copy.allocated.push(id);
        const node = index.byId[id];
        if (node.masteryGroup) copy.masteries[node.masteryGroup] = id;
        expandFrom(id);
        remaining.delete(id);
        changed = true;
      }
  }
  return { copy, remaining: [...remaining] };
}

export function validateTreeProgress(
  progress: TreeProgress,
  index: TreeIndex = treeIndex,
) {
  assertShape(progress);
  if (progress.origin === null) {
    if (progress.allocated.length || Object.keys(progress.masteries).length)
      throw new Error('Unselected origin cannot have tree allocations');
    return;
  }
  if (!Object.hasOwn(index.originByClass, progress.origin))
    throw new Error('Unknown tree origin');
  if (new Set(progress.allocated).size !== progress.allocated.length)
    throw new Error('Duplicate tree allocation');
  const { copy, remaining } = rebuild(progress, index);
  if (remaining.length)
    throw new Error('Disconnected or invalid tree allocation');
  if (JSON.stringify(copy.masteries) !== JSON.stringify(progress.masteries))
    throw new Error('Invalid mastery selections');
}

/**
 * Keeps only allocations that are still valid for the current tree content,
 * refunding nodes that were removed, disconnected, or now conflict.
 */
export function pruneTreeProgress(
  progress: TreeProgress,
  index: TreeIndex = treeIndex,
) {
  assertShape(progress);
  if (progress.origin === null || !index.originByClass[progress.origin])
    return { ...newTreeProgress(), origin: progress.origin };
  return rebuild(progress, index).copy;
}
