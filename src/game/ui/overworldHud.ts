import { bottleDock } from '../bottleDock';
import { icon } from '../icons';
import { sprite } from './atlas';
import { encounterSummary } from './encounterSummary';
import { currencyText, goldAmount } from './currency';

import {
  interactables,
  rooms,
  type Interactable,
  FULL_RECOVERY_PRICE,
} from '../../content/world';
import { theme } from '../../content/catalog';
import { classes } from '../../content/phase2';
import { restReason, recoveryPrice } from '../../core/session';
import { freeSkillPoints, xpToNext } from '../../core/progression';
import {
  button,
  optionsDrawer,
  optionsMenu,
  type OptionItem,
} from './controls';
import { menuMarkup, type MenuView } from './menus';
import { dialogueBox } from './dialogueBox';
import type { TalkState } from '../../core/dialogue';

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
  /** What opened since the last render, so it animates in once. */
  fresh?: { menu: boolean; options: boolean; card: boolean; notice: boolean };
  /** The conversation in progress while the `dialogue` menu is open. */
  talk?: TalkState | null;
  /** Whether its line has changed since the last render. */
  talkFresh?: boolean;
  /** Seconds since the line began typing; Infinity once it is all there. */
  talkTyped?: number;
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
  const service = view.menu === 'food' || view.menu === 'shop';
  const price = recoveryPrice(view.session);
  const actionLabels: Record<string, string> = {
    rest: price ? `Full recovery (${price} gold)` : 'Full recovery (free)',
    dialogue: 'Talk',
    shop: 'Browse potions',
    food: 'Browse food',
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
    ? `<aside class="interact-card glass${view.fresh?.card ? ' fx-enter' : ''}" style="${at(open.x, open.figures ? open.y - 175 : open.y - 50)}" aria-label="${open.name}"><button class="card-close" data-command="close-card" data-value="" aria-label="Close">×</button><strong>${open.name}</strong><p>${open.blurb}</p>${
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
              )}</div>${open.actions.includes('rest') ? `<small>Restores Life and Qi. ${goldAmount(FULL_RECOVERY_PRICE)}; free if you have less.${restReason(view.session) ? ` ${restReason(view.session)}.` : ''}</small>` : ''}<small class="kbd-only">E ${promptLabel(open.actions[0])}</small>`
          : ''
      }</aside>`
    : near
      ? `<p class="visually-hidden interact-hint" aria-live="polite">Press E to interact with ${near.name}</p><button class="context-prompt" data-command="interact" style="${at(near.x, near.figures ? near.figures[0].y - 222 : near.y - 20)}"><kbd class="kbd-only">E</kbd> ${promptLabel(near.actions[0])}</button>`
      : '';
  // A compact corner cluster: the portrait wears its level as a badge and
  // its EXP as a ring; Life and Qi are slim bars, Energy a thinner one.
  const xpShare = Math.max(0, Math.min(1, p.xp / xpToNext(p.level)));
  const energyShare =
    p.maxEnergy > 0 ? Math.max(0, Math.min(1, p.energy / p.maxEnergy)) : 0;
  const name = p.classId ? classes[p.classId].name : theme.player;
  const menuItems: OptionItem[] = [
    ['Map', 'map', 'M'],
    ['Journal', 'journal', 'J'],
    ['Character', 'progression', 'C'],
    ['Equipment', 'equipment', 'I'],
    ['Skill tree', 'skills', 'K'],
    ['Settings', 'settings', ''],
    ['Pause', 'pause', 'Esc'],
  ];
  return `<div class="player-hud glass stats hud-cluster"><div class="hud-portrait" title="${name}, level ${p.level} · EXP ${p.xp} / ${xpToNext(p.level)}"><svg class="xp-ring" viewBox="0 0 64 64" aria-hidden="true"><circle class="xp-ring-track" cx="32" cy="32" r="29"></circle><circle class="xp-ring-fill" cx="32" cy="32" r="29" pathLength="100" stroke-dasharray="${(xpShare * 100).toFixed(1)} 100"></circle></svg>${sprite(`portrait-${p.classId ?? 'warrior'}`, 'portrait portrait-sprite')}<span class="hud-level" aria-label="Level ${p.level}">${p.level}</span></div><div class="player-resources">${meter('Life', p.life, p.maxLife, 'life')}${meter('Qi', p.mana, p.maxMana, 'mana')}<div class="training-energy hud-energy" title="Training Energy ${Math.floor(p.energy)} / ${p.maxEnergy}: spent on combat and training. Walking is free.">${icon('energy', 'Training Energy ')}<span class="hud-energy-track" aria-hidden="true"><span class="hud-energy-fill" style="width:${(energyShare * 100).toFixed(1)}%"></span></span><small>${Math.floor(p.energy)}</small></div></div>${bottleDock(p)}<meter class="xp-bar visually-hidden" aria-label="EXP" min="0" max="${xpToNext(p.level)}" value="${p.xp}"></meter><strong class="player-name visually-hidden">${name} <span class="player-level">Lv ${p.level}</span></strong></div>
  <h2 class="room-title visually-hidden">${room.name}</h2><div class="world-tools glass"><span class="gold-counter">${icon('gold', 'Gold ')}${p.gold}</span>${
    view.paused ? '' : optionsMenu(false, [], false)
  }</div>${view.optionsOpen && !view.paused ? optionsDrawer(menuItems, view.fresh?.options) : ''}
  ${
    view.paused
      ? `<aside class="world-modal glass"><h2>Paused</h2>${button('Resume', 'resume')}</aside>`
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
    ${view.menu === 'dialogue' ? (view.talk ? dialogueBox({ talk: view.talk, name: interactables[w.room].find((o) => o.id === view.talk!.speaker)?.name ?? room.name, fresh: !!view.talkFresh, typed: view.talkTyped }) : '') : view.menu ? (service ? `<aside class="service-scene ${view.menu === 'food' ? 'food-scene' : 'potion-scene'}${view.fresh?.menu ? ' fx-enter' : ''}" aria-labelledby="service-title">${menuMarkup(view)}<p class="service-feedback">${currencyText(view.notice)}</p></aside>` : `<aside class="world-modal glass${view.fresh?.menu ? ' fx-enter' : ''} ${view.menu === 'map' ? 'map-modal' : view.menu === 'skills' ? 'tree-modal' : view.menu === 'vendor' ? 'shop-modal' : view.menu === 'equipment' ? 'gear-modal' : ''}">${menuMarkup(view)}</aside>`) : ''}`
  }
    ${view.session.encounterResult && !view.session.levelUp && !view.menu && !view.paused ? encounterSummary(view.session.encounterResult) : ''}
    <p id="notice" role="status" class="world-notice${service ? ' visually-hidden' : ''}${view.fresh?.notice ? ' fx-enter-down' : ''}">${view.notice === room.landmark ? '' : currencyText(view.notice)}</p>`;
}
