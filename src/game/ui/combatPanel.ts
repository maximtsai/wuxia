import { icon, skillIcons, intentIcons } from '../icons';
import { sprite } from './atlas';
import { currencyText, goldAmount } from './currency';

import { potions } from '../../content/catalog';
import {
  activeSkills,
  encounters,
  type SkillId,
  type CombatAction,
} from '../../content/phase2';
import { actionInfo, slottedBottle, unavailable } from '../../core/session';
import { skillRank } from '../../core/progression';
import { button, optionsMenu } from './controls';
import type { Session } from '../../core/session';
import {
  statusBadges,
  shieldBadge,
  guardBadge,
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
}
/** The panel under the battlefield: turn, resources, targets, actions, log. */
export function combatPanel(view: CombatView): string {
  const s = view.session,
    p = s.player,
    b = s.battle!;
  const done = ['victory', 'defeat', 'finished'].includes(b.turn),
    training = encounters[b.encounterId].training;
  // Only actions the player actually has: learned skills and filled slots.
  // Owned actions: Attack, both potion slots, and learned active skills.
  // Checked directly, since "Wait for your turn" would mask "Not learned".
  const owned = (id: CombatAction) =>
    id === 'attack' ||
    id === 'potion0' ||
    id === 'potion1' ||
    (activeSkills.includes(id as SkillId) && skillRank(p, id as SkillId) > 0);
  const learnedOrder = activeSkills.filter((id) => skillRank(p, id) > 0);
  const living = b.enemies.filter((e) => e.life > 0),
    // Targeting only matters when there is a choice to make.
    choosing = living.length > 1,
    targetName =
      b.enemies.find((e) => e.id === b.selectedTarget)?.name ?? 'target';
  // Keys 1–9 use learned skills in this order; the badge shows which key.
  const hotkey = (id: CombatAction) => {
    const n = learnedOrder.indexOf(id as SkillId) + 1;
    return n > 0 && n < 10
      ? `<kbd class="hotkey kbd-only" aria-hidden="true">${n}</kbd>`
      : '';
  };
  const actionButton = (id: CombatAction) => {
    const a = actionInfo(s, id),
      why =
        unavailable(s, id, b.selectedTarget) ??
        (view.settling ? 'Wait for the exchange to finish' : null);
    const bottle =
      id === 'potion0' || id === 'potion1'
        ? slottedBottle(p, id === 'potion0' ? 0 : 1)
        : undefined;
    const cost = [
      bottle ? `${bottle.charges}/${potions[bottle.type].charges} left` : '',
      a.cost ? `${icon('qi', 'Qi cost ')}${a.cost}` : '',
      a.uses ? `${a.uses.left}/${a.uses.max} uses` : '',
    ]
      .filter(Boolean)
      .join(' · ');
    const aim =
      why ??
      (!choosing || a.target === 'self'
        ? ''
        : a.target === 'all'
          ? 'All enemies'
          : '→ ' + targetName);
    const art = bottle
      ? sprite(
          `potion-${bottle.type === 'mana' ? 'qi' : bottle.type === 'hybrid' ? 'hybrid' : bottle.type === 'fortify' ? 'fortify' : 'life'}`,
          'action-icon',
        )
      : sprite(
          `icon-${id === 'attack' ? 'fist' : (skillIcons[id as SkillId] ?? 'refill')}`,
          'action-icon',
        );
    return `<button class="skill-button" data-command="use" data-value="${id}" data-token="${b.token}" ${why ? 'disabled' : ''} aria-label="${a.name}" aria-description="${a.detail}" data-detail="${a.detail}">${hotkey(id)}${art}<strong>${a.name}</strong>${cost ? `<small>${cost}</small>` : ''}${aim ? `<small class="${why ? 'action-reason' : 'action-target'}">${aim}</small>` : ''}</button>`;
  };
  const learned = activeSkills.filter(owned);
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
  // Who acts next matters once there are three or more fighters.
  const cycle = b.openingOrder.filter((id) =>
      id === 'player'
        ? true
        : id === 'shadow'
          ? (b.shadow?.life ?? 0) > 0
          : (b.enemies.find((e) => e.id === id)?.life ?? 0) > 0,
    ),
    upcoming = [...b.queue, ...cycle].slice(0, cycle.length),
    actorName = (id: string) =>
      id === 'player'
        ? 'You'
        : id === 'shadow'
          ? 'Shadow'
          : (b.enemies.find((e) => e.id === id)?.name ?? id),
    turnOrder =
      cycle.length >= 3 && !done
        ? `<p class="turn-order" aria-label="Turn order">${upcoming
            .map((id, i) =>
              i === 0 ? `<strong>${actorName(id)}</strong>` : actorName(id),
            )
            .join(' → ')}</p>`
        : '';
  // Only what this turn needs: resources, shields and effects in play.
  const strip = [
    `${icon('life', 'Life ')}${shownLife('player', p.life, p.maxLife)}/${p.maxLife}`,
    `${icon('qi', 'Qi ')}${p.mana}/${p.maxMana}`,
    training
      ? `${icon('energy', 'Energy ')}${Math.floor(p.energy)}/${p.maxEnergy}`
      : '',
    b.shadow?.life
      ? `Shadow ${shownLife('shadow', b.shadow.life, b.shadow.maxLife)}/${b.shadow.maxLife}`
      : '',
  ]
    .filter(Boolean)
    .map((v) => `<span>${v}</span>`)
    .join('');
  const effectGroups = [
    [
      'You',
      shieldBadge(b.playerShield) +
        guardBadge(b.guard) +
        statusBadges(b.statuses),
    ],
    ...living.map((e) => [
      e.name,
      shieldBadge(e.shield) + statusBadges(e.statuses) + buffBadges(e),
    ]),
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
  const intentions = !done
    ? `<div class="intent-strip" role="group" aria-label="Enemy intentions">${living
        .map((enemy) => {
          const intent = b.intents[enemy.id];
          const target =
            intent.target === 'player'
              ? 'you'
              : intent.target === 'shadow'
                ? 'Shadow'
                : (b.enemies.find((e) => e.id === intent.target)?.name ??
                  'self');
          return `<div><strong>${enemy.name}</strong><span>${icon(intentIcons[intent.kind])}${intent.name}${intent.hits && intent.hits > 1 ? ` ×${intent.hits}` : ''}</span><small>${intent.target === enemy.id ? 'Self' : `→ ${target}`}</small></div>`;
        })
        .join('')}</div>`
    : '';
  const targets = choosing
    ? `<div class="target-row" role="group" aria-label="Target">${b.enemies
        .map((e) => {
          const selected = b.selectedTarget === e.id;
          return `<button class="target-button ${selected ? 'selected' : ''}" data-command="target" data-value="${e.id}" aria-pressed="${selected}" aria-label="${e.name}" ${!e.life || b.turn !== 'player' ? 'disabled' : ''}>${e.life ? e.name : `${e.name} · defeated`}</button>`;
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
  const pendingXP =
    !done && training && e.xp > 0
      ? `<p class="training-exp">${e.xp} EXP earned. Collect it when you leave.</p>`
      : '';
  const settled =
    b.turn === 'defeat' && !training
      ? 'Retry restores your preparation; no extra Energy.'
      : '';
  const summary = [gains && `<strong>${gains}</strong>`, settled]
    .filter(Boolean)
    .join('<br>');
  return `<div class="combat-head"><h2>${title}</h2>${
    done
      ? ''
      : optionsMenu(view.optionsOpen, [
          [view.paused ? 'Resume' : 'Pause', 'pause', 'Esc'],
          [view.audioEnabled ? 'Sound: on' : 'Sound: off', 'audio-toggle', ''],
          [
            `Fast combat: ${view.combatSpeed === 2 ? 'on' : 'off'}`,
            'fast-combat',
            '',
          ],
          [
            training ? 'End training' : 'Retreat',
            'return',
            '',
            ['enemy', 'shadow'].includes(b.turn) || view.settling,
          ],
        ])
  }</div><div class="stats combat-stats">${strip}</div>${intentions}${effects}${pendingXP}${turnOrder}${
    view.paused
      ? button('Resume', 'pause')
      : done
        ? `${summary ? `<p class="fight-summary">${summary}</p>` : ''}<div class="controls">${b.turn === 'defeat' && !training ? button('Retry prepared', 'retry', '', view.settling) : ''}${button(training ? 'Return' : 'Return to room', 'return', '', view.settling)}</div>`
        : `${targets}<p class="last-log" data-log="${s.log.at(-1) ?? ''}"><span>${currencyText(s.log.at(-1) ?? '')}</span></p><div class="basic-actions">${(['attack', 'potion0', 'potion1'] as CombatAction[]).filter(owned).map(actionButton).join('')}</div>${learned.length ? `<div class="skill-grid" aria-label="Learned skills">${learned.map(actionButton).join('')}</div>` : ''}`
  }<details><summary>Combat log</summary><ol class="combat-log" aria-label="Combat log">${s.log.map((l) => `<li>${currencyText(l)}</li>`).join('')}</ol></details><p id="notice" role="status">${currencyText(view.notice)}</p>`;
}
