import { icon, skillIcons, potionFrames } from '../icons';
import {
  actionDetail,
  detailAttributes,
  escapeText,
  intentDetail,
} from './combatDetails';
import { sprite } from './atlas';
import {
  enemyX,
  INTENT_Y,
  MARKS_Y,
  READOUT_TOP,
  readoutScale,
} from '../battleLayout';
import {
  enemyMarks,
  INTENT_BADGE_SIZE,
  intentBadge,
  markSpots,
  playerMarks,
  type FieldMark,
} from './fieldMarks';
import { currencyText, goldAmount } from './currency';

import { potions } from '../../content/catalog';
import {
  activeSkills,
  encounters,
  type SkillId,
  type CombatAction,
} from '../../content/phase2';
import {
  actionInfo,
  nextSeal,
  quickDraughtReady,
  slottedBottle,
  unavailable,
} from '../../core/session';
import { hasSkill } from '../../core/progression';
import { button, optionsMenu } from './controls';
import type { Session } from '../../core/session';
import type { LiveIntent } from '../characters/stage/combatMapper';
import { turnStrip } from './turnStrip';
import { t } from '../../text';
import {
  statusBadges,
  shieldBadge,
  guardBadge,
  viciousBadge,
  cleanseBadge,
  accelerateBadge,
  techniqueBadges,
  buffBadges,
} from './combatEffects';

export interface CombatView {
  session: Session;
  paused: boolean;
  /** True while blows are still landing on screen; actions wait for them. */
  settling: boolean;
  optionsOpen: boolean;
  combatSpeed: number;
  audioEnabled: boolean;
  notice: string;
  /** Life a blow has already taken but not yet shown, per fighter. */
  pendingLife(id: string): number;
  liveIntent?(id: string): LiveIntent | undefined;
  activeAction?: { actorId: string; sequence: number } | null;
  touchHint?: boolean;
}
/** Reasons a button is disabled only while waiting; never written on it. */
const WAITING_TURN = 'Wait for your turn',
  WAITING_EXCHANGE = 'Wait for the exchange to finish';
/** The panel under the battlefield: turn, resources, targets, actions, log. */
export function combatPanel(view: CombatView): string {
  const s = view.session,
    p = s.player,
    b = s.battle!;
  const done = ['victory', 'defeat', 'finished'].includes(b.turn),
    training = encounters[b.encounterId].training;
  const next = nextSeal(s);
  const learned = activeSkills.filter((id) => hasSkill(p, id));
  const quick = quickDraughtReady(s);
  // Keys 1–9 use learned skills in this order; the badge shows which key.
  const hotkey = (id: CombatAction) => {
    const n = learned.indexOf(id as SkillId) + 1;
    return n > 0 && n < 10
      ? `<kbd class="hotkey kbd-only" aria-hidden="true">${n}</kbd>`
      : '';
  };
  const actionButton = (id: CombatAction) => {
    const a = actionInfo(s, id),
      why =
        unavailable(s, id, b.selectedTarget) ??
        (view.settling ? WAITING_EXCHANGE : null),
      // Waiting is plain from the turn title and greyed buttons; only real
      // reasons (Qi, uses, targets) are spelled out.
      shownWhy = why === WAITING_TURN || why === WAITING_EXCHANGE ? null : why;
    const potionSlot = id === 'potion0' || id === 'potion1';
    const bottle = potionSlot
      ? slottedBottle(p, id === 'potion0' ? 0 : 1)
      : undefined;
    // A button is its icon, its Qi cost and pips for charges or uses left.
    // Its name, what it does and, when it cannot be used, why, show in the
    // detail line on hover, focus or long-press.
    const pips = (left: number, max: number) =>
      `<span class="pips${bottle ? ` potion-pips potion-${bottle.type}` : ''}" aria-hidden="true">${'<i class="on"></i>'.repeat(left)}${'<i></i>'.repeat(Math.max(0, max - left))}</span>`;
    const cost = a.cost;
    // The resource cost sits on the button's top-right corner.
    const costTag =
      quick && potionSlot
        ? '<span class="action-cost" aria-hidden="true">Quick</span>'
        : a.lifeCost
          ? `<span class="action-cost life-cost${p.life <= a.lifeCost ? ' short' : ''}">${icon('life', 'Life cost ')}${a.lifeCost}</span>`
          : cost
            ? `<span class="action-cost${why === 'Not enough Qi' ? ' short' : ''}">${icon('qi', 'Qi cost ')}${cost}</span>`
            : '';
    const meta = [
      bottle ? pips(bottle.charges, potions[bottle.type].charges) : '',
      a.uses ? pips(a.uses.left, a.uses.max) : '',
    ].join('');
    const counted = [
      bottle
        ? `${bottle.charges} of ${potions[bottle.type].charges} charges left.`
        : '',
      a.uses ? `${a.uses.left} of ${a.uses.max} uses left.` : '',
    ]
      .filter(Boolean)
      .join(' ');
    const detail = actionDetail(s, id, shownWhy, a);
    // Turns left on a cooldown sit over the dimmed icon.
    const cooldownTag = a.cooldown
      ? `<span class="action-cooldown" aria-hidden="true">${a.cooldown}</span>`
      : '';
    const art = bottle
      ? sprite(potionFrames[bottle.type], 'action-icon')
      : sprite(
          `icon-${id === 'attack' ? 'fist' : (skillIcons[id as SkillId] ?? 'refill')}`,
          'action-icon',
        );
    return `<button class="skill-button" data-command="use" data-value="${id}" data-token="${b.token}" aria-disabled="${!!why}" aria-label="${escapeText(a.name)}" aria-description="${escapeText(`${a.detail}${counted ? ` ${counted}` : ''}${shownWhy ? ` ${shownWhy}.` : ''}`)}" ${detailAttributes(detail)}>${hotkey(id)}${costTag}${art}${cooldownTag}${meta ? `<span class="action-meta">${meta}</span>` : ''}</button>`;
  };
  // Life a blow has already taken shows only once that blow lands.
  const shownLife = (id: string, life: number, max: number) =>
    Math.min(max, life + view.pendingLife(id));
  const title = view.paused
    ? 'Paused'
    : done
      ? b.turn === 'victory'
        ? 'Victory'
        : b.turn === 'defeat'
          ? 'Defeat'
          : 'Training ended'
      : b.turn === 'player'
        ? 'Your turn'
        : b.turn === 'shadow'
          ? 'Shadow’s turn'
          : 'Enemy turn';
  // Only what this turn needs: the player's resources. Each is marked so
  // the desktop layout can leave those the field already draws to the field.
  const strip = [
    `<span class="strip-life">${icon('life', 'Life ')}${shownLife('player', p.life, p.maxLife)}/${p.maxLife}</span>`,
    `<span class="strip-qi">${icon('qi', 'Qi ')}${p.mana}/${p.maxMana}</span>`,
    training
      ? `<span class="strip-energy">${icon('energy', 'Energy ')}${Math.floor(p.energy)}/${p.maxEnergy}</span>`
      : '',
    b.shadow?.life
      ? `<span class="strip-shadow">${icon('clone', 'Shadow ')}${shownLife('shadow', b.shadow.life, b.shadow.maxLife)}/${b.shadow.maxLife}</span>`
      : '',
  ].join('');
  const effectGroups = [
    [
      'You',
      shieldBadge(b.playerShield) +
        guardBadge(b.ward) +
        viciousBadge(b.vicious) +
        cleanseBadge(b.cleansed) +
        accelerateBadge(b.extraTurns) +
        techniqueBadges(b.buffs) +
        statusBadges(b.statuses),
    ],
  ]
    .filter(([, badges]) => badges)
    .map(
      ([name, badges]) =>
        `<div class="effect-group" role="group" aria-label="${name} effects"><strong class="effect-owner">${name}</strong><div class="effect-badges">${badges}</div></div>`,
    )
    .join('');
  const effects =
    !done && effectGroups
      ? `<div class="combat-effects" role="group" aria-label="Active effects">${effectGroups}</div>`
      : '';
  const targets = !done
    ? `<div class="target-row" role="group" aria-label="Enemies">${b.enemies
        .map((e, i) => {
          const selected = b.selectedTarget === e.id,
            position = `--enemy-x:${enemyX(i, b.enemies.length) / 16}%`,
            life = shownLife(e.id, e.life, e.maxLife),
            detail = e.life
              ? intentDetail(
                  s,
                  e,
                  view.liveIntent?.(e.id)?.intent ?? b.intents[e.id],
                )
              : { name: e.name, effect: 'Defeated.' },
            marks =
              shieldBadge(e.shield) + statusBadges(e.statuses) + buffBadges(e);
          return `<button class="target-button ${selected ? 'selected' : ''}${!e.life ? ' defeated' : ''}" style="${position}" data-command="target" data-value="${e.id}" aria-pressed="${selected}" aria-label="${escapeText(e.name)}" aria-description="${life} of ${e.maxLife} Life. ${escapeText(`${detail.name}. ${detail.effect}`)}" aria-disabled="${!e.life || b.turn !== 'player' || view.settling}" ${detailAttributes(detail)}><span class="target-life" aria-hidden="true"><span style="width:${Math.max(0, Math.min(100, (life / e.maxLife) * 100))}%"></span><strong>${life}/${e.maxLife}</strong></span>${e.life ? '' : '<span class="target-fallen">Defeated</span>'}${e.life && marks ? `<span class="target-effects">${marks.replaceAll(' tabindex="0"', '')}</span>` : ''}</button>`;
        })
        .join('')}</div>`
    : '';
  const e = b.earned,
    gains = [
      e.gold ? `${goldAmount(e.gold)} to collect` : '',
      e.xp ? `${e.xp} EXP to collect` : '',
      e.cleared ? 'Return to clear this stage' : '',
    ]
      .filter(Boolean)
      .join(' · ');
  // The canvas draws each fighter's marks (shield, statuses, buffs); these
  // invisible spots over them open the detail box when one is pointed at.
  // The canvas draws the marks larger on small screens (readoutScale), so
  // the spots grow the same way about the same point.
  const k = readoutScale(),
    top = READOUT_TOP + (MARKS_Y - 18 - READOUT_TOP) * k;
  const spots = (marks: FieldMark[], x: number) =>
    markSpots(marks, x)
      .map(
        ({ mark, left, width }) =>
          `<span class="mark-spot" role="img" tabindex="0" aria-label="${escapeText(`${mark.name}: ${mark.effect}`)}" style="left:${(x + (left - x) * k) / 16}%;width:${(width * k) / 16}%;top:${top / 9}%;height:${(36 * k) / 9}%" ${detailAttributes({ name: mark.name, effect: mark.effect })}></span>`,
      )
      .join('');
  const markLayer = !done
    ? `<div class="mark-spots">${spots(playerMarks(b), 325)}${b.enemies
        .map((e, i) =>
          e.life > 0
            ? spots(
                enemyMarks(e, b.borrowedForceTarget),
                enemyX(i, b.enemies.length),
              )
            : '',
        )
        .join('')}</div>`
    : '';
  // The same for each enemy's next-move plaque: pointed at or held, it says
  // what the move does, as pointing at the enemy itself already does.
  const intentLayer =
    !done || view.settling
      ? `<div class="intent-spots">${b.enemies
          .map((e, i) => {
            const live = view.liveIntent?.(e.id);
            const intent = live?.intent ?? (done ? undefined : b.intents[e.id]);
            if (e.life <= 0 || !intent) return '';
            const size = INTENT_BADGE_SIZE[intentBadge(intent, e).weight],
              x = enemyX(i, b.enemies.length),
              detail = intentDetail(s, e, intent);
            const remaining =
              live && (intent.hits ?? 1) > 1
                ? ` ${live.remaining} ${live.remaining === 1 ? 'hit' : 'hits'} remaining.`
                : '';
            return `<span class="mark-spot" data-actor="${e.id}" ${live ? `data-hits-remaining="${live.remaining}"` : ''} role="img" tabindex="0" aria-label="${escapeText(`${e.name}: ${detail.name}. ${detail.effect}${remaining}`)}" style="left:${(x - size / 2) / 16}%;width:${size / 16}%;top:${(INTENT_Y - size / 2) / 9}%;height:${size / 9}%" ${detailAttributes(detail)}></span>`;
          })
          .join('')}</div>`
      : '';
  const pendingXP =
    !done && training && e.xp > 0
      ? `<p class="training-exp">${e.xp} EXP earned. Collect it when you leave.</p>`
      : '';
  const settled =
    b.turn === 'defeat' && !training
      ? 'You’ll return with 1 Life and 1 Qi. Visit the Keeper at the Entry to recover.'
      : '';
  const summary = [gains && `<strong>${gains}</strong>`, settled]
    .filter(Boolean)
    .join('<br>');
  const retry = b.turn === 'defeat' && b.preparation;
  // While the fight is on, whose turn it is shows on the field (a ring
  // under the player when they can act), in the turn strip and in the greyed
  // buttons; the words stay for screen readers and for Paused, Victory and
  // Defeat.
  const fighting = !view.paused && !done;
  const turn = view.settling && b.turn === 'player' ? 'Resolving' : title;
  return `<div class="combat-head"><h2${fighting ? ' class="visually-hidden"' : ''}>${title}</h2>${
    done
      ? ''
      : optionsMenu(
          view.optionsOpen,
          [
            view.paused
              ? [t('menu.resume'), 'resume', 'Esc']
              : [t('menu.pause'), 'pause', 'Esc'],
            [t('menu.settings'), 'settings', ''],
            [
              training ? 'End training' : 'Retreat',
              'return',
              '',
              ['enemy', 'shadow'].includes(b.turn) || view.settling,
            ],
          ],
          false,
        )
  }</div>${fighting ? turnStrip(s, view.activeAction) : ''}${fighting ? `<div class="combat-turn visually-hidden" role="status" aria-live="polite">${turn}</div>` : ''}<div class="stats combat-stats">${strip}</div>${effects}${markLayer}${intentLayer}${pendingXP}${
    view.paused
      ? button(t('menu.resume'), 'resume')
      : done
        ? `${summary ? `<p class="fight-summary">${summary}</p>` : ''}<div class="controls">${next ? button(next.startsWith('human-') ? 'Next Seal' : 'Next Stage', 'next-seal', String(b.token), view.settling) : ''}${retry ? button('Retry prepared', 'retry', String(b.token), view.settling) : ''}${button(retry ? 'Return to temple' : training ? 'Return' : 'Return to room', 'return', '', view.settling)}</div>`
        : `${targets}<div class="last-log" id="combat-inspection" role="tooltip" data-log="${escapeText(s.log.at(-1) ?? '')}"></div><div class="combat-dock" role="group" aria-label="Combat actions"><div class="offensive-actions" role="group" aria-label="Attacks and techniques"><div class="basic-actions">${actionButton('attack')}</div>${learned.length ? `<div class="skill-grid" style="--skill-columns:${Math.min(8, learned.length)}" aria-label="Learned skills">${learned.map(actionButton).join('')}</div>` : ''}</div><div class="potion-actions" role="group" aria-label="Potions">${actionButton('potion0')}${actionButton('potion1')}</div></div>${view.touchHint ? '<p class="combat-touch-hint">Hold an action or enemy for details.<button data-command="dismiss-combat-help" aria-label="Dismiss combat tip">×</button></p>' : ''}`
  }<details><summary aria-label="Combat log" title="Combat log">${icon('journal')}</summary><ol class="combat-log" aria-label="Combat log">${s.log.map((l) => `<li>${currencyText(l)}</li>`).join('')}</ol></details><p id="notice" role="status">${currencyText(view.notice)}</p>`;
}
