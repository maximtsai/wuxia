import {
  foods,
  potions,
  weapons,
  theme,
  type PotionId,
  type FoodId,
} from '../../content/catalog';
import { slottedBottle, eatReason, type Session } from '../../core/session';
import { shopStock } from '../../core/world';
import { icon, weaponIcon, type IconKind } from '../icons';
import { sprite } from './atlas';
import { button } from './controls';
import { currencyText, goldAmount } from './currency';

const potionArt = {
  small: 'life',
  strong: 'life',
  mana: 'qi',
  hybrid: 'hybrid',
  fortify: 'fortify',
} as const;
const potionUse: Record<PotionId, string> = {
  small: 'More charges for smaller heals.',
  strong: 'For recovering from heavy damage.',
  mana: 'Recover Qi for more techniques.',
  hybrid: 'Recover Life and Qi together.',
  fortify: 'Heal and halve incoming damage.',
};
const stat = (kind: IconKind, amount: number, name: string) =>
  amount
    ? `<span title="${name}">${icon(kind, name + ' ')}+${amount}</span>`
    : '';
const intro = (s: Session, text: string) =>
  `<div class="shop-intro"><p>${text}</p><span class="shop-wallet" aria-label="You have ${s.player.gold} gold">${goldAmount(s.player.gold)}</span></div>`;

function equippedBottles(s: Session) {
  return `<div class="equipped-bottles" role="group" aria-label="Equipped bottles">${[
    0, 1,
  ]
    .map((slot) => {
      const b = slottedBottle(s.player, slot),
        d = b ? potions[b.type] : null;
      return `<div class="equipped-bottle"><span class="shop-slot-number">${slot + 1}</span>${sprite(`potion-${b ? potionArt[b.type] : 'empty'}`, 'shop-bottle')}<div class="equipped-bottle-info"><strong>${d?.name ?? 'Empty slot'}</strong>${b && d ? `<span class="charge-pips" aria-hidden="true">${Array.from({ length: d.charges }, (_, i) => sprite(`pip-${i < b.charges ? potionArt[b.type] : 'empty'}`)).join('')}</span><small>${b.charges} / ${d.charges} charges</small>` : '<small>Choose a bottle below.</small>'}</div>${button('Clear', 'slot', `${slot}:empty`, !b, undefined, `Clear slot ${slot + 1}`)}</div>`;
    })
    .join('')}</div>`;
}

export function potionShop(s: Session) {
  const p = s.player;
  return `<h2>Potion seller</h2>${intro(s, 'Equip two bottles. Refill at the tonic station.')}${equippedBottles(s)}<div class="shop-list">${(
    Object.keys(potions) as PotionId[]
  )
    .map((type) => {
      const d = potions[type],
        b = p.bottles.find((v) => v.type === type);
      const stats =
        stat('life', d.life, 'Life restored') +
        stat('qi', d.mana, 'Qi restored') +
        (d.guard
          ? `<span>${icon('guard', 'Guard ')}${d.guard} hits</span>`
          : '');
      const equipped = b ? p.potionSlots.indexOf(b.id) : -1;
      const actions = b
        ? [0, 1]
            .map((slot) =>
              button(
                `Slot ${slot + 1}`,
                'slot',
                `${slot}:${b.id}`,
                p.potionSlots.includes(b.id),
              ),
            )
            .join('')
        : button(
            'Buy',
            'buy',
            type,
            p.gold < d.price,
            undefined,
            `Buy ${d.name}`,
          );
      return `<article class="shop-row">${sprite(`potion-${potionArt[type]}`, 'shop-item-art')}<div class="shop-item-info"><h3>${d.name}</h3><p>${potionUse[type]}</p><div class="shop-stats">${stats}<span>${d.charges} charges</span></div>${b ? `<small class="shop-owned">${equipped >= 0 ? `Equipped in slot ${equipped + 1}` : 'Owned'}${equipped < 0 ? `, ${b.charges} / ${d.charges} charges` : ''}</small>` : ''}</div><div class="shop-purchase"><strong>${goldAmount(d.price)}</strong><div class="shop-actions">${actions}</div></div></article>`;
    })
    .join('')}</div>${button('Close seller', 'shop')}`;
}

export function equipmentShop(s: Session) {
  const p = s.player;
  return `<h2>Equipment shop</h2>${intro(s, `Equipped: ${theme.weapons[p.weapon]}.`)}<div class="shop-list">${(
    shopStock[s.world.room] ?? []
  )
    .map((id) => {
      const d = weapons[id],
        delta = d.damage - weapons[p.weapon].damage,
        owned = p.inventory.includes(id);
      return `<article class="shop-row">${weaponIcon(id)}<div class="shop-item-info"><h3>${theme.weapons[id]}</h3><div class="shop-stats"><span>${icon('blade', 'Damage bonus ')}+${d.damage}</span><span class="${delta > 0 ? 'shop-improvement' : ''}">${delta > 0 ? '+' : ''}${delta} vs equipped</span></div><small>${d.strength ? `Requires ${d.strength} Strength (you have ${p.strength}).` : 'No Strength requirement.'}</small></div><div class="shop-purchase"><strong>${goldAmount(d.price)}</strong><div class="shop-actions">${button(owned ? 'Owned' : 'Buy', 'buy-weapon', id, owned || p.gold < d.price, undefined, owned ? 'Owned' : `Buy ${theme.weapons[id]}`)}</div></div></article>`;
    })
    .join('')}</div>${button('Close shop', 'vendor')}`;
}

export function foodShop(s: Session) {
  return `<h2>Food seller</h2>${intro(s, 'Eat here to recover Energy for more fights.')}<div class="shop-list">${(
    Object.entries(foods) as [FoodId, (typeof foods)[FoodId]][]
  )
    .map(([id, d]) => {
      const why = eatReason(s, id);
      return `<article class="shop-row">${icon('food')}<div class="shop-item-info"><h3>${d.name}</h3><div class="shop-stats">${stat('energy', d.energy, 'Energy restored')}${stat('life', d.life, 'Life restored')}${stat('qi', d.mana, 'Qi restored')}</div>${why ? `<small>${currencyText(why)}</small>` : ''}</div><div class="shop-purchase"><strong>${goldAmount(d.price)}</strong><div class="shop-actions">${button('Eat', 'eat', id, !!why, undefined, `Eat ${d.name}`)}</div></div></article>`;
    })
    .join('')}</div>${button('Close food seller', 'food')}`;
}
