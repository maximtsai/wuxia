import {
  foods,
  potions,
  type FoodId,
  type ItemId,
  type PotionId,
} from '../content/catalog';
import { FULL_RECOVERY_PRICE } from '../content/world';
import { log } from './log';
import { needsGold, wear } from './progression';
import type { Session } from './types';

/** Puts on an item from your bag (not mid-fight). */
export function equip(s: Session, id: ItemId) {
  return !s.battle && wear(s.player, id);
}

/** Why a dish cannot be bought and eaten right now, or null when it can. */
export function eatReason(s: Session, id: FoodId) {
  const p = s.player,
    f = foods[id];
  if (s.battle) return 'Return to the room first';
  if (p.gold < f.price) return needsGold(p, f.price);
  if (p.life === p.maxLife && p.mana === p.maxMana)
    return 'Already fully restored';
  return null;
}

export function eat(s: Session, id: FoodId) {
  if (!Object.hasOwn(foods, id) || eatReason(s, id)) return false;
  const p = s.player,
    f = foods[id];
  p.gold -= f.price;
  p.energy = Math.min(p.maxEnergy, p.energy + f.energy);
  p.life = Math.max(p.life, Math.min(p.maxLife, p.life + f.life));
  p.mana = Math.max(p.mana, Math.min(p.maxMana, p.mana + f.mana));
  log(s, `Ate ${f.name}.`);
  return true;
}

/** Charge the full fee when affordable; a waiver preserves the player's remaining gold. */
export function recoveryPrice(s: Session) {
  return s.player.gold >= FULL_RECOVERY_PRICE ? FULL_RECOVERY_PRICE : 0;
}

/** Recovery is unlimited, outside combat, and never charges when already full. */
export function restReason(s: Session) {
  const p = s.player;
  if (s.battle) return 'Return to the room first';
  if (s.world.room !== 'entry') return 'Visit the Keeper in Entry to recover';
  // The Keeper restores Life and Qi; Energy comes back only from food.
  if (p.life === p.maxLife && p.mana === p.maxMana)
    return 'Already fully restored';
  return null;
}

export function rest(s: Session) {
  if (restReason(s)) return false;
  const price = recoveryPrice(s);
  s.player.gold -= price;
  s.player.life = s.player.maxLife;
  s.player.mana = s.player.maxMana;
  log(
    s,
    `Life and Qi restored. ${price ? `Paid ${price} gold.` : 'Recovery fee waived.'}`,
  );
  return true;
}

/** Buys a draught for good; carrying it is `equipPotion`'s job. */
export function buyPotion(s: Session, type: PotionId) {
  const p = s.player;
  if (
    s.battle ||
    !Object.hasOwn(potions, type) ||
    p.bottles.some((b) => b.type === type) ||
    p.gold < potions[type].price
  )
    return false;
  p.gold -= potions[type].price;
  p.bottles.push({ id: `b-${type}`, type, charges: potions[type].charges });
  return true;
}

/**
 * Carries an owned draught in `slot`; whatever was there goes back to the
 * seller's table, still owned. You carry two at most, one per slot.
 */
export function equipPotion(s: Session, type: PotionId, slot: number) {
  const p = s.player,
    id = `b-${type}`;
  if (
    s.battle ||
    (slot !== 0 && slot !== 1) ||
    !p.bottles.some((b) => b.id === id) ||
    p.potionSlots.includes(id)
  )
    return false;
  p.potionSlots[slot] = id;
  return true;
}

/** Stops carrying the bottle in `slot`; it stays owned, back on the table. */
export function unequipPotion(s: Session, slot: number) {
  if (s.battle || (slot !== 0 && slot !== 1) || !s.player.potionSlots[slot])
    return false;
  s.player.potionSlots[slot] = null;
  return true;
}

/** Swaps which bottle sits in slot 1 and slot 2 (their combat buttons and keys). */
export function swapPotionSlots(s: Session) {
  const [a, b] = s.player.potionSlots;
  if (s.battle || (!a && !b)) return false;
  s.player.potionSlots = [b, a];
  return true;
}
