// @ts-check
/**
 * The game's tuning knobs: numbers a balance pass changes, kept apart from the
 * rules that use them. Plain data a chart or a script can import as it is;
 * `validateBalanceData` checks it as the game loads, and the game reads it
 * through named constants (`BURN_SHARE`, `ENTRY_ENERGY`, ...).
 *
 * Percentages are whole numbers (6 means 6%). Item stats live in `items.js`,
 * skill numbers in `skills.json`. Rules stay in code: the level cap, the 1 Life
 * and 1 Qi a defeat leaves you, the bag's eight slots.
 */

/** How a character grows with level. */
export const leveling = {
  /** EXP needed to leave a level: this × the level. */
  expPerLevel: 50,
  /** Max Life and max Qi gained per level after the first. */
  lifePerLevel: 5,
  qiPerLevel: 1,
  /** Every `milestoneLevels` levels, Strength and Speed each rise by this. */
  milestoneLevels: 5,
  statsPerMilestone: 2,
  /** Skill Points: this many per level after the first... */
  skillPointsPerLevel: 1,
  /** ...plus this many at each milestone. */
  skillPointsPerMilestone: 1,
  /** Max Energy at level 1, and gained per level after it. */
  baseEnergy: 50,
  energyPerLevel: 3,
};

/** Fights: critical hits and status effects. */
export const combat = {
  /** Critical chance: base %, plus this % per point of Speed, up to the cap. */
  critBasePercent: 5,
  critPercentPerSpeed: 0.5,
  critCapPercent: 40,
  /** A critical hit deals this × damage. */
  critMultiplier: 1.5,
  /** Burn takes this % of max Life at the end of each of the burned fighter's turns. */
  burnPercent: 6,
  /** A Weakened fighter deals this % less damage. */
  weakenPercent: 25,
  /** A Vulnerable fighter takes this % more damage, after defense. */
  vulnerablePercent: 50,
  /**
   * Turns a status lasts when whatever applies it names none (a move's
   * `statusTurns`, a technique's `turns`). Counted at the end of each of the
   * affected fighter's own turns.
   */
  statusTurns: 2,
  /** Qi a basic attack gives back. */
  basicAttackQiGain: 20,
  /** In a fight Qi can be gathered up to this × your Qi; the rest is lost when the fight ends. */
  qiOvercharge: 2,
};

/** What draught effects do (see `effect` in `items.js`). */
export const draughtEffects = {
  /** Vicious: the next damaging action deals this × damage. */
  viciousMultiplier: 2,
  /** Fortifying: the next `wardAttacks` enemy attacks lose this % of their damage. */
  wardPercent: 75,
  wardAttacks: 3,
  /** Fiery: this much damage to every enemy, past defense, and this many turns of Burn. */
  fieryDamage: 40,
  fieryBurnTurns: 3,
  /** Cleansing: turns of your own that new statuses are kept off. */
  cleanseTurns: 2,
};

/** Gold, Energy and rewards outside fights. */
export const economy = {
  /** Energy a fight costs to enter (training has its own cost). */
  entryEnergy: 20,
  /** EXP and gold a campaign stage pays: per suggested level, plus a base. */
  stageExpPerLevel: 50,
  stageGoldBase: 12,
  stageGoldPerLevel: 5,
  /** A shop pays this % of an item's price when you sell it. */
  sellPercent: 50,
  /** The Keeper's fee for full Life and Qi (waived when you cannot pay). */
  fullRecoveryPrice: 5,
  /** A cup of the Tea Lady's tea, and the Life and the Qi it adds to the next fight. */
  teaPrice: 8,
  teaBonus: 5,
  teaQiBonus: 10,
  /** Human Gateway seals broken before the guard's errand, and what it pays. */
  errandFromSeals: 10,
  errandReward: 60,
  /** What the Library pays for each parcel from the merchant. */
  deliveryPay: 35,
};

/** Walking about the temple. */
export const movement = {
  /** At 1 Life you limp along at this % of your usual pace. */
  woundedPacePercent: 60,
};
