import {
  encounters,
  type EnemyDefinition,
  type EncounterDefinition,
} from '../content/phase2';
import { enemyTypes, type EnemyMove, type EnemyType } from '../content/enemies';

/**
 * The fighters' roles and up to two warnings about their mechanics.
 */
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
  foes: FoeStyle[];
  warnings: Warning[];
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

export function gatePreview(id: string): GatePreview {
  const stage = encounters[id];
  return {
    foes: stage.enemies.map((e) => e.behavior),
    warnings: stage.training ? [] : warnings(stage),
  };
}
