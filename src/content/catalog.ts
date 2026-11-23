// Stable IDs and numeric balance are independent of names and visual theme.
/**
 * Weapons. `physical` and `qi` are flat damage added to every physical or Qi
 * attack; `physicalScaling` and `qiScaling` are a % bonus on the total damage
 * of those attacks. Sharp, thin weapons have high damage and low scaling;
 * blunt ones low damage and high scaling. Physical scaling comes in steps
 * of 10%. `price` 0 is never sold.
 */
export interface Weapon {
  physical: number;
  qi: number;
  /** % added to the total damage of physical attacks. */
  physicalScaling: number;
  /** % added to the total damage of Qi attacks. */
  qiScaling: number;
  /** % more physical damage dealt to an enemy's shield (not to Life). */
  shieldBreak: number;
  strength: number;
  price: number;
}
const weapon = (w: Partial<Weapon> & Pick<Weapon, 'price'>): Weapon => ({
  physical: 0,
  qi: 0,
  physicalScaling: 0,
  qiScaling: 0,
  shieldBreak: 0,
  strength: 0,
  ...w,
});
export const weapons = {
  // Everyone starts with it; never stocked, so its price is only what it sells for.
  starter: weapon({ physical: 3, price: 4 }),
  earned: weapon({ physical: 7, qi: 3, strength: 12, price: 25 }),
  swift: weapon({ physical: 9, price: 65 }),
  tempered: weapon({
    physical: 16,
    physicalScaling: 10,
    strength: 22,
    price: 120,
  }),
  focus: weapon({ physical: 4, qi: 12, qiScaling: 5, price: 110 }),
  masterwork: weapon({
    physical: 20,
    qi: 10,
    physicalScaling: 10,
    qiScaling: 8,
    price: 250,
  }),
  // Boss rewards: never sold.
  captainSabre: weapon({ physical: 11, price: 0 }),
  sealCutter: weapon({
    physical: 20,
    strength: 15,
    price: 0,
  }),
  // The Resting Swordsman's gift once every seal is broken; never sold.
  // Better than the Seal-cutter on every count and needs no Strength; the
  // Masterwork blade still beats it, so the shop's best stays worth buying.
  swordsmanBlade: weapon({
    physical: 20,
    qi: 4,
    physicalScaling: 10,
    price: 0,
  }),
  // Blunt weapons: little damage of their own, high scaling. One per shop.
  oakCudgel: weapon({
    physical: 3,
    qi: 3,
    physicalScaling: 20,
    strength: 13,
    price: 40,
  }),
  ironMace: weapon({
    physical: 6,
    physicalScaling: 30,
    strength: 18,
    price: 130,
  }),
  templeMaul: weapon({
    physical: 8,
    physicalScaling: 40,
    strength: 24,
    price: 260,
  }),
  // An orb: little Qi damage of its own, high Qi scaling.
  spiritOrb: weapon({ qi: 3, qiScaling: 25, price: 100 }),
  // The Silk Hermit's staff: blunt willow, little damage of its own, scaling
  // on both kinds of attack.
  willowStaff: weapon({
    physical: 4,
    qi: 3,
    physicalScaling: 10,
    qiScaling: 12,
    price: 70,
  }),
  // A heavy splitting axe made to open guards: its physical hits do half again
  // as much damage to shields.
  shieldbreaker: weapon({
    physical: 8,
    physicalScaling: 10,
    shieldBreak: 50,
    strength: 16,
    price: 115,
  }),
  // A fan of thin, sharp ribs: the merchant's Qi weapon, high Qi damage and
  // little scaling (the early opposite of the Spirit orb).
  scholarFan: weapon({ physical: 2, qi: 7, qiScaling: 3, price: 45 }),
};
export type WeaponId = keyof typeof weapons;
/** What an empty weapon slot fights with. */
export const BARE_HANDS: Weapon = weapon({ price: 0 });
/**
 * Shields. Each gives a fixed `amount` of shield at the start of every fight,
 * with its own Physical Defense and Qi Resistance that protect only the shield (yours
 * protect only your Life); higher-level and boss shields add one more bonus. You start with none: shops sell some (`price`), bosses give
 * the others (`price` 0 is never sold).
 */
export interface Shield {
  name: string;
  price: number;
  /** Shield at the start of every fight. */
  amount: number;
  /** The shield's own Physical Defense and Qi Resistance: they protect only the shield. */
  physical: number;
  qi: number;
  strength: number;
  bonus?: StatBonus;
}
/** A stat an item adds while worn. */
export interface StatBonus {
  maxLife?: number;
  maxMana?: number;
  speed?: number;
}
/**
 * Armour and head gear: worn defense. Unlike a shield's, it adds to your own
 * Physical Defense and Qi Resistance, which protect your Life.
 */
export interface Wearable {
  name: string;
  price: number;
  physical: number;
  qi: number;
  strength: number;
  bonus?: StatBonus;
}
export type ArmourId = 'silkRobe' | 'lamellarCoat' | 'cloudRobe';
export const armours: Record<ArmourId, Wearable> = {
  // The merchant's two: a light robe for Qi fighters, a heavy coat for blades.
  silkRobe: {
    name: 'Silk robe',
    price: 35,
    physical: 0,
    qi: 3,
    strength: 0,
    bonus: { maxMana: 10 },
  },
  lamellarCoat: {
    name: 'Lamellar coat',
    price: 55,
    physical: 4,
    qi: 1,
    strength: 14,
  },
  // The Silk Hermit's: woven for Qi, little use against a blade.
  cloudRobe: {
    name: 'Cloud-silk robe',
    price: 110,
    physical: 1,
    qi: 6,
    strength: 0,
    bonus: { maxMana: 25 },
  },
};
export type HeadId = 'clothHeadband' | 'silkHeadband' | 'jadeCirclet';
export const headGear: Record<HeadId, Wearable> = {
  clothHeadband: {
    name: 'Cloth headband',
    price: 20,
    physical: 0,
    qi: 0,
    strength: 0,
    bonus: { speed: 2, maxMana: 5 },
  },
  // The Silk Hermit's two.
  silkHeadband: {
    name: 'Silk headband',
    price: 45,
    physical: 0,
    qi: 1,
    strength: 0,
    bonus: { maxMana: 15 },
  },
  jadeCirclet: {
    name: 'Jade circlet',
    price: 120,
    physical: 0,
    qi: 3,
    strength: 0,
    bonus: { maxMana: 20, speed: 1 },
  },
};
export type ShieldId =
  | 'woodenShield'
  | 'buckler'
  | 'compositeShield'
  | 'spiritWard'
  | 'towerShield'
  | 'bronzeMirror'
  | 'ironShield'
  | 'riftAegis'
  | 'jadeShield';
export const shields: Record<ShieldId, Shield> = {
  // The merchant's three: cheap and light, cheap and sturdy, then a big one.
  woodenShield: {
    name: 'Wooden shield',
    price: 15,
    amount: 20,
    physical: 0,
    qi: 2,
    strength: 9,
  },
  buckler: {
    name: 'Iron buckler',
    price: 30,
    amount: 25,
    physical: 6,
    qi: 0,
    strength: 12,
  },
  compositeShield: {
    name: 'Composite shield',
    price: 70,
    amount: 60,
    physical: 2,
    qi: 0,
    strength: 14,
  },
  spiritWard: {
    name: 'Spirit ward',
    price: 110,
    amount: 50,
    physical: 0,
    qi: 12,
    strength: 12,
  },
  towerShield: {
    name: 'Tower shield',
    price: 140,
    amount: 100,
    physical: 6,
    qi: 2,
    strength: 20,
  },
  // Little shield but high defense on both sides: small, quick hits barely
  // mark it, while one big blow breaks it fast.
  bronzeMirror: {
    name: 'Bronze mirror',
    price: 130,
    amount: 40,
    physical: 12,
    qi: 12,
    strength: 15,
  },
  ironShield: {
    name: 'Iron shield',
    price: 0,
    amount: 60,
    physical: 3,
    qi: 1,
    strength: 15,
    bonus: { maxLife: 20 },
  },
  riftAegis: {
    name: 'Rift-glass aegis',
    price: 260,
    amount: 80,
    physical: 3,
    qi: 5,
    strength: 15,
    bonus: { speed: 2 },
  },
  jadeShield: {
    name: 'Jade shield',
    price: 0,
    amount: 90,
    physical: 4,
    qi: 4,
    strength: 15,
    bonus: { maxMana: 30 },
  },
};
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
/** A shield's stats in a few words: shield, defenses, then any bonus. */
export function shieldSummary(id: ShieldId) {
  const d = shields[id],
    b = d.bonus ?? {};
  return [
    `${d.amount} shield`,
    d.physical ? `${d.physical} Physical Defense` : '',
    d.qi ? `${d.qi} Qi Resistance` : '',
    b.maxLife ? `+${b.maxLife} Max Life` : '',
    b.maxMana ? `+${b.maxMana} Max Qi` : '',
    b.speed ? `+${b.speed} Speed` : '',
  ]
    .filter(Boolean)
    .join(' · ');
}
/** Anything that goes in a bag slot or an equipment slot. */
export type ItemId = WeaponId | ShieldId | ArmourId | HeadId;
/** The four equipment slots. */
export type ItemKind = 'weapon' | 'armour' | 'shield' | 'head';
export const ITEM_KINDS: readonly ItemKind[] = [
  'head',
  'weapon',
  'armour',
  'shield',
];
export const isShield = (id: string): id is ShieldId =>
  Object.hasOwn(shields, id);
export const isItem = (id: string): id is ItemId =>
  Object.hasOwn(weapons, id) ||
  Object.hasOwn(shields, id) ||
  Object.hasOwn(armours, id) ||
  Object.hasOwn(headGear, id);
export function itemKind(id: ItemId): ItemKind {
  if (isShield(id)) return 'shield';
  if (Object.hasOwn(armours, id)) return 'armour';
  if (Object.hasOwn(headGear, id)) return 'head';
  return 'weapon';
}
/** An item's stats: a weapon, a shield, or a worn piece. */
function itemData(id: ItemId): Weapon | Shield | Wearable {
  const kind = itemKind(id);
  return kind === 'weapon'
    ? weapons[id as WeaponId]
    : kind === 'shield'
      ? shields[id as ShieldId]
      : kind === 'armour'
        ? armours[id as ArmourId]
        : headGear[id as HeadId];
}
export const itemName = (id: ItemId) =>
  itemKind(id) === 'weapon'
    ? theme.weapons[id as WeaponId]
    : (itemData(id) as Shield | Wearable).name;
export const itemPrice = (id: ItemId) => itemData(id).price;
export const itemStrength = (id: ItemId) => itemData(id).strength;
/** What a shop pays for it: half its price. Boss rewards (price 0) are keepsakes. */
export const sellPrice = (id: ItemId) => Math.floor(itemPrice(id) / 2);
/** Armour or head gear stats in a few words, leaving out zeros. */
export function wearableSummary(d: Wearable) {
  const b = d.bonus ?? {};
  const parts = [
    d.physical ? `${d.physical} Physical Defense` : '',
    d.qi ? `${d.qi} Qi Resistance` : '',
    b.maxLife ? `+${b.maxLife} Max Life` : '',
    b.maxMana ? `+${b.maxMana} Max Qi` : '',
    b.speed ? `+${b.speed} Speed` : '',
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : 'No bonuses';
}
/** Any item's stats in a few words. */
export function itemSummary(id: ItemId) {
  const kind = itemKind(id);
  return kind === 'weapon'
    ? weaponSummary(id as WeaponId)
    : kind === 'shield'
      ? shieldSummary(id as ShieldId)
      : wearableSummary(itemData(id) as Wearable);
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
  weapons: {
    starter: 'Old knife',
    earned: 'Balanced blade',
    swift: 'Dagger',
    tempered: 'Tempered blade',
    focus: 'Channeling blade',
    masterwork: 'Masterwork blade',
    captainSabre: 'Gate captain’s sabre',
    sealCutter: 'Seal-cutter',
    swordsmanBlade: 'Swordsman’s blade',
    oakCudgel: 'Oak cudgel',
    ironMace: 'Iron mace',
    templeMaul: 'Temple maul',
    spiritOrb: 'Spirit orb',
    scholarFan: 'Scholar’s fan',
    shieldbreaker: 'Shieldbreaker',
    willowStaff: 'Willow staff',
  },
};

export type PotionId =
  | 'vigor'
  | 'qi'
  | 'balance'
  | 'vicious'
  | 'fortify'
  | 'cleansing'
  | 'acceleration'
  | 'fiery';
/** What a draught does beyond restoring Life and Qi. */
export type PotionEffect =
  /** The next damaging action deals `VICIOUS_MULTIPLIER`× damage. */
  | 'vicious'
  /** The next `WARD_ATTACKS` enemy attacks lose `WARD_REDUCTION` of their damage. */
  | 'ward'
  /** Clears Burn, Silence and Weaken and blocks them for `CLEANSE_TURNS` turns. */
  | 'cleanse'
  /** Drinking keeps the turn, and one more action follows the next. */
  | 'accelerate'
  /** `FIERY_DAMAGE` to every living enemy. */
  | 'fire';
export interface Potion {
  name: string;
  life: number;
  mana: number;
  charges: number;
  price: number;
  effect?: PotionEffect;
}
/** Draughts, in the order the potion seller lays them out. */
export const potions: Record<PotionId, Potion> = {
  vigor: { name: 'Vigor draught', life: 40, mana: 0, charges: 3, price: 12 },
  qi: { name: 'Qi draught', life: 0, mana: 50, charges: 2, price: 12 },
  balance: {
    name: 'Balance draught',
    life: 30,
    mana: 30,
    charges: 2,
    price: 24,
  },
  vicious: {
    name: 'Vicious draught',
    life: 0,
    mana: 0,
    charges: 2,
    price: 24,
    effect: 'vicious',
  },
  fortify: {
    name: 'Fortifying draught',
    life: 0,
    mana: 0,
    charges: 1,
    price: 24,
    effect: 'ward',
  },
  cleansing: {
    name: 'Cleansing draught',
    life: 0,
    mana: 0,
    charges: 2,
    price: 24,
    effect: 'cleanse',
  },
  acceleration: {
    name: 'Acceleration draught',
    life: 0,
    mana: 0,
    charges: 1,
    price: 40,
    effect: 'accelerate',
  },
  fiery: {
    name: 'Fiery draught',
    life: 0,
    mana: 0,
    charges: 2,
    price: 24,
    effect: 'fire',
  },
};
/** Share of damage a Fortifying ward takes off each warded attack. */
export const WARD_REDUCTION = 0.75;
/** Enemy attacks one Fortifying draught wards. */
export const WARD_ATTACKS = 3;
/** Damage multiplier on the action after a Vicious draught. */
export const VICIOUS_MULTIPLIER = 2;
/** Damage a Fiery draught deals to each enemy, past defense. */
export const FIERY_DAMAGE = 40;
/** Turns of Burn a Fiery draught leaves on each enemy it hits. */
export const FIERY_BURN_TURNS = 3;
/** Turns of your own a Cleansing draught keeps new statuses off. */
export const CLEANSE_TURNS = 2;
/** Food seller's menu, eaten on the spot: mostly Energy, a little Life and Qi. */
export const foods = {
  riceBall: { name: 'Rice ball', energy: 10, life: 4, mana: 2, price: 5 },
  dumplings: {
    name: 'Tea and dumplings',
    energy: 18,
    life: 5,
    mana: 6,
    price: 10,
  },
  noodles: { name: 'Noodle soup', energy: 25, life: 10, mana: 4, price: 16 },
  fish: {
    name: 'Grilled river fish',
    energy: 35,
    life: 14,
    mana: 6,
    price: 24,
  },
  feast: { name: 'Temple feast', energy: 50, life: 20, mana: 10, price: 40 },
} as const;
export type FoodId = keyof typeof foods;
