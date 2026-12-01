import { bottleDock } from '../bottleDock';
import { icon } from '../icons';
import { sprite } from './atlas';
import { encounterSummary } from './encounterSummary';
import { currencyText } from './currency';

import {
  interactables,
  portals,
  rooms,
  type Interactable,
  FULL_RECOVERY_PRICE,
} from '../../content/world';
import { theme } from '../../content/catalog';
import { BASIC_ATTACK_QI_GAIN, DELIVERY_PAY } from '../../content/balance';
import { classes } from '../../content/phase2';
import { restReason, recoveryPrice } from '../../core/session';
import { freeSkillPoints, LEVEL_CAP, xpToNext } from '../../core/progression';
import {
  button,
  optionsDrawer,
  optionsMenu,
  type OptionItem,
} from './controls';
import { menuMarkup, type MenuView } from './menus';
import { dialogueBox } from './dialogueBox';
import {
  detailAttributes,
  escapeText,
  type CombatDetail,
} from './combatDetails';
import type { TalkState } from '../../core/dialogue';
import { t, type TextKey } from '../../text';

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
  return `<div class="walk-hint glass" role="note"><span class="visually-hidden">${t('walk.hint')}</span><span class="walk-hint-row kbd-only" aria-hidden="true">${caps('W', ['A', 'S', 'D'])}<span class="hint-or">${t('walk.or')}</span>${caps('↑', ['←', '↓', '→'])}<span class="hint-or">${t('walk.or')}</span>${mouse}</span><span class="walk-hint-row touch-only" aria-hidden="true">${tap}</span><span class="hint-label" aria-hidden="true">${t('walk.toWalk')}</span></div>`;
}
/** The overworld HUD laid over the room: resources, prompts, menus. */
export function overworldHud(view: OverworldView): string {
  const p = view.session.player;
  // Life, Qi and Energy only explain themselves: hover, focus or a tap shows
  // their box. The portrait and the bottles are the parts that open something.
  const hudInfo = (label: string, detail: CombatDetail) =>
    `role="img" tabindex="0" data-float-detail aria-label="${escapeText(label)}" aria-description="${escapeText([detail.effect, ...(detail.meta ?? [])].join(' '))}" ${detailAttributes(detail)}`;
  const meter = (
    name: string,
    v: number,
    max: number,
    kind: 'life' | 'mana',
    effect: string,
  ) => {
    const share = max > 0 ? Math.max(0, Math.min(1, v / max)) : 0;
    const amount = `${Math.floor(v)} / ${max}`,
      title = t('hud.amount', { name, now: Math.floor(v), max });
    return `<div class="resource ${kind}" style="--resource-share:${share}"><span class="resource-well" aria-hidden="true"></span><strong aria-hidden="true">${amount}</strong><meter class="visually-hidden" aria-label="${name}" min="0" max="${max}" value="${v}"></meter><div class="hud-info hud-resource-info" ${hudInfo(title, { name: title, effect })}></div></div>`;
  };
  const w = view.session.world,
    room = rooms[w.room];
  const service = view.menu === 'food' || view.menu === 'shop';
  const price = recoveryPrice(view.session);
  const actionLabels: Record<string, string> = {
    rest: price
      ? t('action.rest', { gold: t('gold.amount', { n: price }) })
      : t('action.rest.free'),
    dialogue: t('action.dialogue'),
    shop: t('action.shop'),
    food: t('action.food'),
    encounters: t(
      w.room === 'training'
        ? 'action.encounters.training'
        : 'action.encounters',
    ),
    vendor: t('action.vendor'),
    library: t('action.library'),
    'field-notes': t('action.fieldNotes'),
    progression: t('action.progression'),
    save: t('action.save'),
    delivery: w.delivery
      ? t('action.delivery.held')
      : t('action.delivery', { gold: t('gold.amount', { n: DELIVERY_PAY }) }),
    climb: t(
      w.cleared.human < portals.human.count
        ? 'action.climb.sealed'
        : 'action.climb',
    ),
  };
  const promptLabel = (action: string) =>
    currencyText((actionLabels[action] ?? action).toUpperCase());
  // Only the object the player stands beside shows any UI at all.
  const near = view.near;
  const at = (x: number, y: number) =>
    `left:${(x / 1600) * 100}%;top:${(y / 900) * 100}%`;
  const open = view.open;
  const card = open
    ? `<aside class="interact-card glass${view.fresh?.card ? ' fx-enter' : ''}" style="${at(open.x, open.figures ? open.y - 175 : open.y - 50)}" aria-label="${open.name}"><button class="card-close" data-command="close-card" data-value="" aria-label="${t('action.close')}">×</button><strong>${open.name}</strong><p>${open.blurb}</p>${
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
              )}</div>${open.actions.includes('rest') ? `<small>${currencyText(t('action.rest.note', { gold: t('gold.amount', { n: FULL_RECOVERY_PRICE }) }))}${restReason(view.session) ? ` ${restReason(view.session)}.` : ''}</small>` : ''}<small class="kbd-only">E ${promptLabel(open.actions[0])}</small>`
          : ''
      }</aside>`
    : near
      ? `<p class="visually-hidden interact-hint" aria-live="polite">${t('action.pressE', { name: near.name })}</p><button class="context-prompt" data-command="interact" style="${at(near.x, near.figures ? near.figures[0].y - 222 : near.y - 20)}"><kbd class="kbd-only">E</kbd> ${promptLabel(near.actions[0])}</button>`
      : '';
  // A compact corner cluster: the portrait wears its level as a badge and
  // its EXP as a ring; Life and Qi are slim bars, Energy a thinner one.
  const nextLevelXp = xpToNext(p.level);
  const xpShare = Math.max(0, Math.min(1, p.xp / nextLevelXp));
  const energyShare =
    p.maxEnergy > 0 ? Math.max(0, Math.min(1, p.energy / p.maxEnergy)) : 0;
  const name = p.classId ? classes[p.classId].name : theme.player;
  // Points waiting to be spent make the portrait glow and open where they go.
  const skillsDue = freeSkillPoints(p),
    due = skillsDue > 0 ? [t('hud.skillsDue', { count: skillsDue })] : [],
    portraitOpens = due.length ? 'skills' : 'progression';
  const portraitDetail: CombatDetail = {
    name: t('hud.level', { name, level: p.level }),
    effect:
      p.level >= LEVEL_CAP
        ? t('hud.highestLevel')
        : t('hud.toNextLevel', { xp: nextLevelXp - p.xp, level: p.level + 1 }),
    meta: due,
  };
  const energyDetail: CombatDetail = {
    name: t('hud.amount', {
      name: t('hud.energy'),
      now: Math.floor(p.energy),
      max: p.maxEnergy,
    }),
    effect: t('hud.energy.effect'),
  };
  const menuItems: OptionItem[] = (
    [
      ['menu.map', 'map', 'M'],
      ['menu.journal', 'journal', 'J'],
      ['menu.character', 'progression', 'C'],
      ['menu.equipment', 'equipment', 'I'],
      ['menu.skills', 'skills', 'K'],
      ['menu.settings', 'settings', ''],
      ['menu.pause', 'pause', 'Esc'],
    ] as [TextKey, string, string][]
  ).map(([label, command, key]) => [t(label), command, key]);
  return `<div class="player-hud glass stats hud-cluster">
    <button class="hud-portrait hud-control${due.length ? ' has-points' : ''}" type="button" data-command="${portraitOpens}" data-value="" data-float-detail aria-label="${escapeText(`${t(portraitOpens === 'skills' ? 'hud.openSkills' : 'hud.openCharacter', { name, level: p.level })}${due.length ? `, ${due.join(', ')}` : ''}`)}" aria-description="${escapeText(portraitDetail.effect)}" ${view.paused ? 'disabled' : ''} ${detailAttributes(portraitDetail)}>
      <svg class="xp-ring" viewBox="0 0 64 64" aria-hidden="true"><circle class="xp-ring-track" cx="32" cy="32" r="29"></circle><circle class="xp-ring-fill" cx="32" cy="32" r="29" pathLength="100" stroke-dasharray="${(xpShare * 100).toFixed(1)} 100"></circle></svg>${sprite(`portrait-${p.classId ?? 'warrior'}`, 'portrait portrait-sprite')}<span class="hud-level" aria-hidden="true">${p.level}</span>
    </button>
    <div class="player-resources">
      ${meter(t('hud.life'), p.life, p.maxLife, 'life', t('hud.life.effect'))}
      ${meter(t('hud.qi'), p.mana, p.maxMana, 'mana', t('hud.qi.effect', { qi: BASIC_ATTACK_QI_GAIN }))}
      <div class="training-energy hud-energy hud-info" ${hudInfo(energyDetail.name, energyDetail)}>${icon('energy')}<span class="hud-energy-track" aria-hidden="true"><span class="hud-energy-fill" style="width:${(energyShare * 100).toFixed(1)}%"></span></span><small aria-hidden="true">${Math.floor(p.energy)}</small></div>
    </div>
    ${bottleDock(p, { opensEquipment: true, disabled: view.paused })}<meter class="xp-bar visually-hidden" aria-label="${t('hud.exp')}" min="0" max="${nextLevelXp}" value="${p.xp}"></meter><strong class="player-name visually-hidden">${name} <span class="player-level">${t('hud.levelShort', { level: p.level })}</span></strong>
  </div>
  <h2 class="room-title visually-hidden">${room.name}</h2><div class="world-tools glass"><span class="gold-counter">${icon('gold', `${t('gold.word')} `)}${p.gold}</span>${
    view.paused ? '' : optionsMenu(false, [], false)
  }</div>${view.optionsOpen && !view.paused ? optionsDrawer(menuItems, view.fresh?.options) : ''}
  ${
    view.paused
      ? `<aside class="world-modal glass"><h2>${t('menu.paused')}</h2>${button(t('menu.resume'), 'resume')}</aside>`
      : `
    ${view.menu ? '' : card}
    ${view.walkHint && !view.menu ? walkHintMarkup() : ''}
    ${view.menu === 'dialogue' ? (view.talk ? dialogueBox({ talk: view.talk, name: interactables[w.room].find((o) => o.id === view.talk!.speaker)?.name ?? room.name, fresh: !!view.talkFresh, typed: view.talkTyped }) : '') : view.menu ? (service ? `<aside class="service-scene ${view.menu === 'food' ? 'food-scene' : 'potion-scene'}${view.fresh?.menu ? ' fx-enter' : ''}" aria-labelledby="service-title">${menuMarkup(view)}<p class="service-feedback">${currencyText(view.notice)}</p></aside>` : `<aside class="world-modal glass${view.fresh?.menu ? ' fx-enter' : ''} ${view.menu === 'map' ? 'map-modal' : view.menu === 'skills' ? 'tree-modal' : view.menu === 'vendor' ? 'shop-modal' : view.menu === 'equipment' ? 'gear-modal' : ''}">${menuMarkup(view)}</aside>`) : ''}`
  }
    ${view.session.encounterResult && !view.session.levelUp && !view.menu && !view.paused ? encounterSummary(view.session.encounterResult) : ''}
    <p id="notice" role="status" class="world-notice${service ? ' visually-hidden' : ''}${view.fresh?.notice ? ' fx-enter-down' : ''}">${view.notice === room.landmark ? '' : currencyText(view.notice)}</p>`;
}

/**
 * The interaction card hangs above whoever was opened, so a tall card over a
 * figure near the top of the room would run off the stage; push it down to fit.
 */
export function keepCardOnStage(panel: HTMLElement, margin = 6) {
  const card = panel.querySelector<HTMLElement>('.interact-card');
  if (!card) return;
  // The card is lifted by its own height (translate -100%), so its top edge sits there.
  const top = card.offsetTop - card.offsetHeight;
  if (top < margin) card.style.top = `${card.offsetHeight + margin}px`;
}
