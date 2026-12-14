import { enemyTypes, type EnemyType } from '../../content/enemies';
import { VICIOUS_MULTIPLIER, WARD_REDUCTION } from '../../content/catalog';
import { statusArt } from './combatEffects';
import type { Battle, Fighter, Intent } from '../../core/types';
import { skills, type SkillId } from '../../content/phase2';
import { intentIcons, skillIcons, type IconKind } from '../icons';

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

/** Plaque sizes, in battlefield units, for a light, ordinary and heavy move. */
export const INTENT_BADGE_SIZE = { light: 62, normal: 80, heavy: 102 };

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
    (intent.redirected ? 'parry' : undefined) ??
    intent.status ??
    intent.selfStatus ??
    (intent.shieldBreak ? 'shield' : undefined) ??
    buff;
  return {
    icon,
    weight: share <= LIGHT ? 'light' : share >= HEAVY ? 'heavy' : 'normal',
    hits,
    effect: effect === icon ? undefined : effect,
    ally: intent.target === 'shadow',
  };
}

/**
 * One thing in play on a fighter: an icon and the number that goes with it,
 * and what it is and does, for the box shown when it is pointed at.
 */
export type FieldMark = {
  icon: IconKind;
  value: string;
  name: string;
  effect: string;
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

const statusMarks = (fighter: { statuses: Fighter['statuses'] }): FieldMark[] =>
  fighter.statuses
    .filter((s) => s.turns > 0)
    .map((s) => ({
      icon: s.kind,
      value: String(s.turns),
      name: statusArt[s.kind].name,
      effect:
        s.kind === 'parry'
          ? `Turns aside your next physical blow and strikes back for ${s.power}. Qi attacks get through. Lasts until its next turn.`
          : `${statusArt[s.kind].detail} ${plural(s.turns, 'turn')} left.`,
    }));

/** Shield, Qi (for enemies that spend it), statuses and buff stacks. */
export function enemyMarks(
  e: Fighter,
  borrowedForceTarget?: string,
): FieldMark[] {
  const type = e.type ? (enemyTypes[e.type] as EnemyType) : undefined,
    spendsQi =
      !type || Object.values(type.moves).some((m) => (m.cost ?? 0) > 0);
  return [
    ...(e.id === borrowedForceTarget
      ? [
          {
            icon: 'parry' as const,
            value: '',
            name: 'Borrowed Force',
            effect: 'Receives the next attack aimed at you.',
          },
        ]
      : []),
    ...(e.shield > 0
      ? [
          {
            icon: 'shield' as const,
            value: String(e.shield),
            name: 'Shield',
            effect: `Takes the next ${e.shield} damage before its Life does.`,
          },
        ]
      : []),
    ...(spendsQi
      ? [
          {
            icon: 'qi' as const,
            value: String(e.mana),
            name: 'Qi',
            effect: 'What it has left to spend on its techniques.',
          },
        ]
      : []),
    ...(e.focused
      ? [
          {
            icon: 'focus' as const,
            value: '1',
            name: 'Focused',
            effect: 'Its next attack is a sure critical hit.',
          },
        ]
      : []),
    ...statusMarks(e),
    ...Object.entries(e.stacks ?? {})
      .filter(([, n]) => n > 0)
      .map(([id, n]): FieldMark => {
        // Stacks are kept under the move's name, with what each gives and
        // how long it has left (an ally's blessing included).
        const buff = e.buffs?.[id],
          lasts =
            buff?.left === undefined
              ? 'for the rest of the fight'
              : `for ${plural(buff.left, 'more turn')}`;
        return {
          icon:
            buff?.stat === 'damage'
              ? 'damage-up'
              : buff?.stat === 'defense'
                ? 'defense-up'
                : 'rank',
          value: String(n),
          name: id,
          effect: buff
            ? `${plural(n, 'stack')}: +${buff.stat === 'damage' ? `${Math.round(buff.amount * n * 100)}% damage` : `${buff.amount * n} Physical Defense`} ${lasts}.`
            : `${plural(n, 'stack')}, ${lasts}.`,
        };
      }),
  ];
}

/** The player's shield, draught effects and statuses; Life and Qi have bars. */
export function playerMarks(b: Battle): FieldMark[] {
  return [
    ...(b.playerShield > 0
      ? [
          {
            icon: 'shield' as const,
            value: String(b.playerShield),
            name: 'Shield',
            effect: `Takes the next ${b.playerShield} damage before your Life does.`,
          },
        ]
      : []),
    ...(b.ward > 0
      ? [
          {
            icon: 'guard' as const,
            value: String(b.ward),
            name: 'Fortified',
            effect: `The next ${plural(b.ward, 'enemy attack')} deal${b.ward === 1 ? 's' : ''} ${WARD_REDUCTION * 100}% less damage.`,
          },
        ]
      : []),
    ...(b.vicious
      ? [
          {
            icon: 'damage-up' as const,
            value: `×${VICIOUS_MULTIPLIER}`,
            name: 'Vicious',
            effect: `Your next attack deals ${VICIOUS_MULTIPLIER}× damage.`,
          },
        ]
      : []),
    ...(b.cleansed > 0
      ? [
          {
            icon: 'cleanse' as const,
            value: String(b.cleansed),
            name: 'Cleansed',
            effect: `Burn, Silence, Weaken and Vulnerable have no effect for ${plural(b.cleansed, 'more turn')}.`,
          },
        ]
      : []),
    ...(b.extraTurns > 0
      ? [
          {
            icon: 'fast' as const,
            value: `+${b.extraTurns}`,
            name: 'Accelerated',
            effect: `You act ${plural(b.extraTurns, 'more time')} before the enemies.`,
          },
        ]
      : []),
    // A technique buff lasts the fight, so it carries no count.
    ...(Object.keys(b.buffs) as SkillId[]).map((id) => ({
      icon: skillIcons[id],
      value: '',
      name: skills[id].name,
      effect: skills[id].description,
    })),
    ...statusMarks(b),
  ];
}

/** Where each mark sits in a row centred on `x`, in battlefield units. */
export function markSpots(marks: readonly FieldMark[], x: number) {
  const width = (m: FieldMark) => 30 + m.value.length * 13,
    gap = 12,
    total =
      marks.reduce((sum, m) => sum + width(m), 0) + gap * (marks.length - 1);
  let left = x - total / 2;
  return marks.map((m) => {
    const spot = { mark: m, left, width: width(m) };
    left += width(m) + gap;
    return spot;
  });
}
