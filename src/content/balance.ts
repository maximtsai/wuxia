/**
 * Tuning numbers from `data/balance.js`, checked as the game loads and named
 * for the rules that use them. Percentages there are whole numbers; here they
 * are shares (0.06 for 6%).
 */
import * as balance from './data/balance.js';
import { validateBalanceData } from './schema';

{
  const issues = validateBalanceData(balance);
  if (issues.length)
    throw new Error(
      'Invalid balance content: ' + issues.map((i) => i.message).join('; '),
    );
}

const { leveling, combat, draughtEffects, economy, movement } = balance;
export { leveling };

// Combat.
export const CRIT_BASE = combat.critBasePercent / 100;
export const CRIT_PER_SPEED = combat.critPercentPerSpeed / 100;
export const CRIT_CAP = combat.critCapPercent / 100;
export const CRIT_MULTIPLIER = combat.critMultiplier;
/** Share of max Life Burn takes at the end of each of the burned fighter's turns. */
export const BURN_SHARE = combat.burnPercent / 100;
/** Damage a Weakened fighter still deals. */
export const WEAKEN_FACTOR = 1 - combat.weakenPercent / 100;
/** Turns a status lasts when its source names none. */
export const STATUS_TURNS = combat.statusTurns;
/** Damage a Vulnerable fighter takes, × what got past its defense. */
export const VULNERABLE_FACTOR = 1 + combat.vulnerablePercent / 100;
export const BASIC_ATTACK_QI_GAIN = combat.basicAttackQiGain;
/** In a fight, Qi gathers up to this × the player's Qi. */
export const QI_OVERCHARGE = combat.qiOvercharge;

// Draughts.
/** Damage multiplier on the action after a Vicious draught. */
export const VICIOUS_MULTIPLIER = draughtEffects.viciousMultiplier;
/** Share of damage a Fortifying ward takes off each warded attack. */
export const WARD_REDUCTION = draughtEffects.wardPercent / 100;
/** Enemy attacks one Fortifying draught wards. */
export const WARD_ATTACKS = draughtEffects.wardAttacks;
/** Damage a Fiery draught deals to each enemy, past defense. */
export const FIERY_DAMAGE = draughtEffects.fieryDamage;
/** Turns of Burn a Fiery draught leaves on each enemy it hits. */
export const FIERY_BURN_TURNS = draughtEffects.fieryBurnTurns;
/** Turns of your own a Cleansing draught keeps new statuses off. */
export const CLEANSE_TURNS = draughtEffects.cleanseTurns;

// Economy.
/** Energy a fight costs to enter (training has its own cost). */
export const ENTRY_ENERGY = economy.entryEnergy;
export const STAGE_EXP_PER_LEVEL = economy.stageExpPerLevel;
export const STAGE_GOLD_BASE = economy.stageGoldBase;
export const STAGE_GOLD_PER_LEVEL = economy.stageGoldPerLevel;
/** Share of its price a shop pays for an item you sell. */
export const SELL_SHARE = economy.sellPercent / 100;
/** Flat fee for full Life/Qi recovery; waived when unaffordable. */
export const FULL_RECOVERY_PRICE = economy.fullRecoveryPrice;
/** A cup of the Tea Lady's tea, and what it adds to Life and to Qi at the
 * start of the next fight, over the usual limit. */
export const TEA_PRICE = economy.teaPrice;
export const TEA_BONUS = economy.teaBonus;
export const TEA_QI_BONUS = economy.teaQiBonus;
/** Human Gateway seals broken before the guard asks, and what he pays. */
export const ERRAND_FROM_SEALS = economy.errandFromSeals;
export const ERRAND_REWARD = economy.errandReward;
/** What the Library pays for each parcel. */
export const DELIVERY_PAY = economy.deliveryPay;

// Movement.
/** At 1 Life (as after a defeat) you limp along at this share of your pace. */
export const WOUNDED_PACE = movement.woundedPacePercent / 100;
