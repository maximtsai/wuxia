import { bottleDock } from '../bottleDock';
import { icon } from '../icons';
import { sprite } from './atlas';
import { encounterSummary } from './encounterSummary';
import { currencyText, goldAmount } from './currency';

import {
  rooms,
  type Interactable,
  FULL_RECOVERY_PRICE,
} from '../../content/world';
import { theme } from '../../content/catalog';
import { classes } from '../../content/phase2';
import { restReason, recoveryPrice } from '../../core/session';
import { freeSkillPoints, xpToNext } from '../../core/progression';
import { button, optionsMenu } from './controls';
import { menuMarkup, type MenuView } from './menus';

export interface OverworldView extends MenuView {
  paused: boolean;
  optionsOpen: boolean;
  combatSpeed: number;
  audioEnabled: boolean;
  /** Shown on a new game until the player first moves. */
  walkHint: boolean;
  notice: string;
  /** The room object the player stands beside, if any. */
  near: Interactable | null;
  /** The object whose card is open, if any. */
  open: Interactable | null;
}
/** Key caps for keyboards and mice; a tap icon on touch screens. */
function walkHintMarkup() {
  const caps = (top: string, row: string[]) =>
    `<span class="key-cluster"><kbd>${top}</kbd><span>${row.map((k) => `<kbd>${k}</kbd>`).join('')}</span></span>`;
  const mouse = icon('mouse');
  const tap = icon('tap');
  return `<div class="walk-hint glass" role="note"><span class="visually-hidden">Walk with W A S D, the arrow keys, or by clicking or tapping the floor.</span><span class="walk-hint-row kbd-only" aria-hidden="true">${caps('W', ['A', 'S', 'D'])}<span class="hint-or">or</span>${caps('↑', ['←', '↓', '→'])}<span class="hint-or">or</span>${mouse}</span><span class="walk-hint-row touch-only" aria-hidden="true">${tap}</span><span class="hint-label" aria-hidden="true">to walk</span></div>`;
}
/** The overworld HUD laid over the room: resources, prompts, menus. */
export function overworldHud(view: OverworldView): string {
  const p = view.session.player;
  const meter = (name: string, v: number, max: number, kind: string) => {
    const percent = max > 0 ? Math.max(0, Math.min(100, (v / max) * 100)) : 0;
    return `<div class="resource ${kind}"><span title="${name}">${icon(kind === 'mana' ? 'qi' : 'life')}</span><div class="resource-track" aria-hidden="true"><span class="resource-well"><span class="resource-fill" style="width:${percent}%"></span></span></div><strong aria-hidden="true">${Math.floor(v)} / ${max}</strong><meter class="visually-hidden" aria-label="${name}" min="0" max="${max}" value="${v}"></meter></div>`;
  };
  const w = view.session.world,
    room = rooms[w.room];
  const price = recoveryPrice(view.session);
  const actionLabels: Record<string, string> = {
    rest: price ? `Full recovery (${price} gold)` : 'Full recovery (free)',
    dialogue: 'Talk',
    shop: 'Browse potions',
    food: 'Browse food',
    refill: 'REFILL POTIONS',
    encounters: w.room === 'training' ? 'Train' : 'Enter trials',
    vendor: 'Browse equipment',
    library: 'Visit archives',
    progression: 'Rethink your training',
    save: 'Save progress',
    delivery: w.delivery ? 'Parcel already held' : 'Accept delivery · 35 gold',
    climb: w.cleared.human < 20 ? 'Sealed' : 'Climb',
  };
  const promptLabel = (action: string) =>
    currencyText((actionLabels[action] ?? action).toUpperCase());
  // Only the object the player stands beside shows any UI at all.
  const near = view.near;
  const at = (x: number, y: number) =>
    `left:${(x / 1600) * 100}%;top:${(y / 900) * 100}%`;
  const open = view.open;
  const card = open
    ? `<aside class="interact-card glass" style="${at(open.x, open.figures ? open.y - 175 : open.y - 50)}" aria-label="${open.name}"><button class="card-close" data-command="close-card" data-value="" aria-label="Close">×</button><strong>${open.name}</strong><p>${open.blurb}</p>${
        open.actions.length
          ? `<div class="interact-actions">${open.actions
              .map((c) =>
                button(
                  actionLabels[c],
                  c,
                  '',
                  (c === 'delivery' && w.delivery) ||
                    (c === 'rest' && !!restReason(view.session)),
                ),
              )
              .join(
                '',
              )}</div>${open.actions.includes('rest') ? `<small>Restores Life, Qi and Energy. ${goldAmount(FULL_RECOVERY_PRICE)}; free if you have less.${restReason(view.session) ? ` ${restReason(view.session)}.` : ''}</small>` : ''}<small class="kbd-only">E ${promptLabel(open.actions[0])}</small>`
          : ''
      }</aside>`
    : near
      ? `<p class="visually-hidden interact-hint" aria-live="polite">Press E to interact with ${near.name}</p><button class="context-prompt" data-command="interact" style="${at(near.x, near.figures ? near.figures[0].y - 222 : near.y - 20)}"><kbd class="kbd-only">E</kbd> ${promptLabel(near.actions[0])}</button>`
      : '';
  return `<div class="player-hud glass stats">${sprite(`portrait-${p.classId ?? 'warrior'}`, 'portrait portrait-sprite')}<div class="player-resources">${meter('Life', p.life, p.maxLife, 'life')}${meter('Qi', p.mana, p.maxMana, 'mana')}<div class="player-summary"><small class="training-energy" title="Energy is spent on combat and training. Walking is free.">${icon('energy', 'Training Energy ')}${Math.floor(p.energy)} / ${p.maxEnergy}</small><strong class="player-name">${p.classId ? classes[p.classId].name : theme.player} <span class="player-level">Lv ${p.level}</span></strong></div></div>${bottleDock(p)}<meter class="xp-bar" aria-label="EXP" title="EXP ${p.xp} / ${xpToNext(p.level)}" min="0" max="${xpToNext(p.level)}" value="${p.xp}"></meter></div>
  <h2 class="room-title glass">${room.name}${icon('stamp')}</h2><div class="world-tools glass"><span class="gold-counter">${icon('gold', 'Gold ')}${p.gold}</span>${
    view.paused
      ? ''
      : optionsMenu(view.optionsOpen, [
          ['Map', 'map', 'M'],
          ['Journal', 'journal', 'J'],
          ['Character', 'progression', 'C'],
          ['Equipment', 'equipment', 'I'],
          ['Skill tree', 'skills', 'K'],
          [
            `Fast combat: ${view.combatSpeed === 2 ? 'on' : 'off'}`,
            'fast-combat',
            '',
          ],
          ['Pause', 'pause', 'Esc'],
          [view.audioEnabled ? 'Sound: on' : 'Sound: off', 'audio-toggle', ''],
        ])
  }</div>
  ${
    view.paused
      ? `<aside class="world-modal glass"><h2>Paused</h2>${button('Resume', 'pause')}</aside>`
      : `
    ${view.menu ? '' : card}
    ${view.walkHint && !view.menu ? walkHintMarkup() : ''}
    ${
      // Skill Tree surfaces only while points wait to be spent.
      // Points waiting to be spent surface their own button with a badge.
      (() => {
        const due = [
          [
            'Character',
            'progression',
            p.level - 1 - p.choices.length,
            'stat choices',
          ],
          ['Skill Tree', 'skills', freeSkillPoints(p), 'skill points'],
        ] as const;
        const shown = due.filter(
          ([, command, n]) => n > 0 && view.menu !== command,
        );
        return shown.length
          ? `<div class="world-dock">${shown
              .map(
                ([label, command, n, what]) =>
                  `<div class="skill-dock">${button(label, command)}<span class="skill-badge" aria-label="${n} ${what} available">${n}</span></div>`,
              )
              .join('')}</div>`
          : '';
      })()
    }
    ${view.menu ? `<aside class="world-modal glass ${view.menu === 'map' ? 'map-modal' : view.menu === 'skills' ? 'tree-modal' : ['shop', 'vendor', 'food'].includes(view.menu) ? 'shop-modal' : ''}">${menuMarkup(view)}</aside>` : ''}`
  }
    ${view.session.encounterResult && !view.session.levelUp && !view.menu && !view.paused ? encounterSummary(view.session.encounterResult) : ''}
    <p id="notice" role="status" class="world-notice">${view.notice === room.landmark ? '' : currencyText(view.notice)}</p>`;
}
