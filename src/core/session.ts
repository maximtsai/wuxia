import { ENTRY_ENERGY, WOUNDED_PACE } from '../content/balance';
import { newWorld } from '../content/world';
import { syncStats } from './progression';
import { newTreeProgress } from './tree/allocation';
import type { Player, Session } from './types';

export type { Player, Session, Battle, Bottle } from './types';
export { ENTRY_ENERGY, WOUNDED_PACE };

export { criticalChance, critMultiplier } from './combat/state';
export {
  copyPlayer,
  entryReason,
  beginBattle,
  nextSeal,
  retryPrepared,
  returnToRoom,
} from './combat/lifecycle';
export {
  quickDraughtReady,
  slottedBottle,
  potionDescription,
} from './combat/potions';
export {
  type ActionInfo,
  actionInfo,
  unavailable,
  act,
} from './combat/playerActions';
export { enemyAct } from './combat/enemyActions';
export {
  equip,
  eatReason,
  eat,
  recoveryPrice,
  restReason,
  rest,
  buyPotion,
  equipPotion,
  unequipPotion,
  swapPotionSlots,
} from './services';
export { walkSpeed, move } from './movement';

export function newSession(): Session {
  const p: Player = {
    life: 75,
    mana: 30,
    energy: 50,
    maxLife: 75,
    maxMana: 30,
    maxEnergy: 50,
    classId: null,
    level: 1,
    weapon: 'starter',
    armour: null,
    shield: null,
    head: null,
    bag: [],
    gold: 0,
    xp: 0,
    wins: 0,
    strength: 15,
    speed: 15,
    // Bottles come with the class (see `selectClass`).
    bottles: [],
    potionSlots: [null, null],
    tree: newTreeProgress(),
  };
  return {
    world: newWorld(),
    player: p,
    battle: null,
    levelUp: null,
    encounterResult: null,
    position: { x: 580, y: 590 },
    log: [
      `Choose a class. Walking is free. Gate fights cost ${ENTRY_ENERGY} Energy.`,
    ],
  };
}

export function normalizePlayer(p: Player) {
  syncStats(p);
  p.life = Math.min(p.life, p.maxLife);
  p.mana = Math.min(p.mana, p.maxMana);
  p.energy = Math.min(p.energy, p.maxEnergy);
}
