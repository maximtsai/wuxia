// @ts-check
/**
 * Every item's stats, in one place: plain data a chart or a script can import
 * as it is (`import { weapons } from './src/content/data/items.js'`), and the
 * game reads through `content/catalog.ts`. Every field is written out, zeros
 * included, so each section is a table with the same columns on every row.
 * Ids (the keys) are what saves and code refer to; names and numbers can
 * change freely. `npm run items` prints these tables; `npm run items -- --csv
 * <file>` writes them as one spreadsheet.
 *
 * Shared columns: `price` in gold (0 is never sold: boss rewards and gifts,
 * which are also keepsakes that cannot be sold back) and the `strength`
 * needed to use it. Scaling comes in steps of 10%. Higher tier items are
 * generally less cost efficient: stronger items cost more gold per point of
 * stat (`npm run items:report` flags items off that trend).
 */

/**
 * @typedef {object} Weapon
 * @property {string} name
 * @property {number} price
 * @property {number} strength
 * @property {number} physical Flat damage added to every physical attack.
 * @property {number} qi Flat damage added to every Qi attack.
 * @property {number} physicalScaling % added to the total damage of physical attacks.
 * @property {number} qiScaling % added to the total damage of Qi attacks.
 * @property {number} shieldBreak % more physical damage dealt to an enemy's shield.
 */
/**
 * Worn stats shared by shields, armour and head gear. A shield's defenses
 * protect only the shield; armour and head gear add to your own, which
 * protect your Life. The last three are bonuses while worn.
 * @typedef {object} Wearable
 * @property {string} name
 * @property {number} price
 * @property {number} strength
 * @property {number} physicalDefense
 * @property {number} qiResistance
 * @property {number} maxLife
 * @property {number} maxMana Max Qi.
 * @property {number} speed
 */
/**
 * @typedef {Wearable & { shield: number }} Shield `shield`: shield at the start of every fight.
 */
/**
 * @typedef {'vicious' | 'ward' | 'cleanse' | 'accelerate' | 'fire'} PotionEffect
 */
/**
 * @typedef {object} Draught
 * @property {string} name
 * @property {number} price
 * @property {number} charges Drinks per bottle, refilled after each fight.
 * @property {number} life Life restored per drink.
 * @property {number} mana Qi restored per drink.
 * @property {PotionEffect | null} effect What it does beyond restoring (content/catalog.ts).
 */
/**
 * Eaten on the spot at the food seller.
 * @typedef {object} Food
 * @property {string} name
 * @property {number} price
 * @property {number} energy
 * @property {number} life
 * @property {number} mana Qi restored.
 */

/** Weapons. Sharp, thin ones: high damage, low scaling; blunt ones the reverse. */
export const weapons = /** @satisfies {Record<string, Weapon>} */ ({
  // Everyone starts with it; never stocked, so its price is only what it sells for.
  starter: {
    name: 'Old knife',
    price: 4,
    strength: 0,
    physical: 3,
    qi: 0,
    physicalScaling: 0,
    qiScaling: 0,
    shieldBreak: 0,
  },
  earned: {
    name: 'Balanced blade',
    price: 60,
    strength: 12,
    physical: 7,
    qi: 5,
    physicalScaling: 0,
    qiScaling: 0,
    shieldBreak: 0,
  },
  swift: {
    name: 'Dagger',
    price: 30,
    strength: 0,
    physical: 8,
    qi: 0,
    physicalScaling: 0,
    qiScaling: 0,
    shieldBreak: 0,
  },
  // Mid tier (the Master Forge) runs from about 110 gold up to the Tempered
  // blade at 400; the top tier (the Rift) sits above it.
  tempered: {
    name: 'Tempered blade',
    price: 400,
    strength: 22,
    physical: 24,
    qi: 0,
    physicalScaling: 10,
    qiScaling: 0,
    shieldBreak: 0,
  },
  focus: {
    name: 'Channeling blade',
    price: 220,
    strength: 0,
    physical: 6,
    qi: 16,
    physicalScaling: 0,
    qiScaling: 10,
    shieldBreak: 0,
  },
  masterwork: {
    name: 'Masterwork blade',
    price: 650,
    strength: 20,
    physical: 32,
    qi: 16,
    physicalScaling: 20,
    qiScaling: 20,
    shieldBreak: 0,
  },
  // Boss rewards and the Resting Swordsman's gift: never sold, keepsakes.
  captainSabre: {
    name: 'Gate captain’s sabre',
    price: 0,
    strength: 0,
    physical: 11,
    qi: 0,
    physicalScaling: 0,
    qiScaling: 0,
    shieldBreak: 0,
  },
  sealCutter: {
    name: 'Seal-cutter',
    price: 0,
    strength: 15,
    physical: 20,
    qi: 0,
    physicalScaling: 0,
    qiScaling: 0,
    shieldBreak: 0,
  },
  // Better than the Seal-cutter on every count and needs no Strength; the
  // Masterwork blade still beats it, so the shop's best stays worth buying.
  swordsmanBlade: {
    name: 'Swordsman’s blade',
    price: 0,
    strength: 0,
    physical: 20,
    qi: 4,
    physicalScaling: 10,
    qiScaling: 0,
    shieldBreak: 0,
  },
  // Blunt weapons: little damage of their own, high scaling. One per shop.
  oakCudgel: {
    name: 'Oak cudgel',
    price: 40,
    strength: 13,
    physical: 3,
    qi: 3,
    physicalScaling: 20,
    qiScaling: 0,
    shieldBreak: 0,
  },
  ironMace: {
    name: 'Iron mace',
    price: 300,
    strength: 18,
    physical: 10,
    qi: 0,
    physicalScaling: 30,
    qiScaling: 0,
    shieldBreak: 0,
  },
  templeMaul: {
    name: 'Temple maul',
    price: 600,
    strength: 24,
    physical: 14,
    qi: 0,
    physicalScaling: 60,
    qiScaling: 0,
    shieldBreak: 0,
  },
  // An orb: little Qi damage of its own, high Qi scaling.
  spiritOrb: {
    name: 'Spirit orb',
    price: 260,
    strength: 0,
    physical: 0,
    qi: 5,
    physicalScaling: 0,
    qiScaling: 40,
    shieldBreak: 0,
  },
  // The Silk Hermit's staff: blunt willow, scaling on both kinds of attack.
  willowStaff: {
    name: 'Willow staff',
    price: 110,
    strength: 0,
    physical: 6,
    qi: 5,
    physicalScaling: 10,
    qiScaling: 20,
    shieldBreak: 0,
  },
  // A sharp Qi weapon, high Qi damage and modest scaling: the orb's opposite.
  talismanBrush: {
    name: 'Talisman brush',
    price: 180,
    strength: 0,
    physical: 0,
    qi: 14,
    physicalScaling: 0,
    qiScaling: 10,
    shieldBreak: 0,
  },
  // A splitting axe made to open guards: its physical hits do half again as
  // much damage to shields.
  shieldbreaker: {
    name: 'Shieldbreaker',
    price: 150,
    strength: 16,
    physical: 12,
    qi: 0,
    physicalScaling: 10,
    qiScaling: 0,
    shieldBreak: 50,
  },
  // The merchant's Qi weapon: thin, sharp ribs, Qi damage and no scaling.
  scholarFan: {
    name: 'Scholar’s fan',
    price: 45,
    strength: 0,
    physical: 2,
    qi: 7,
    physicalScaling: 0,
    qiScaling: 0,
    shieldBreak: 0,
  },
});

/** Shields. */
export const shields = /** @satisfies {Record<string, Shield>} */ ({
  // The merchant's three: cheap and light, cheap and sturdy, then a big one.
  woodenShield: {
    name: 'Wooden shield',
    price: 15,
    strength: 9,
    shield: 20,
    physicalDefense: 0,
    qiResistance: 2,
    maxLife: 0,
    maxMana: 0,
    speed: 0,
  },
  buckler: {
    name: 'Iron buckler',
    price: 30,
    strength: 12,
    shield: 25,
    physicalDefense: 5,
    qiResistance: 0,
    maxLife: 0,
    maxMana: 0,
    speed: 0,
  },
  compositeShield: {
    name: 'Composite shield',
    price: 70,
    strength: 14,
    shield: 60,
    physicalDefense: 2,
    qiResistance: 0,
    maxLife: 0,
    maxMana: 0,
    speed: 0,
  },
  spiritWard: {
    name: 'Spirit ward',
    price: 110,
    strength: 12,
    shield: 50,
    physicalDefense: 0,
    qiResistance: 10,
    maxLife: 0,
    maxMana: 0,
    speed: 0,
  },
  towerShield: {
    name: 'Tower shield',
    price: 140,
    strength: 20,
    shield: 100,
    physicalDefense: 5,
    qiResistance: 2,
    maxLife: 0,
    maxMana: 0,
    speed: 0,
  },
  // Little shield but high defense on both sides: small, quick hits barely
  // mark it, while one big blow breaks it fast.
  bronzeMirror: {
    name: 'Bronze mirror',
    price: 130,
    strength: 15,
    shield: 40,
    physicalDefense: 10,
    qiResistance: 10,
    maxLife: 0,
    maxMana: 0,
    speed: 0,
  },
  // The Silk Hermit's second ward: thin, but it feeds your Qi.
  silkVeil: {
    name: 'Mirror-silk veil',
    price: 130,
    strength: 10,
    shield: 40,
    physicalDefense: 0,
    qiResistance: 7,
    maxLife: 0,
    maxMana: 15,
    speed: 0,
  },
  ironShield: {
    name: 'Iron shield',
    price: 0,
    strength: 15,
    shield: 60,
    physicalDefense: 3,
    qiResistance: 1,
    maxLife: 20,
    maxMana: 0,
    speed: 0,
  },
  // The Rift's shield: the most shield of any for sale, both defenses, Speed.
  riftAegis: {
    name: 'Rift-glass aegis',
    price: 260,
    strength: 15,
    shield: 120,
    physicalDefense: 6,
    qiResistance: 6,
    maxLife: 0,
    maxMana: 0,
    speed: 3,
  },
  jadeShield: {
    name: 'Jade shield',
    price: 0,
    strength: 15,
    shield: 90,
    physicalDefense: 4,
    qiResistance: 4,
    maxLife: 0,
    maxMana: 30,
    speed: 0,
  },
});

/** Body armour. */
export const armour = /** @satisfies {Record<string, Wearable>} */ ({
  // The merchant's two: a light robe for Qi fighters, a heavy coat for blades.
  silkRobe: {
    name: 'Silk robe',
    price: 35,
    strength: 0,
    physicalDefense: 0,
    qiResistance: 3,
    maxLife: 0,
    maxMana: 10,
    speed: 0,
  },
  lamellarCoat: {
    name: 'Lamellar coat',
    price: 55,
    strength: 14,
    physicalDefense: 4,
    qiResistance: 1,
    maxLife: 0,
    maxMana: 0,
    speed: 0,
  },
  // The Silk Hermit's two: woven for Qi; light and quick.
  cloudRobe: {
    name: 'Cloud-silk robe',
    price: 110,
    strength: 0,
    physicalDefense: 1,
    qiResistance: 5,
    maxLife: 0,
    maxMana: 25,
    speed: 0,
  },
  craneMantle: {
    name: 'Crane-feather mantle',
    price: 140,
    strength: 0,
    physicalDefense: 2,
    qiResistance: 4,
    maxLife: 0,
    maxMana: 0,
    speed: 2,
  },
});

/** Head gear. */
export const headGear = /** @satisfies {Record<string, Wearable>} */ ({
  clothHeadband: {
    name: 'Cloth headband',
    price: 20,
    strength: 0,
    physicalDefense: 0,
    qiResistance: 0,
    maxLife: 0,
    maxMana: 5,
    speed: 2,
  },
  silkHeadband: {
    name: 'Silk headband',
    price: 45,
    strength: 0,
    physicalDefense: 0,
    qiResistance: 1,
    maxLife: 0,
    maxMana: 15,
    speed: 0,
  },
  jadeCirclet: {
    name: 'Jade circlet',
    price: 120,
    strength: 0,
    physicalDefense: 0,
    qiResistance: 3,
    maxLife: 0,
    maxMana: 20,
    speed: 1,
  },
});

/** Draughts, in the order the potion seller lays them out. */
export const draughts = /** @satisfies {Record<string, Draught>} */ ({
  vigor: {
    name: 'Vigor draught',
    price: 12,
    charges: 3,
    life: 40,
    effect: null,
    mana: 0,
  },
  qi: {
    name: 'Qi draught',
    price: 12,
    charges: 2,
    life: 0,
    effect: null,
    mana: 50,
  },
  balance: {
    name: 'Balance draught',
    price: 24,
    charges: 2,
    life: 30,
    effect: null,
    mana: 30,
  },
  vicious: {
    name: 'Vicious draught',
    price: 24,
    charges: 2,
    life: 0,
    effect: 'vicious',
    mana: 0,
  },
  fortify: {
    name: 'Fortifying draught',
    price: 24,
    charges: 1,
    life: 0,
    effect: 'ward',
    mana: 0,
  },
  cleansing: {
    name: 'Cleansing draught',
    price: 24,
    charges: 2,
    life: 0,
    effect: 'cleanse',
    mana: 0,
  },
  acceleration: {
    name: 'Acceleration draught',
    price: 40,
    charges: 1,
    life: 0,
    effect: 'accelerate',
    mana: 0,
  },
  fiery: {
    name: 'Fiery draught',
    price: 24,
    charges: 2,
    life: 0,
    effect: 'fire',
    mana: 0,
  },
});

/** The food seller's menu. */
export const food = /** @satisfies {Record<string, Food>} */ ({
  riceBall: {
    name: 'Rice ball',
    price: 5,
    energy: 10,
    life: 4,
    mana: 2,
  },
  dumplings: {
    name: 'Tea and dumplings',
    price: 10,
    energy: 18,
    life: 5,
    mana: 6,
  },
  noodles: {
    name: 'Noodle soup',
    price: 16,
    energy: 25,
    life: 10,
    mana: 4,
  },
  fish: {
    name: 'Grilled river fish',
    price: 24,
    energy: 35,
    life: 14,
    mana: 6,
  },
  feast: {
    name: 'Temple feast',
    price: 40,
    energy: 50,
    life: 20,
    mana: 10,
  },
});

/** What each equipment seller sells, by the seller's id, in shelf order: weapons, shields, armour, then head gear. */
export const shops = /** @satisfies {Record<string, string[]>} */ ({
  merchant: [
    'earned',
    'scholarFan',
    'oakCudgel',
    'swift',
    'woodenShield',
    'buckler',
    'compositeShield',
    'silkRobe',
    'lamellarCoat',
    'clothHeadband',
  ],
  smith: [
    'tempered',
    'focus',
    'ironMace',
    'shieldbreaker',
    'towerShield',
    'bronzeMirror',
  ],
  hermit: [
    'willowStaff',
    'talismanBrush',
    'spiritOrb',
    'spiritWard',
    'silkVeil',
    'cloudRobe',
    'craneMantle',
    'silkHeadband',
    'jadeCirclet',
  ],
  masterwork: ['masterwork', 'templeMaul', 'riftAegis'],
});
