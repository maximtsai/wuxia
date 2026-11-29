import {
  encounters,
  type EnemyDefinition,
  type EncounterDefinition,
} from '../content/phase2';
import { enemyTypes, type EnemyMove, type EnemyType } from '../content/enemies';

/**
 * A deliberately vague gate preview: how dangerous a stage is for you, who
 * you will face (by fighting style only), and up to two warnings for anything
 * that stands out. Exact stats, moves and turn order stay hidden.
 */
export type Danger = 'easy' | 'fair' | 'hard' | 'deadly';
export type FoeStyle = EnemyDefinition['behavior'];
export type Warning =
  | 'Rises again'
  | 'Shielded'
  | 'Escalates'
  | 'Drains Qi'
  | 'Hits hard'
  | 'Quick'
  | 'Tough';

export interface GatePreview {
  danger: Danger;
  foes: FoeStyle[];
  warnings: Warning[];
}

/** Each opponent beyond the first counts as this many extra levels of danger. */
export const LEVELS_PER_EXTRA_OPPONENT = 2;
/**
 * How the stage will feel to fight: its level against the player's, with
 * every opponent beyond the first counted as extra levels.
 */
export function danger(
  stageLevel: number,
  playerLevel: number,
  opponents = 1,
): Danger {
  const gap =
    stageLevel +
    LEVELS_PER_EXTRA_OPPONENT * Math.max(0, opponents - 1) -
    playerLevel;
  return gap <= -3 ? 'easy' : gap <= 0 ? 'fair' : gap <= 2 ? 'hard' : 'deadly';
}

/**
 * Warnings come from each enemy's type: its traits and its moves. Order
 * matters; the first two that apply are shown.
 */
function warnings(stage: EncounterDefinition): Warning[] {
  const types: EnemyType[] = stage.enemies.map((e) => enemyTypes[e.type]),
    moves = types.flatMap((t) => Object.values(t.moves) as EnemyMove[]);
  const found: Warning[] = [];
  if (types.some((t) => t.revive)) found.push('Rises again');
  if (stage.enemies.some((e) => e.shield > 0)) found.push('Shielded');
  if (moves.some((m) => m.buff && m.buff.cap === undefined && !m.once))
    found.push('Escalates');
  if (moves.some((m) => m.kind === 'drain')) found.push('Drains Qi');
  const has = (trait: NonNullable<EnemyType['traits']>[number]) =>
    types.some((t) => t.traits?.includes(trait));
  if (has('hitsHard')) found.push('Hits hard');
  if (has('quick')) found.push('Quick');
  if (has('tough')) found.push('Tough');
  return found.slice(0, 2);
}

/** The boss a stage sends, if it sends one. */
export function bossOf(stage: EncounterDefinition | undefined) {
  return (
    stage?.enemies.find((e) => (enemyTypes[e.type] as EnemyType).boss) ?? null
  );
}

export function gatePreview(id: string, playerLevel: number): GatePreview {
  const stage = encounters[id];
  return {
    danger: danger(stage.level, playerLevel, stage.enemies.length),
    foes: stage.enemies.map((e) => e.behavior),
    warnings: stage.training ? [] : warnings(stage),
  };
}
