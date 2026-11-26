import { icon, itemIcon, type IconKind } from '../icons';
import { bottleDock } from '../bottleDock';
import { gearPanel } from './gear';
import { goldAmount } from './currency';
import { equipmentShop, foodShop, potionShop, type ShopPrompt } from './shops';
import { gatePreview, type Danger, type FoeStyle } from '../../core/preview';
import type { EncounterDefinition } from '../../content/phase2';

import {
  rooms,
  portals,
  type RoomId,
  type PortalId,
  carried,
  type Watch,
} from '../../content/world';
import { travelReason } from '../../core/world';
import {
  itemName,
  itemSummary,
  type FoodId,
  type ItemId,
} from '../../content/catalog';
import { classes, encounters, type StatChoice } from '../../content/phase2';
import { ENTRY_ENERGY, criticalChance, entryReason } from '../../core/session';
import {
  effectiveSpeed,
  freeSkillPoints,
  playerDefense,
  respecPreview,
  LEVEL_CAP,
  worn,
  xpToNext,
} from '../../core/progression';
import { CRIT_CAP, CRIT_MULTIPLIER, DELIVERY_PAY } from '../../content/balance';
import { basicAttack, calculateActionPower } from '../../core/combat/actions';
import { treeScreen } from '../treeScreen';
import { button } from './controls';
import { fieldNotes } from './fieldNotes';
import type { Session } from '../../core/session';
/** The journal's line for the Temple Guards' quest, while something is owed. */
const watchNotes: Partial<Record<Watch, string>> = {
  hungry:
    'The Temple Guards want supper. The Food Seller is in the Provision Hall.',
  supper: 'You are carrying supper for the Temple Guards in the Sentinel Hall.',
  bet1: 'The Temple Guards have a bet. Ask the Keeper at the Entry.',
  known1: 'The Keeper has answered. Tell the Temple Guards.',
  bet2: 'The Temple Guards have a bet. Ask the Tea Lady in the Mentor’s Loft.',
  known2: 'The Tea Lady has answered. Tell the Temple Guards.',
  bet3: 'The Temple Guards have a bet. Ask the Mentor in his loft.',
  known3: 'The Mentor has answered. Tell the Temple Guards.',
};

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
  respecOpen: boolean;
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
const dangerWord: Record<Danger, string> = {
  easy: 'Easy',
  fair: 'Fair',
  hard: 'Hard',
  deadly: 'Deadly',
};
/** One token per opponent, marked with its fighting style. */
const foeStyle: Record<FoeStyle, [IconKind, string]> = {
  striker: ['blade', 'Brawler'],
  caster: ['qi', 'Qi user'],
  healer: ['mend', 'Mender'],
  ward: ['ward', 'Guardian'],
};
/**
 * A stage in the encounter list: a vague read of what to expect (danger for
 * your level, who you will face, anything that stands out) and the reward.
 */
function gateOffer(view: MenuView, id: string, d: EncounterDefinition) {
  const look = gatePreview(id, view.session.player.level),
    why = entryReason(view.session, id);
  const foes = look.foes
    .map((style) => {
      const [kind, word] = foeStyle[style];
      return `<span class="foe foe-${style}" role="img" aria-label="${word}" title="${word}">${icon(kind)}</span>`;
    })
    .join('');
  const reward = d.training
    ? `${icon('energy', 'Energy ')}${d.training.cost} per hit · ${d.training.xp} EXP per hit, double once its shield breaks`
    : `${icon('energy', 'Energy ')}${ENTRY_ENERGY} to enter · ${d.xp} EXP · ${icon('gold', 'Gold ')}${d.gold}${d.reward ? ` · <span class="gate-item">${itemIcon(d.reward)}${itemName(d.reward)}</span>` : ''}`;
  return `<div class="potion-offer gate-offer"><div class="gate-head"><strong>${d.name}</strong>${d.training ? '' : `<span class="danger danger-${look.danger}">${dangerWord[look.danger]}</span>`}</div><div class="gate-foes" aria-label="Opponents">${foes}${look.warnings.map((w) => `<span class="gate-warn">${w === 'Escalates' ? 'Gets stronger the longer the fight lasts' : w}</span>`).join('')}</div><p class="gate-reward">${reward}</p>${button('Enter ' + d.name, 'fight', id, !!why)}${why ? `<small>${why}</small>` : ''}</div>`;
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
  if (view.menu === 'library')
    return `<h2>Library</h2><p>${w.delivery ? '“You have a parcel for me. I’ll take it here.”' : '“Bring me a parcel from the Merchant and I’ll pay you for the delivery.”'}</p>${w.delivery ? button(`Deliver parcel for ${DELIVERY_PAY} gold`, 'delivery') : ''}${button('Close library', 'library')}`;
  // Conversations have their own box (dialogueBox.ts), not a menu panel.
  if (view.menu === 'dialogue') return '';
  if (view.menu === 'journal')
    return `<h2>Journey</h2>${Object.entries(portals)
      .map(
        ([id, d]) =>
          `<p>${d.name}: ${w.cleared[id as PortalId]}/${d.count}</p>`,
      )
      .join('')}<p>${
      w.cleared.human === 20
        ? 'The seals are broken. The way out is below the Entry.'
        : w.cleared.human === 0
          ? 'Twenty seals bar the way out. Begin at the Human Gateway.'
          : `${w.cleared.human} seal${w.cleared.human === 1 ? '' : 's'} broken. ${20 - w.cleared.human} remain${20 - w.cleared.human === 1 ? 's' : ''}.`
    }</p>${w.delivery ? '<p>You are carrying a parcel for the Library.</p>' : ''}${w.errand === 'carrying' ? '<p>You are carrying the Gate Guard’s letter for the Tea Lady in the Mentor’s Loft.</p>' : w.errand === 'answered' ? '<p>You are carrying the Tea Lady’s answer for the Gate Guard.</p>' : w.errand === 'flask' ? '<p>You are carrying a flask of tea for the Gate Guard.</p>' : ''}${w.tea ? '<p>You have had a cup of tea: more Life and Qi at the start of your next fight.</p>' : ''}${w.deliveries ? `<p>Parcels delivered: ${w.deliveries}</p>` : ''}${watchNotes[w.watch] ? `<p>${watchNotes[w.watch]}</p>` : ''}${w.endingSeen ? '<p>The Monster Portal and the Rift still stand.</p>' : ''}${button('Close journal', 'journal')}`;
  if (view.menu === 'map') {
    const here = w.room,
      exits = Object.values(rooms[here].exits) as RoomId[],
      locked = (id: RoomId) =>
        (id === 'rift' || id === 'ending') && w.cleared.human < 20;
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
    return `<h2>Temple map</h2><p class="muted">Select a neighbouring room to travel there.</p><div class="temple-map"><svg viewBox="0 0 3 6" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${(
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
    const c = classes[p.classId ?? 'balanced'],
      v = respecPreview(p);
    const unspent = p.level - 1 - p.choices.length,
      stats = (['strength', 'speed', 'life', 'mana'] as StatChoice[]).map(
        (id) =>
          [
            id,
            id === 'mana' ? 'Qi' : id[0].toUpperCase() + id.slice(1),
            id === 'life' ? p.maxLife : id === 'mana' ? p.maxMana : p[id],
          ] as const,
      );
    const upstairs = view.session.world.room === 'upstairs';
    // What the numbers buy: each line is a figure the player meets in a
    // fight, with the fewest words that say what moves it.
    const crit = Math.round(criticalChance(effectiveSpeed(p)) * 100),
      attack = Math.floor(
        calculateActionPower(p, basicAttack, 'attack', 1, p.mana),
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
        `×${CRIT_MULTIPLIER} damage. From Speed, up to ${Math.round(CRIT_CAP * 100)}%`,
      ],
      [
        `Physical Defense ${defense} · Qi Resistance ${qiDefense}`,
        'Taken off each hit you receive',
      ],
      ...worn(p).map((id) => [itemName(id), itemSummary(id)]),
    ]
      .map(([term, detail]) => `<div><dt>${term}</dt><dd>${detail}</dd></div>`)
      .join('')}</dl>`;
    // Choices as buttons while some wait; otherwise just the numbers.
    return `<h2>Character</h2>${
      unspent
        ? `<p>${unspent} stat choice${unspent === 1 ? '' : 's'} to make</p><div class="stat-choices">${stats
            .map(
              ([id, name, current]) =>
                `<button data-command="stat" data-value="${id}" aria-label="Increase ${name.toLowerCase()}">${name} ${current} → ${current + c.growth[id]}</button>`,
            )
            .join('')}</div>`
        : `<p class="stat-list">${stats.map(([, name, current]) => `<span>${name} ${current}</span>`).join('')}</p>`
    }${sheet}${upstairs ? `<hr><h3>Training refund</h3>${view.respecOpen ? '' : button('Preview refund', 'respec-preview')}` : ''}${
      upstairs && view.respecOpen
        ? `<p>Pay ${goldAmount(v.price)} to reset your stat choices and allocated skill tree nodes. You can then spend ${v.statPoints} stat choice${v.statPoints === 1 ? '' : 's'} and ${v.skillPoints} Skill Point${v.skillPoints === 1 ? '' : 's'}. You keep your class, level and starting technique.</p><p>Strength ${p.strength} → ${v.strength}<br>Speed ${p.speed} → ${v.speed}<br>Max Life ${p.maxLife} → ${v.maxLife}<br>Max Qi ${p.maxMana} → ${v.maxMana}</p><p>If a resource limit falls below what you have, that resource drops to the new limit.${v.unequip.length ? ` ${v.unequip.map(itemName).join(', ')} will go back to your bag.` : ''}</p><p>You have ${goldAmount(p.gold)}.</p>${button('Refund training', 'respec-confirm', '', p.gold < v.price || (!p.choices.length && freeSkillPoints(p) === v.skillPoints))}${button('Cancel', 'respec-preview')}`
        : ''
    }${button('Close character', 'progression')}`;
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
