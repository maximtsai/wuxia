import { enemyTypes, type EnemyType } from '../../content/enemies';
import type { CombatAction } from '../../content/phase2';
import { actionInfo, slottedBottle, type Session } from '../../core/session';
import type { Fighter, Intent } from '../../core/types';
import { potions } from '../../content/catalog';
import { BURN_SHARE, WEAKEN_FACTOR } from '../../core/combat/actions';
import { currencyText } from './currency';

export interface CombatDetail {
  name: string;
  effect: string;
  meta?: string[];
  reason?: string | null;
}

export const escapeText = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ]!,
  );

export function actionDetail(
  s: Session,
  id: CombatAction,
  reason?: string | null,
): CombatDetail {
  const a = actionInfo(s, id),
    bottle =
      id === 'potion0' || id === 'potion1'
        ? slottedBottle(s.player, id === 'potion0' ? 0 : 1)
        : undefined,
    target =
      a.target === 'self'
        ? 'Self'
        : a.target === 'all'
          ? 'All enemies'
          : (s.battle?.enemies.find((e) => e.id === s.battle?.selectedTarget)
              ?.name ?? 'One enemy');
  return {
    name: bottle ? potions[bottle.type].name : a.name.replace(/^Slot \d: /, ''),
    effect: a.detail.replace(/ · /g, '. '),
    meta: [
      id === 'manaBomb'
        ? `All remaining Qi (${s.player.mana})`
        : a.cost
          ? `${a.cost} Qi`
          : 'No Qi cost',
      `Target: ${target}`,
      ...(a.uses ? [`${a.uses.left}/${a.uses.max} uses left`] : []),
    ],
    reason,
  };
}

/** How often a buff can stack, from its cap (none means no limit). */
export const stacking = (cap?: number) =>
  cap === undefined
    ? 'Stacks without limit.'
    : cap <= 1
      ? 'Does not stack.'
      : `Stacks up to ${cap} times.`;

/**
 * Describe the announced move; never reveal a damage forecast or future moves.
 * Worded from the caster's side: it acts on itself, its allies or an enemy.
 */
export function intentDetail(
  s: Session,
  enemy: Fighter,
  intent: Intent,
): CombatDetail {
  const move =
    enemy.type && intent.move
      ? (enemyTypes[enemy.type] as EnemyType).moves[intent.move]
      : undefined;
  const buff = move?.buff;
  const ally = s.battle?.enemies.find((e) => e.id === intent.target);
  const target =
    intent.target === enemy.id
      ? buff?.allies
        ? 'Self and allies'
        : 'Self'
      : intent.target === 'shadow'
        ? 'Enemy shadow'
        : ally
          ? `Ally (${ally.name})`
          : 'Enemy';
  const kind = {
    physical: 'Physical attack.',
    magic: 'Qi attack.',
    heal: 'Restores Life.',
    guard: 'Raises its shield.',
    // A buff with known numbers says what it strengthens below.
    buff: buff ? '' : 'Strengthens itself.',
    drain: 'Takes the enemy’s Qi and adds it to its own.',
    rest: 'Takes no action this turn.',
  }[intent.kind];
  const status =
    intent.status &&
    {
      burn: `Applies Burn for 2 turns: ${BURN_SHARE * 100}% of max Life each turn.`,
      silence:
        "Applies Silence for 2 turns: you can't use techniques that cost Qi.",
      weaken: `Applies Weaken for 2 turns: ${Math.round((1 - WEAKEN_FACTOR) * 100)}% less damage dealt.`,
    }[intent.status];
  const extra = [
    kind,
    status,
    intent.shieldBreak ? 'Deals extra damage to shields.' : '',
    move?.selfShield ? 'Rebuilds its shield after acting.' : '',
    buff
      ? `+${buff.stat === 'damage' ? `${Math.round(buff.amount * 100)}% damage` : `${buff.amount} Physical Defense`} to ${buff.allies ? 'self and allies' : 'self'} for the rest of the fight. ${stacking(buff.cap)}`
      : '',
    move?.once ? 'Used once per fight.' : '',
  ]
    .filter(Boolean)
    .join(' ');
  return {
    name: intent.name,
    effect: extra,
    meta: [
      `Target: ${target}`,
      ...((intent.hits ?? 1) > 1 ? [`${intent.hits} hits`] : []),
      ...(enemy.shield > 0 ? [`${enemy.shield} shield remaining`] : []),
      ...enemy.statuses
        .filter((v) => v.turns > 0)
        .map(
          (v) =>
            `${v.kind[0].toUpperCase()}${v.kind.slice(1)}: ${v.turns} turns left`,
        ),
      ...Object.entries(enemy.stacks ?? {})
        .filter(([, n]) => n > 0)
        .map(([name, n]) => `${name}: ${n} stack${n === 1 ? '' : 's'}`),
    ],
  };
}

export function detailAttributes(detail: CombatDetail) {
  return `data-detail="${escapeText(JSON.stringify(detail))}"`;
}

export function detailMarkup(detail: CombatDetail) {
  return `<span class="combat-detail"><strong class="detail-name">${escapeText(detail.name)}</strong><span class="detail-effect">${escapeText(detail.effect)}</span>${detail.meta?.length ? `<span class="detail-meta">${detail.meta.map((m) => `<span>${escapeText(m)}</span>`).join('')}</span>` : ''}${detail.reason ? `<span class="detail-reason">${currencyText(detail.reason)}</span>` : ''}</span>`;
}
