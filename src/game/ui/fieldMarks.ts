import { enemyTypes, type EnemyType } from '../../content/enemies';
import { VICIOUS_MULTIPLIER } from '../../content/catalog';
import type { Battle, Fighter, Intent } from '../../core/types';
import { intentIcons, type IconKind } from '../icons';

/**
 * What the battlefield shows about a fighter without words: the badge for an
 * enemy's next move, and the small icon-and-number marks for what is in play
 * on each fighter. Drawing lives in the canvas and the phone panel; this is
 * the meaning, kept free of both so it can be tested.
 */
export type IntentBadge = {
  /** What kind of move it is. */
  icon: IconKind;
  /** How hard an attack hits next to this enemy's ordinary blow. */
  weight: 'light' | 'normal' | 'heavy';
  /** Blows in the move; drawn as pips when more than one. */
  hits: number;
  /** A second, smaller icon for what the move also does. */
  effect?: IconKind;
  /** Aimed at the summoned shadow instead of the player. */
  ally: boolean;
};

/** Total damage, as a share of the enemy's ordinary blow, at or under which
 * an attack reads as light and at or over which it reads as heavy. */
const LIGHT = 0.8,
  HEAVY = 1.4;

export function intentBadge(
  intent: Intent,
  enemy: Pick<Fighter, 'damage' | 'type'>,
): IntentBadge {
  const attack = intent.kind === 'physical' || intent.kind === 'magic',
    hits = attack ? Math.max(1, intent.hits ?? 1) : 1,
    share = attack ? (intent.power * hits) / Math.max(1, enemy.damage) : 1;
  const move =
    enemy.type && intent.move
      ? (enemyTypes[enemy.type] as EnemyType).moves[intent.move]
      : undefined;
  const buff: IconKind | undefined = move?.buff
    ? move.buff.stat === 'damage'
      ? 'damage-up'
      : 'defense-up'
    : undefined;
  // A buff shows which stat it raises; any other move that also buffs, sets
  // a status or bites a shield carries that as its rider.
  const icon = intent.kind === 'buff' && buff ? buff : intentIcons[intent.kind];
  const effect =
    intent.status ?? (intent.shieldBreak ? 'shield' : undefined) ?? buff;
  return {
    icon,
    weight: share <= LIGHT ? 'light' : share >= HEAVY ? 'heavy' : 'normal',
    hits,
    effect: effect === icon ? undefined : effect,
    ally: intent.target === 'shadow',
  };
}

/** One thing in play on a fighter: an icon and the number that goes with it. */
export type FieldMark = { icon: IconKind; value: string };

const statusMarks = (fighter: { statuses: Fighter['statuses'] }): FieldMark[] =>
  fighter.statuses
    .filter((s) => s.turns > 0)
    .map((s) => ({ icon: s.kind, value: String(s.turns) }));

/** Shield, Qi (for enemies that spend it), statuses and buff stacks. */
export function enemyMarks(e: Fighter): FieldMark[] {
  const type = e.type ? (enemyTypes[e.type] as EnemyType) : undefined,
    spendsQi =
      !type || Object.values(type.moves).some((m) => (m.cost ?? 0) > 0);
  return [
    ...(e.shield > 0
      ? [{ icon: 'shield' as const, value: String(e.shield) }]
      : []),
    ...(spendsQi ? [{ icon: 'qi' as const, value: String(e.mana) }] : []),
    ...statusMarks(e),
    ...Object.entries(e.stacks ?? {})
      .filter(([, n]) => n > 0)
      .map(([id, n]): FieldMark => {
        // Stacks are kept under the move's name.
        const stat = Object.values(type?.moves ?? {}).find((m) => m.name === id)
          ?.buff?.stat;
        return {
          icon:
            stat === 'damage'
              ? 'damage-up'
              : stat === 'defense'
                ? 'defense-up'
                : 'rank',
          value: String(n),
        };
      }),
  ];
}

/** The player's shield, draught effects and statuses; Life and Qi have bars. */
export function playerMarks(b: Battle): FieldMark[] {
  return [
    ...(b.playerShield > 0
      ? [{ icon: 'shield' as const, value: String(b.playerShield) }]
      : []),
    ...(b.ward > 0 ? [{ icon: 'guard' as const, value: String(b.ward) }] : []),
    ...(b.vicious
      ? [{ icon: 'damage-up' as const, value: `×${VICIOUS_MULTIPLIER}` }]
      : []),
    ...(b.cleansed > 0
      ? [{ icon: 'cleanse' as const, value: String(b.cleansed) }]
      : []),
    ...(b.extraTurns > 0
      ? [{ icon: 'fast' as const, value: `+${b.extraTurns}` }]
      : []),
    ...statusMarks(b),
  ];
}
