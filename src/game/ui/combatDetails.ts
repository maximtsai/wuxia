import { enemyTypes, type EnemyType } from '../../content/enemies';
import { skills, type CombatAction } from '../../content/phase2';
import {
  actionInfo,
  slottedBottle,
  type ActionInfo,
  type Session,
} from '../../core/session';
import type { Fighter, Intent } from '../../core/types';
import { potions } from '../../content/catalog';
import {
  BURN_SHARE,
  STATUS_TURNS,
  VULNERABLE_FACTOR,
  WEAKEN_FACTOR,
} from '../../core/combat/actions';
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
  info?: ActionInfo,
): CombatDetail {
  const a = info ?? actionInfo(s, id),
    bottle =
      id === 'potion0' || id === 'potion1'
        ? slottedBottle(s.player, id === 'potion0' ? 0 : 1)
        : undefined,
    allQi =
      id !== 'attack' &&
      id !== 'potion0' &&
      id !== 'potion1' &&
      skills[id].effect === 'manaBomb',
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
      allQi
        ? `All remaining Qi (${s.player.mana})`
        : a.cost
          ? `${a.cost} Qi`
          : a.lifeCost
            ? `${a.lifeCost} Life`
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
    guard:
      intent.target === enemy.id ? 'Raises its shield.' : 'Shields an ally.',
    // A buff with known numbers says what it strengthens below.
    buff: buff ? '' : 'Strengthens itself.',
    drain: 'Takes the enemy’s Qi and adds it to its own.',
    rest: 'Takes no action this turn.',
    aim: 'Takes aim. Does nothing else this turn.',
    focus: 'Its next attack is a sure critical hit.',
    stance: 'Takes a stance. Does nothing else this turn.',
  }[intent.kind];
  // How long a status it applies lasts, as its move sets it.
  const forTurns = (n = STATUS_TURNS) => `for ${n} turn${n === 1 ? '' : 's'}`,
    lasts = forTurns(intent.statusTurns);
  const status =
    intent.status &&
    {
      burn: `Applies Burn ${lasts}: ${BURN_SHARE * 100}% of max Life each turn.`,
      silence: `Applies Silence ${lasts}: you can't use techniques that cost Qi.`,
      weaken: `Applies Weaken ${lasts}: ${Math.round((1 - WEAKEN_FACTOR) * 100)}% less damage dealt.`,
      vulnerable: `Applies Vulnerable ${lasts}: ${Math.round((VULNERABLE_FACTOR - 1) * 100)}% more damage taken.`,
      veiled: `Veils it ${lasts}: attacks against it miss.`,
      parry: '',
    }[intent.status];
  const extra = [
    kind,
    intent.redirected
      ? `Borrowed Force turned this attack on ${ally?.name ?? 'the marked enemy'}.`
      : '',
    status,
    intent.shieldBreak ? 'Deals extra damage to shields.' : '',
    intent.selfStatus === 'vulnerable'
      ? `Leaves itself Vulnerable ${forTurns(intent.selfStatusTurns)}: ${Math.round((VULNERABLE_FACTOR - 1) * 100)}% more damage taken.`
      : '',
    intent.selfStatus === 'veiled'
      ? (intent.selfStatusTurns ?? STATUS_TURNS) === 2
        ? 'Then fades out of reach: your attacks miss it until its next turn.'
        : `Then fades out of reach ${forTurns(intent.selfStatusTurns)}: your attacks miss it.`
      : '',
    intent.selfStatus === 'parry'
      ? `Parries until its next turn: your next physical blow is turned aside and answered with a riposte for ${intent.riposte ?? 0}. Qi attacks get through.`
      : '',
    intent.throughShield ? 'Bypasses the target’s shield.' : '',
    move?.spendsAnger ? 'Spends all its Anger.' : '',
    intent.finisher
      ? `Deals ${Math.round((intent.finisher - 1) * 100)}% more to a target below half Life.`
      : '',
    move?.selfShield ? 'Rebuilds its shield after acting.' : '',
    buff
      ? `+${buff.stat === 'damage' ? `${Math.round(buff.amount * 100)}% damage` : `${buff.amount} Physical Defense`} to ${buff.allies ? 'self and allies' : 'self'} ${buff.turns ? `${forTurns(buff.turns)} of its own, renewed by each use` : 'for the rest of the fight'}. ${stacking(buff.cap)}`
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
