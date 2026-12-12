import { enemyTypes, type EnemyType } from '../../content/enemies';
import { VICIOUS_MULTIPLIER, WARD_REDUCTION } from '../../content/catalog';
import { skills, type SkillId } from '../../content/phase2';
import type { Battle, Fighter, Status } from '../../core/types';
import {
  BURN_SHARE,
  VULNERABLE_FACTOR,
  WEAKEN_FACTOR,
} from '../../core/combat/actions';
import { icon, skillIcons, type IconKind } from '../icons';
import { detailAttributes } from './combatDetails';

export const statusArt = {
  burn: {
    name: 'Burn',
    detail: `Loses ${BURN_SHARE * 100}% of max Life each turn.`,
  },
  silence: {
    name: 'Silence',
    detail: "Can't use techniques that cost Qi.",
  },
  weaken: {
    name: 'Weaken',
    detail: `Deals ${Math.round((1 - WEAKEN_FACTOR) * 100)}% less damage.`,
  },
  veiled: {
    name: 'Veiled',
    detail: 'Out of reach: attacks against it miss.',
  },
  vulnerable: {
    name: 'Vulnerable',
    detail: `Takes ${Math.round((VULNERABLE_FACTOR - 1) * 100)}% more damage.`,
  },
  parry: {
    name: 'Parry',
    detail:
      'Turns aside the next physical blow and strikes back. Qi attacks get through.',
  },
} as const satisfies Record<Status['kind'], { name: string; detail: string }>;

/**
 * Buffs can come from another enemy, so look up the move name across all
 * types. Anger is kept under its own name.
 */
const buffArt = new Map(
  Object.values(enemyTypes).flatMap((type: EnemyType) =>
    [
      ...(type.anger
        ? [{ name: 'Anger', buff: { stat: 'damage' as const, ...type.anger } }]
        : []),
      ...Object.values(type.moves),
    ].flatMap((move) =>
      move.buff
        ? [
            [
              move.name,
              {
                kind: move.buff.stat === 'damage' ? 'damage-up' : 'defense-up',
                stat: move.buff.stat,
                amount: move.buff.amount,
              },
            ] as const,
          ]
        : [],
    ),
  ),
);

function badge(
  kind: IconKind,
  name: string,
  count: string,
  description: string,
) {
  // Pointed at or held, it explains itself in the same box as an action.
  const label = `${name}, ${description}`;
  return `<span class="combat-effect effect-${kind}" role="img" tabindex="0" aria-label="${label}" ${detailAttributes({ name, effect: description })}>${icon(kind)}<span class="effect-name">${name}</span><strong class="effect-count">${count}</strong></span>`;
}

export function statusBadges(statuses: readonly Status[]) {
  return statuses
    .filter((s) => s.turns > 0)
    .map((s) => {
      const art = statusArt[s.kind];
      return badge(
        s.kind,
        art.name,
        `${s.turns}t`,
        `${art.detail} ${s.turns} turn${s.turns === 1 ? '' : 's'} left.`,
      );
    })
    .join('');
}

export function shieldBadge(amount: number) {
  return amount > 0
    ? badge(
        'shield',
        'Shield',
        String(amount),
        `${amount} shield remaining. Absorbs damage before Life.`,
      )
    : '';
}

export function guardBadge(attacks: number) {
  return attacks > 0
    ? badge(
        'guard',
        'Ward',
        String(attacks),
        `Takes ${WARD_REDUCTION * 100}% less damage from the next ${attacks} enemy attack${attacks === 1 ? '' : 's'}.`,
      )
    : '';
}

export function viciousBadge(ready: boolean) {
  return ready
    ? badge(
        'damage-up',
        'Vicious',
        `×${VICIOUS_MULTIPLIER}`,
        `Your next attack deals ${VICIOUS_MULTIPLIER}× damage.`,
      )
    : '';
}

export function cleanseBadge(turns: number) {
  return turns > 0
    ? badge(
        'cleanse',
        'Cleansed',
        `${turns}t`,
        `Burn, Silence, Weaken and Vulnerable have no effect for ${turns} more turn${turns === 1 ? '' : 's'}.`,
      )
    : '';
}

export function accelerateBadge(turns: number) {
  return turns > 0
    ? badge(
        'fast',
        'Accelerated',
        `+${turns}`,
        `You act again before the enemies.`,
      )
    : '';
}

/** Technique buffs you called on this fight (Momentum, Stone Skin). */
export function techniqueBadges(buffs: Battle['buffs']) {
  return (Object.keys(buffs) as SkillId[])
    .map((id) =>
      badge(skillIcons[id], skills[id].name, '', skills[id].description),
    )
    .join('');
}

export function buffBadges(fighter: Fighter) {
  return (
    focusBadge(!!fighter.focused, 'Its') +
    Object.entries(fighter.stacks ?? {})
      .filter(([, n]) => n > 0)
      .map(([name, n]) => {
        const art = buffArt.get(name),
          left = fighter.buffs?.[name]?.left,
          lasts =
            left === undefined
              ? 'for the rest of the fight'
              : `for ${left} more turn${left === 1 ? '' : 's'}`;
        return badge(
          art?.kind ?? 'rank',
          name,
          `×${n}`,
          `${n} stack${n === 1 ? '' : 's'}: ` +
            (art
              ? `+${art.stat === 'damage' ? `${Math.round(art.amount * n * 100)}% damage` : `${art.amount * n} Physical Defense`} ${lasts}.`
              : `lasts ${lasts}.`),
        );
      })
      .join('')
  );
}
/** Focus ready: the next attack is a sure critical hit. */
export function focusBadge(ready: boolean, whose = 'Your') {
  return ready
    ? badge(
        'focus',
        'Focused',
        '1',
        `${whose} next attack is a sure critical hit.`,
      )
    : '';
}
