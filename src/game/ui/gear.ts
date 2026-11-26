/**
 * Your gear as slots: four equipment slots (head gear above weapon, armour
 * and shield) and the bag below. The equipment menu shows it alone; an
 * equipment shop shows it beside the stock, with a sell slot. Every filled
 * slot shows its stats on hover or focus (`data-float-detail`).
 *
 * Clicks: a bag item is put on (what it replaces goes to its bag slot); a
 * worn item is taken off into the bag. In sell mode a click sells instead.
 * Drags (see `gearDrag`) do the same between slots and onto the sell slot.
 */
import {
  BAG_SIZE,
  wearReason,
  wornIn,
  sellReason,
} from '../../core/progression';
import type { Player } from '../../core/types';
import {
  itemName,
  itemStrength,
  itemSummary,
  sellPrice,
  type ItemId,
  type ItemKind,
} from '../../content/catalog';
import type { Carried } from '../../content/world';
import { carriedFrames, icon, itemFrame, itemIcon } from '../icons';
import { sprite } from './atlas';
import { detailAttributes } from './combatDetails';
import { button } from './controls';
import { goldAmount } from './currency';

export interface GearView {
  /** Quest items being carried for someone: shown under the bag, not gear. */
  carried?: readonly Carried[];
  /** At an equipment shop: the sell slot shows and prices are given. */
  shop?: boolean;
  /** The sell slot is armed: the next item clicked is offered for sale. */
  sellMode?: boolean;
}

const kindName: Record<ItemKind, string> = {
  head: 'Head gear',
  weapon: 'Weapon',
  armour: 'Armour',
  shield: 'Shield',
};
/** A faint item in an empty equipment slot says what goes there. */
const ghost: Record<ItemKind, string> = {
  head: 'equipment-cloth-headband',
  weapon: 'weapon-starter',
  armour: 'equipment-lamellar-coat',
  shield: 'equipment-wooden-shield',
};

/** The hover box for an owned item. */
export function ownedDetail(p: Player, id: ItemId, shop: boolean) {
  const need = itemStrength(id);
  return detailAttributes({
    name: itemName(id),
    effect: `${itemSummary(id)}.`,
    meta: [
      need ? `Needs ${need} Strength (you have ${p.strength})` : '',
      shop
        ? sellReason(p, id)
          ? 'Keepsake: can’t be sold'
          : `Sells for ${sellPrice(id)} gold`
        : '',
    ].filter(Boolean),
    reason: p.bag.includes(id) ? (wearReason(p, id) ?? undefined) : undefined,
  });
}

function equipSlot(p: Player, kind: ItemKind, view: GearView) {
  const id = wornIn(p, kind);
  if (!id)
    return `<div class="gear-slot is-empty slot-${kind}" data-gear-slot="${kind}" role="img" aria-label="${kindName[kind]}: empty">${sprite(ghost[kind], 'item-icon slot-ghost')}</div>`;
  const command = view.sellMode ? 'gear-sell' : 'gear-off',
    value = view.sellMode ? id : kind;
  return `<button type="button" class="gear-slot is-worn slot-${kind}" data-gear-slot="${kind}" data-gear-item="${id}" data-command="${command}" data-value="${value}" data-float-detail aria-label="${kindName[kind]}: ${itemName(id)}${view.sellMode ? ', sell' : ', take off'}" ${ownedDetail(p, id, !!view.shop)}>${itemIcon(id)}</button>`;
}

function bagSlot(p: Player, i: number, view: GearView) {
  const id = p.bag[i];
  if (!id)
    return `<div class="gear-slot is-empty" data-gear-bag="${i}" role="img" aria-label="Empty bag slot"></div>`;
  const blocked = !!wearReason(p, id) && !view.sellMode;
  return `<button type="button" class="gear-slot${blocked ? ' is-blocked' : ''}" data-gear-bag="${i}" data-gear-item="${id}" data-command="${view.sellMode ? 'gear-sell' : 'gear-wear'}" data-value="${id}" data-float-detail aria-label="${itemName(id)}${view.sellMode ? ', sell' : ', put on'}" ${ownedDetail(p, id, !!view.shop)}>${itemIcon(id)}</button>`;
}

/** A quest item: looked at, never worn or sold. */
function carriedSlot(item: Carried) {
  return `<div class="gear-slot is-carried" tabindex="0" role="img" data-float-detail aria-label="${item.name}" ${detailAttributes({ name: item.name, effect: item.note, meta: ['Quest item'] })}>${sprite(carriedFrames[item.id], 'item-icon')}</div>`;
}

export function gearPanel(p: Player, view: GearView = {}) {
  const carrying = view.carried?.length
    ? `<section class="gear-carried" aria-label="Carried for someone">${view.carried.map(carriedSlot).join('')}</section>`
    : '';
  const slots = Math.max(BAG_SIZE, p.bag.length);
  const bag = Array.from({ length: slots }, (_, i) => bagSlot(p, i, view)).join(
    '',
  );
  const sell = view.shop
    ? `<button type="button" class="gear-sell${view.sellMode ? ' is-armed' : ''}" data-gear-sell data-command="gear-sell-mode" aria-pressed="${!!view.sellMode}" aria-label="Sell: drop an item here, or choose this and then an item">${icon('gold', '')}</button>`
    : '';
  return `<div class="gear-panel${view.sellMode ? ' is-selling' : ''}"><section class="gear-doll" aria-label="Equipment">${(['head', 'weapon', 'armour', 'shield'] as const).map((k) => equipSlot(p, k, view)).join('')}</section><section class="gear-bag" data-gear-bag-area aria-label="Bag, ${p.bag.length} of ${BAG_SIZE} slots used">${bag}</section>${carrying}${sell}</div>`;
}

/** The sell question: the item, what the shop pays, and a choice. */
export function sellPopup(id: ItemId) {
  return `<div class="shop-popup" role="dialog" aria-modal="true" aria-labelledby="shop-popup-title"><div class="shop-popup-card">${sprite(itemFrame(id), 'shop-popup-art')}<h3 id="shop-popup-title">${itemName(id)}</h3><p>Sell it for ${goldAmount(sellPrice(id))}?</p><div class="shop-popup-actions">${button('Cancel', 'gear-sell-cancel', '', false, undefined, 'Cancel')}${button(`Sell ${itemName(id)}`, 'gear-sell-confirm', id, false, undefined, 'Sell')}</div></div></div>`;
}
