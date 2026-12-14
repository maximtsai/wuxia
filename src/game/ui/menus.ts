import { icon, itemIcon, type IconKind } from '../icons';
import { bottleDock } from '../bottleDock';
import { gearPanel } from './gear';
import { t } from '../../text';
import { equipmentShop, foodShop, potionShop, type ShopPrompt } from './shops';
import { bossOf, gatePreview, type FoeStyle } from '../../core/preview';
import type { EncounterDefinition } from '../../content/phase2';

import {
  rooms,
  portals,
  SEAL_RECORD_REWARD,
  type RoomId,
  type PortalId,
  carried,
} from '../../content/world';
import { travelReason } from '../../core/world';
import { errandObjectives } from '../../core/errands';
import {
  itemName,
  itemSummary,
  type FoodId,
  type ItemId,
} from '../../content/catalog';
import { encounters } from '../../content/phase2';
import {
  ENTRY_ENERGY,
  critMultiplier,
  criticalChance,
  entryReason,
} from '../../core/session';
import {
  effectiveSpeed,
  playerDefense,
  LEVEL_CAP,
  worn,
  xpToNext,
} from '../../core/progression';
import { CRIT_CAP, DELIVERY_PAY } from '../../content/balance';
import { basicAttack, calculateActionPower } from '../../core/combat/actions';
import { treeScreen } from '../treeScreen';
import { detailAttributes } from './combatDetails';
import { button } from './controls';
import { fieldNotes } from './fieldNotes';
import type { Session } from '../../core/session';
export type Menu =
  | 'equipment'
  | 'skills'
  | 'shop'
  | 'food'
  | 'progression'
  | 'encounters'
  | 'vendor'
  | 'library'
  | 'field-notes'
  | 'map'
  | 'journal'
  | 'dialogue'
  | null;
export interface MenuView {
  session: Session;
  menu: Menu;
  treeSelected: string | null;
  foodSelected?: FoodId;
  shopPrompt?: ShopPrompt | null;
  /** Equipment shop: the sell slot is armed, or an item awaits a sell answer. */
  sellMode?: boolean;
  selling?: ItemId | null;
  /** The equipment seller the shop is open with. */
  seller?: string | null;
}
/** Map grid cells [column, row]; must match `.map-room[data-room]` in style.css. */
const mapCells: Record<RoomId, [number, number]> = {
  rift: [1, 1],
  training: [3, 1],
  riftEntry: [1, 2],
  statue: [2, 2],
  monster: [3, 2],
  library: [1, 3],
  advanced: [2, 3],
  upstairs: [3, 3],
  human: [1, 4],
  potions: [2, 4],
  merchant: [3, 4],
  entry: [2, 5],
  ending: [2, 6],
};
/** The contents of whichever menu panel is open. */
/** One token per opponent, marked with its fighting style. */
const foeStyle: Record<FoeStyle, [IconKind, string, string]> = {
  striker: ['blade', 'Brawler', 'Fights with blows.'],
  caster: ['qi', 'Qi user', 'Fights with Qi.'],
  healer: ['mend', 'Mender', 'Heals its allies.'],
  ward: ['ward', 'Guardian', 'Shields itself or its allies.'],
};
/**
 * A stage in the encounter list: opponents, warnings, entry cost and rewards.
 */
function gateOffer(view: MenuView, id: string, d: EncounterDefinition) {
  const look = gatePreview(id),
    why = entryReason(view.session, id);
  const foes = look.foes
    .map((style) => {
      const [kind, word, effect] = foeStyle[style];
      // Named on hover, focus or tap: a native title never opens on touch.
      return `<span class="foe foe-${style}" role="img" tabindex="0" aria-label="${word}" data-float-detail data-tap-detail ${detailAttributes({ name: word, effect })}>${icon(kind)}</span>`;
    })
    .join('');
  const reward = d.training
    ? `${icon('energy', 'Energy ')}${d.training.cost} per hit · ${d.training.xp} EXP per hit, double once its shield breaks`
    : `${icon('energy', 'Energy ')}${ENTRY_ENERGY} to enter · ${d.xp} EXP · ${icon('gold', 'Gold ')}${d.gold}${d.reward ? ` · <span class="gate-item">${itemIcon(d.reward)}${itemName(d.reward)}</span>` : ''}`;
  const boss = bossOf(d);
  return `<div class="potion-offer gate-offer${boss ? ' is-boss' : ''}"><div class="gate-head"><strong>${d.name}</strong>${boss ? `<span class="gate-boss">${t('boss.label')}</span>` : ''}</div><div class="gate-foes" aria-label="Opponents">${foes}${look.warnings.map((w) => `<span class="gate-warn">${w === 'Escalates' ? 'Gets stronger the longer the fight lasts' : w}</span>`).join('')}</div><p class="gate-reward">${reward}</p>${button('Enter ' + d.name, 'fight', id, !!why)}${why ? `<small>${why}</small>` : ''}</div>`;
}
export function menuMarkup(view: MenuView): string {
  const p = view.session.player,
    w = view.session.world;
  if (view.menu === 'vendor')
    return equipmentShop(
      view.session,
      view.seller ?? null,
      view.sellMode,
      view.selling,
    );
  if (view.menu === 'food') return foodShop(view.session, view.foodSelected);
  if (view.menu === 'field-notes') return fieldNotes(w);
  if (view.menu === 'library') {
    const record =
      w.sealRecord === 'carrying'
        ? `<p>“The Guard sent his seal record? I’ll put it with the Captain’s drill books.”</p>${button(`File the seal record for ${SEAL_RECORD_REWARD} gold`, 'file-seal-record')}`
        : '';
    return `<h2>Library</h2>${record}${w.delivery || !record ? `<p>${w.delivery ? '“You have a parcel for me. I’ll take it here.”' : '“Bring me a parcel from the Merchant and I’ll pay you for the delivery.”'}</p>` : ''}${w.delivery ? button(`Deliver parcel for ${DELIVERY_PAY} gold`, 'delivery') : ''}${button('Close library', 'library')}`;
  }
  // Conversations have their own box (dialogueBox.ts), not a menu panel.
  if (view.menu === 'dialogue') return '';
  if (view.menu === 'journal') {
    const errands = errandObjectives(w)
      .map(({ id, name, detail, destination }) => {
        const tracked = w.trackedErrand === id;
        return `<div class="journal-errand"><p>${detail} <small>${rooms[destination].name}</small></p><button type="button" data-command="track-errand" data-value="${id}" aria-label="Track ${name}" aria-pressed="${tracked}">${tracked ? 'Tracking' : 'Track'}</button></div>`;
      })
      .join('');
    return `<h2>Journey</h2>${Object.entries(portals)
      .map(
        ([id, d]) =>
          `<p>${d.name}: ${w.cleared[id as PortalId]}/${d.count}</p>`,
      )
      .join('')}<p>${
      w.cleared.human === portals.human.count
        ? 'The seals are broken. The way out is below the Entry.'
        : w.cleared.human === 0
          ? 'Twenty seals bar the way out. Begin at the Human Gateway.'
          : `${w.cleared.human} seal${w.cleared.human === 1 ? '' : 's'} broken. ${portals.human.count - w.cleared.human} remain${portals.human.count - w.cleared.human === 1 ? 's' : ''}.`
    }</p>${errands}${w.tea ? `<p>${t('journal.tea')}</p>` : ''}${w.deliveries ? `<p>Parcels delivered: ${w.deliveries}</p>` : ''}${w.endingSeen ? '<p>The Monster Portal and the Rift still stand.</p>' : ''}${button('Close journal', 'journal')}`;
  }
  if (view.menu === 'map') {
    const here = w.room,
      exits = Object.values(rooms[here].exits) as RoomId[],
      locked = (id: RoomId) =>
        (id === 'rift' || id === 'ending') &&
        w.cleared.human < portals.human.count;
    const seen = new Set<string>(),
      lines = (Object.keys(rooms) as RoomId[])
        .flatMap((a) =>
          (Object.values(rooms[a].exits) as RoomId[]).map((b) => [a, b]),
        )
        .filter(([a, b]) => {
          const key = [a, b].sort().join();
          return !seen.has(key) && !!seen.add(key);
        })
        .map(([a, b]) => {
          const [ax, ay] = mapCells[a as RoomId],
            [bx, by] = mapCells[b as RoomId];
          return `<line x1="${ax - 0.5}" y1="${ay - 0.5}" x2="${bx - 0.5}" y2="${by - 0.5}" class="${locked(a as RoomId) || locked(b as RoomId) ? 'locked' : ''}${exits.includes(b as RoomId) && a === here ? ' near' : exits.includes(a as RoomId) && b === here ? ' near' : ''}" vector-effect="non-scaling-stroke"/>`;
        })
        .join('');
    return `<h2>Temple map</h2><div class="temple-map"><svg viewBox="0 0 3 6" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${(
      Object.keys(rooms) as RoomId[]
    )
      .map((id) => {
        const name = rooms[id].name;
        if (id === here)
          return `<div class="map-room here" data-room="${id}"><strong>${name}</strong><small>You are here</small></div>`;
        if (exits.includes(id)) {
          const why = travelReason(view.session, id);
          return `<button class="map-room" data-room="${id}" data-command="travel" data-value="${id}" aria-label="Go to ${name}" ${why ? 'disabled' : ''}><strong>${name}</strong>${why ? `<small>${why}</small>` : ''}</button>`;
        }
        return `<div class="map-room" data-room="${id}"><strong>${name}</strong></div>`;
      })
      .join('')}</div>${button('Close map', 'map')}`;
  }
  if (view.menu === 'equipment')
    return `<h2>Equipment</h2>${gearPanel(p, { carried: carried(w) })}<section class="gear-draughts"><h3>Equipped potions</h3>${bottleDock(p)}</section>${button('Close equipment', 'equipment')}`;
  if (view.menu === 'skills') return treeScreen(p, view.treeSelected);
  if (view.menu === 'progression') {
    const stats = [
      ['Strength', p.strength],
      ['Speed', p.speed],
      ['Life', p.maxLife],
      ['Qi', p.maxMana],
    ] as const;
    // What the numbers buy: each line is a figure the player meets in a
    // fight, with the fewest words that say what moves it.
    const crit = Math.round(criticalChance(effectiveSpeed(p)) * 100),
      attack = Math.floor(
        calculateActionPower(p, basicAttack, 'attack', p.mana),
      ),
      // Class, tree and the equipped shield, as combat counts them.
      defense = playerDefense(p, 'physical'),
      qiDefense = playerDefense(p, 'magic');
    const sheet = `<dl class="stat-sheet">${[
      [
        `Level ${p.level}`,
        p.level >= LEVEL_CAP
          ? 'Highest level'
          : `${p.xp} / ${xpToNext(p.level)} EXP`,
      ],
      [
        `Attack ${attack}`,
        'Strength + weapon, before the target’s Physical Defense',
      ],
      [
        `Critical ${crit}%`,
        `×${critMultiplier(p)} damage. From Speed, up to ${Math.round(CRIT_CAP * 100)}%`,
      ],
      [
        `Physical Defense ${defense} · Qi Resistance ${qiDefense}`,
        'Taken off each hit you receive',
      ],
      ...worn(p).map((id) => [itemName(id), itemSummary(id)]),
    ]
      .map(([term, detail]) => `<div><dt>${term}</dt><dd>${detail}</dd></div>`)
      .join('')}</dl>`;
    return `<h2>Character</h2><p class="stat-list">${stats.map(([name, current]) => `<span>${name} ${current}</span>`).join('')}</p>${sheet}${button('Close character', 'progression')}`;
  }
  if (view.menu === 'encounters') {
    const training = w.room === 'training',
      portal = w.room as PortalId,
      cleared = training ? 0 : w.cleared[portal],
      stage = (id: string) => Number(id.split('-')[1]);
    // Only the next stage: every portal is cleared once, in order.
    const shown = Object.entries(encounters).filter(([id]) =>
      training
        ? !!encounters[id].training
        : id.startsWith(w.room + '-') && stage(id) === cleared + 1,
    );
    return `<h2>${training ? 'Training' : portals[portal].name}</h2>${training ? '' : `<p class="muted">Cleared ${cleared}/${portals[portal].count}</p>`}${shown.length ? '' : '<p>Every stage is cleared.</p>'}${shown
      .map(([id, d]) => gateOffer(view, id, d))
      .join('')}${button('Close encounters', 'encounters')}`;
  }
  return potionShop(view.session, view.shopPrompt);
}
