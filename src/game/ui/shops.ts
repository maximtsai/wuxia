import {
  foods,
  potions,
  itemKind,
  itemName,
  itemPrice,
  itemStrength,
  itemSummary,
  type ItemId,
  type PotionId,
  type PotionEffect,
  type FoodId,
} from '../../content/catalog';
import {
  potionDescription,
  slottedBottle,
  eatReason,
  type Session,
} from '../../core/session';
import { buyReason, sellerHere, shopStock } from '../../core/world';
import { SUPPER_PRICE } from '../../content/world';
import { needsGold, owns } from '../../core/progression';
import { gearPanel, sellPopup } from './gear';
import {
  icon,
  itemIcon,
  foodFrames,
  potionFrames,
  type IconKind,
} from '../icons';
import { sprite } from './atlas';
import { detailAttributes } from './combatDetails';
import { button } from './controls';
import { currencyText, goldAmount } from './currency';

const stat = (kind: IconKind, amount: number, name: string) =>
  amount
    ? `<span tabindex="0" data-float-detail data-tap-detail ${detailAttributes({ name, effect: `+${amount}` })}>${icon(kind, name + ' ')}+${amount}</span>`
    : '';

/** Charge pips in the colours the combat dock uses. */
const chargePips = (type: PotionId, left: number) =>
  `<span class="pips potion-pips potion-${type}" aria-hidden="true">${'<i class="on"></i>'.repeat(left)}${'<i></i>'.repeat(Math.max(0, potions[type].charges - left))}</span>`;

/** The seller's open question: buy a draught, or pick a bottle to replace. */
export type ShopPrompt = {
  kind: 'buy' | 'replace';
  type: PotionId;
  /** For a draught dragged onto a slot: the slot it goes into once bought. */
  slot?: number;
};

/**
 * One of your two carried bottles, a square above the table. While a draught
 * waits to be carried the slots glow and become buttons; they are always drop
 * targets for a dragged draught (`data-slot`).
 */
function carriedSlot(s: Session, slot: number, replacing: boolean) {
  const b = slottedBottle(s.player, slot),
    d = b ? potions[b.type] : null,
    art = sprite(b ? potionFrames[b.type] : 'potion-empty', 'bottle-art'),
    pips = b ? chargePips(b.type, b.charges) : '',
    label = d
      ? `Slot ${slot + 1}: ${d.name}, ${b!.charges} of ${d.charges} charge${d.charges === 1 ? '' : 's'}`
      : `Slot ${slot + 1}: empty`;
  const state = b ? ' has-bottle' : ' empty',
    info = b
      ? potionDetail(
          b.type,
          `${b.charges} / ${d!.charges} left · slot ${slot + 1}`,
        )
      : '';
  return replacing
    ? `<button type="button" class="carried-slot is-choosing${state}" data-command="replace" data-value="${slot}" data-slot="${slot}" aria-label="Replace ${label}" ${info}>${art}${pips}</button>`
    : `<span class="carried-slot${state}" data-slot="${slot}" role="img" aria-label="${label}" tabindex="0" ${info}>${art}${pips}</span>`;
}

/** What a draught does, for the hover box shared with combat. */
function potionDetail(type: PotionId, status: string) {
  const d = potions[type];
  return detailAttributes({
    name: d.name,
    effect: `${potionDescription(type)}.`,
    meta: [`${d.charges} charge${d.charges === 1 ? '' : 's'}`, status],
  });
}

/** The buy question over the table: what the draught does and its price. */
function buyPopup(s: Session, type: PotionId) {
  const d = potions[type],
    short = s.player.gold < d.price;
  return `<div class="shop-popup" role="dialog" aria-modal="true" aria-labelledby="shop-popup-title"><div class="shop-popup-card">${sprite(potionFrames[type], 'shop-popup-art')}<h3 id="shop-popup-title">${d.name}</h3><div class="shop-stats">${stat('life', d.life, 'Life restored')}${stat('qi', d.mana, 'Qi restored')}${d.effect ? `<span>${icon(effectIcons[d.effect], 'Effect ')}${potionDescription(type)}</span>` : ''}<span>${d.charges} charge${d.charges === 1 ? '' : 's'}</span></div><p>Buy it for ${goldAmount(d.price)}?</p>${short ? `<small class="shop-popup-short">${currencyText(needsGold(s.player, d.price))}</small>` : ''}<div class="shop-popup-actions">${button('Cancel', 'shop-cancel', '', false, undefined, 'Cancel')}${button(`Buy ${d.name}`, 'buy', type, short, undefined, 'Buy')}</div></div></div>`;
}

function serviceHeader(
  s: Session,
  name: string,
  command: 'food' | 'shop',
  carried = '',
) {
  const p = s.player;
  return `<header class="service-scene-head"><div><small>PROVISION HALL</small><h2 id="service-title">${name}</h2></div>${carried}<div class="service-vitals" aria-label="Current resources"><span>${icon('life', 'Life ')}${p.life} / ${p.maxLife}</span><span>${icon('qi', 'Qi ')}${p.mana} / ${p.maxMana}</span><span>${icon('energy', 'Energy ')}${Math.floor(p.energy)} / ${p.maxEnergy}</span></div><span class="service-wallet">${goldAmount(p.gold)}</span>${button('Back to hall', command, '', false, undefined, command === 'food' ? 'Close food seller' : 'Close seller')}</header>`;
}

function tableItem(
  id: string,
  name: string,
  frame: string,
  price: number,
  index: number,
  selected: boolean,
  kind: 'food' | 'potion',
  count = 5,
  owned = false,
  detail = '',
) {
  // Spread across the table, closer together when more items share it.
  const step = Math.min(19, 82 / Math.max(1, count - 1)),
    x = 50 + (index - (count - 1) / 2) * step;
  return `<button type="button" class="table-item ${kind === 'food' ? 'table-dish' : 'table-bottle'}${selected ? ' is-selected' : ''}" data-command="inspect-${kind}" data-value="${id}"${owned ? ' data-owned="true"' : ''} ${detail} aria-label="View ${name}" aria-pressed="${selected}" style="--item-index:${index};--item-x:${x}%;--item-y:${index % 2 ? 65 : 57}%">${sprite(frame, 'table-object')}<span class="table-item-label"><strong>${name}</strong><span>${owned ? 'Owned' : goldAmount(price)}</span></span></button>`;
}

/** The mark each draught effect shows, in the shop and on the field. */
export const effectIcons: Record<PotionEffect, IconKind> = {
  vicious: 'damage-up',
  ward: 'guard',
  cleanse: 'cleanse',
  accelerate: 'fast',
  fire: 'fire',
};

/** Most draughts the seller lays out at once. */
const TABLE_SIZE = 6;

export function potionShop(s: Session, prompt: ShopPrompt | null = null) {
  const p = s.player,
    owned = (id: PotionId) => p.bottles.some((b) => b.type === id),
    carried = (id: PotionId) => p.potionSlots.includes(`b-${id}`);
  // Everything you are not carrying is on the table; owned ones are free to
  // take. The Cleansing draught is only offered once both slots are filled
  // (one you already own always shows).
  const full = p.potionSlots.every(Boolean);
  const onTable = (Object.keys(potions) as PotionId[])
    .filter((id) => !carried(id))
    .filter((id) => id !== 'cleansing' || full || owned(id))
    .slice(0, TABLE_SIZE);
  const replacing = prompt?.kind === 'replace';
  const table = onTable
    .map((id, i) =>
      tableItem(
        id,
        potions[id].name,
        potionFrames[id],
        potions[id].price,
        i,
        prompt?.type === id,
        'potion',
        onTable.length,
        owned(id),
        potionDetail(id, owned(id) ? 'Owned' : `${potions[id].price} gold`),
      ),
    )
    .join('');
  const slots = `<div class="carried-slots${replacing ? ' is-choosing' : ''}" role="group" aria-label="Your two bottles">${
    replacing
      ? `<p class="carried-hint">Replace which bottle with the ${potions[prompt.type].name}?</p>`
      : ''
  }<div class="carried-row">${carriedSlot(s, 0, replacing)}${carriedSlot(s, 1, replacing)}</div>${
    replacing
      ? button('Cancel', 'shop-cancel', '', false, undefined, 'Cancel')
      : ''
  }</div>`;
  return `${serviceHeader(s, 'Potion Seller', 'shop')}<div class="service-table potion-table" role="group" aria-label="Potions on the table">${slots}${table}${prompt?.kind === 'buy' ? buyPopup(s, prompt.type) : ''}</div><p class="shop-info" aria-hidden="true"></p>`;
}

/** A square shop tile: the item and its price. Hover, focus or a long press
 * shows the stats (`data-float-detail`); a click buys it. */
function itemTile(s: Session, seller: string | null, id: ItemId) {
  const p = s.player,
    name = itemName(id),
    price = itemPrice(id),
    owned = owns(p, id),
    why = buyReason(s, seller, id),
    need = itemStrength(id);
  const detail = detailAttributes({
    name,
    effect: `${itemSummary(id)}.`,
    meta: [
      need
        ? `Needs ${need} Strength (you have ${p.strength})`
        : 'No Strength needed',
      owned ? 'Owned' : `${price} gold`,
    ],
    reason: why && why !== 'Owned' ? why : undefined,
  });
  return `<button type="button" class="item-tile${owned ? ' owned' : ''}" data-command="buy-item" data-value="${id}" data-float-detail aria-disabled="${!!why}" aria-label="${owned ? `${name}, owned` : `Buy ${name} for ${price} gold`}" ${detail}>${itemIcon(id)}<span class="tile-price">${owned ? icon('check', 'Owned') : goldAmount(price)}</span></button>`;
}

/**
 * An equipment shop, in the middle of the screen: the stock on the left (a
 * row each of weapons, shields, armour and head gear), your equipment, bag
 * and the sell slot on the right.
 */
export function equipmentShop(
  s: Session,
  seller: string | null,
  sellMode = false,
  selling: ItemId | null = null,
) {
  const p = s.player,
    who = sellerHere(s, seller),
    stock = (who && shopStock[who.id]) || [];
  const rows = (['weapon', 'shield', 'armour', 'head'] as const)
    .map((kind) => stock.filter((id) => itemKind(id) === kind))
    .filter((ids) => ids.length)
    .map(
      (ids) =>
        `<div class="item-tiles" role="group">${ids.map((id) => itemTile(s, who?.id ?? null, id)).join('')}</div>`,
    )
    .join('');
  return `<header class="gear-shop-head"><h2 id="gear-shop-title">${who?.name ?? 'Equipment shop'}</h2><span class="shop-wallet" aria-label="You have ${p.gold} gold">${goldAmount(p.gold)}</span>${button('Close shop', 'vendor', '', false, undefined, 'Close shop')}</header><div class="gear-shop-body"><section class="gear-stock" aria-label="For sale">${rows}</section><section class="gear-mine" aria-label="Your gear">${gearPanel(p, { shop: true, sellMode })}</section></div>${selling ? sellPopup(selling) : ''}`;
}

export function foodShop(s: Session, selected: FoodId = 'riceBall') {
  const d = foods[selected],
    why = eatReason(s, selected);
  // While the Temple Guards wait for supper, it can be ordered here.
  // Short of gold it is dimmed but still answers with what is missing.
  const supper =
    s.world.watch === 'hungry'
      ? button(
          `Supper for the watch · ${SUPPER_PRICE} gold`,
          'watch-supper',
          '',
          false,
          'dish-feast',
        ).replace(
          '<button',
          `<button aria-disabled="${s.player.gold < SUPPER_PRICE}"`,
        )
      : '';
  return `${serviceHeader(s, 'Food Seller', 'food', supper)}<div class="service-table food-table" role="group" aria-label="Food on the table">${(Object.keys(foods) as FoodId[]).map((id, i) => tableItem(id, foods[id].name, foodFrames[id], foods[id].price, i, id === selected, 'food')).join('')}</div><section class="service-detail" aria-labelledby="selected-item-title"><div><h3 id="selected-item-title">${d.name}</h3></div><div><div class="shop-stats">${stat('energy', d.energy, 'Energy restored')}${stat('life', d.life, 'Life restored')}${stat('qi', d.mana, 'Qi restored')}</div><small>${currencyText(why ?? '')}</small></div><div class="service-actions"><strong>${goldAmount(d.price)}</strong>${button(`Eat ${d.name}`, 'eat', selected, !!why)}</div></section>`;
}
