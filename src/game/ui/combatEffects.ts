import { enemyTypes } from '../../content/enemies';
import type { Fighter, Status } from '../../core/types';
import { icon, type IconKind } from '../icons';

export const statusArt = {
  burn: {
    name: 'Burn',
    detail: 'Takes damage each turn. Recover Life if it is running low.',
  },
  silence: {
    name: 'Silence',
    detail: 'Blocks Qi and support techniques. Basic attacks remain available.',
  },
  weaken: {
    name: 'Weaken',
    detail: 'Attacks deal less damage until this wears off.',
  },
} as const satisfies Record<Status['kind'], { name: string; detail: string }>;

/** Buffs can come from another enemy, so look up the move name across all types. */
const buffArt = new Map(
  Object.values(enemyTypes).flatMap((type) =>
    Object.values(type.moves).flatMap((move) =>
      move.buff
        ? [
            [
              move.name,
              {
                kind: move.buff.stat === 'damage' ? 'damage-up' : 'defense-up',
                detail:
                  move.buff.stat === 'damage'
                    ? 'Deals more damage for the rest of this fight.'
                    : 'Takes less physical damage for the rest of this fight.',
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
  const label = `${name}, ${description}`;
  return `<span class="combat-effect effect-${kind}" role="img" tabindex="0" aria-label="${label}" title="${label}">${icon(kind)}<span class="effect-name">${name}</span><strong class="effect-count">${count}</strong></span>`;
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
        `${s.turns} turn${s.turns === 1 ? '' : 's'} remaining. ${art.detail}`,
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

export function guardBadge(hits: number) {
  return hits > 0
    ? badge(
        'guard',
        'Guard',
        `${hits} hit${hits === 1 ? '' : 's'}`,
        `Halves damage from the next ${hits} hit${hits === 1 ? '' : 's'}.`,
      )
    : '';
}

export function buffBadges(fighter: Fighter) {
  return Object.entries(fighter.stacks ?? {})
    .filter(([, n]) => n > 0)
    .map(([name, n]) => {
      const art = buffArt.get(name);
      return badge(
        art?.kind ?? 'rank',
        name,
        `×${n}`,
        `${n} stack${n === 1 ? '' : 's'}. ${art?.detail ?? 'Lasts for the rest of this fight.'}`,
      );
    })
    .join('');
}
