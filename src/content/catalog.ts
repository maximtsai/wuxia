/**
 * Items: the stats live in `data/items.js` (plain data, every field written
 * out), checked against `validateItemData` as the game loads. This module
 * types them, names the ids code refers to, and adds the derived helpers.
 */
import {
  armour as armourData,
  draughts as draughtData,
  food as foodData,
  headGear as headData,
  shields as shieldData,
  weapons as weaponData,
} from './data/items.js';
import type {
  Draught,
  Food,
  PotionEffect,
  Shield,
  Wearable,
  Weapon,
} from './data/items.js';
import * as itemData from './data/items.js';
import { validateItemData } from './schema';
import { SELL_SHARE } from './balance';

export type { Food, PotionEffect, Shield, Wearable, Weapon };
export type Potion = Draught;

{
  const issues = validateItemData(itemData);
  if (issues.length)
    throw new Error(
      'Invalid item content: ' + issues.map((i) => i.message).join('; '),
    );
}

export type WeaponId = keyof typeof weaponData;
export const weapons: Record<WeaponId, Weapon> = weaponData;
/** What an empty weapon slot fights with. */
export const BARE_HANDS: Weapon = {
  name: 'Bare hands',
  price: 0,
  strength: 0,
  physical: 0,
  qi: 0,
  physicalScaling: 0,
  qiScaling: 0,
  shieldBreak: 0,
};
export type ShieldId = keyof typeof shieldData;
export const shields: Record<ShieldId, Shield> = shieldData;
export type ArmourId = keyof typeof armourData;
export const armours: Record<ArmourId, Wearable> = armourData;
export type HeadId = keyof typeof headData;
export const headGear: Record<HeadId, Wearable> = headData;

/** Stats a worn item adds to you. */
export interface StatBonus {
  maxLife: number;
  maxMana: number;
  speed: number;
}
export const wornBonus = (d: Wearable): StatBonus => ({
  maxLife: d.maxLife,
  maxMana: d.maxMana,
  speed: d.speed,
});

/** A weapon's stats in a few words, leaving out any that are zero. */
export function weaponSummary(id: WeaponId) {
  const w = weapons[id];
  const parts = [
    w.physical ? `${w.physical} Physical damage` : '',
    w.qi ? `${w.qi} Qi damage` : '',
    w.physicalScaling ? `${w.physicalScaling}% Physical scaling` : '',
    w.qiScaling ? `${w.qiScaling}% Qi scaling` : '',
    w.shieldBreak ? `+${w.shieldBreak}% Physical damage to shields` : '',
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : 'No bonuses';
}
/** Worn stats in a few words, leaving out zeros. */
export function wearableSummary(d: Wearable) {
  const parts = [
    d.physicalDefense ? `${d.physicalDefense} Physical Defense` : '',
    d.qiResistance ? `${d.qiResistance} Qi Resistance` : '',
    d.maxLife ? `+${d.maxLife} Max Life` : '',
    d.maxMana ? `+${d.maxMana} Max Qi` : '',
    d.speed ? `+${d.speed} Speed` : '',
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : 'No bonuses';
}
/** A shield's stats in a few words: shield, defenses, then any bonus. */
export function shieldSummary(id: ShieldId) {
  const d = shields[id],
    rest = wearableSummary(d);
  return rest === 'No bonuses'
    ? `${d.shield} shield`
    : `${d.shield} shield · ${rest}`;
}
/** Anything that goes in a bag slot or an equipment slot. */
export type ItemId = WeaponId | ShieldId | ArmourId | HeadId;
/** The four equipment slots. */
export type ItemKind = 'weapon' | 'armour' | 'shield' | 'head';
interface ItemEntry {
  kind: ItemKind;
  stats: Weapon | Shield | Wearable;
}
const itemLookup = new Map<string, ItemEntry>();
for (const [id, stats] of Object.entries(weapons))
  itemLookup.set(id, { kind: 'weapon', stats });
for (const [id, stats] of Object.entries(shields))
  itemLookup.set(id, { kind: 'shield', stats });
for (const [id, stats] of Object.entries(armours))
  itemLookup.set(id, { kind: 'armour', stats });
for (const [id, stats] of Object.entries(headGear))
  itemLookup.set(id, { kind: 'head', stats });

export const isShield = (id: string): id is ShieldId =>
  Object.hasOwn(shields, id);
export const isItem = (id: string): id is ItemId => itemLookup.has(id);
export function itemKind(id: ItemId): ItemKind {
  return itemLookup.get(id)!.kind;
}
/** An item's stats: a weapon, a shield, or a worn piece. */
function itemStats(id: ItemId): Weapon | Shield | Wearable {
  return itemLookup.get(id)!.stats;
}
export const itemName = (id: ItemId) => itemStats(id).name;
export const itemPrice = (id: ItemId) => itemStats(id).price;
export const itemStrength = (id: ItemId) => itemStats(id).strength;
/** What a shop pays for it (`SELL_SHARE` of its price). Boss rewards (price 0) are keepsakes. */
export const sellPrice = (id: ItemId) => Math.floor(itemPrice(id) * SELL_SHARE);
/** Any item's stats in a few words. */
export function itemSummary(id: ItemId) {
  const kind = itemKind(id);
  return kind === 'weapon'
    ? weaponSummary(id as WeaponId)
    : kind === 'shield'
      ? shieldSummary(id as ShieldId)
      : wearableSummary(itemStats(id) as Wearable);
}
export const theme = {
  title: 'The Wandering Path',
  room: 'Temple room',
  player: 'Traveler',
  enemy: 'Sparring sentinel',
  colors: {
    background: 0x1a130c,
    floor: 0x3a2a1a,
    line: 0x5e462c,
    player: 0xe3bf6c,
    enemy: 0xd9ad86,
  },
  /** Weapon names by id (from `data/items.js`). */
  weapons: Object.fromEntries(
    Object.entries(weapons).map(([id, w]) => [id, w.name]),
  ) as Record<WeaponId, string>,
};

export type PotionId = keyof typeof draughtData;
/**
 * Draughts, in the order the potion seller lays them out. What each `effect`
 * does beyond restoring Life and Qi:
 * - `vicious`: the next damaging action deals `VICIOUS_MULTIPLIER`× damage.
 * - `ward`: the next `WARD_ATTACKS` enemy attacks lose `WARD_REDUCTION` of
 *   their damage.
 * - `cleanse`: clears Burn, Silence and Weaken and blocks them for
 *   `CLEANSE_TURNS` turns.
 * - `accelerate`: drinking keeps the turn, and one more action follows the
 *   next.
 * - `fire`: `FIERY_DAMAGE` to every living enemy.
 */
export const potions: Record<PotionId, Potion> = draughtData;
// Draught effect numbers live in `data/balance.js`.
export {
  CLEANSE_TURNS,
  FIERY_BURN_TURNS,
  FIERY_DAMAGE,
  VICIOUS_MULTIPLIER,
  WARD_ATTACKS,
  WARD_REDUCTION,
} from './balance';
/** Food seller's menu, eaten on the spot: mostly Energy, a little Life and Qi. */
export type FoodId = keyof typeof foodData;
export const foods: Record<FoodId, Food> = foodData;
