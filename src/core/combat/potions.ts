import {
  CLEANSE_TURNS,
  FIERY_BURN_TURNS,
  FIERY_DAMAGE,
  potions,
  VICIOUS_MULTIPLIER,
  WARD_ATTACKS,
  WARD_REDUCTION,
  type PotionId,
} from '../../content/catalog';
import { log } from '../log';
import { hasTreeFlag } from '../tree/effects';
import type { Player, Session } from '../types';
import { hit, status } from './effects';
import { recover } from './state';
import { settlement } from './turns';

export function quickDraughtReady(s: Session) {
  const b = s.battle;
  return (
    !!b && !b.quickDraughtUsed && hasTreeFlag(s.player.tree, 'quick-draught')
  );
}

export function slottedBottle(p: Player, slot: number) {
  return p.bottles.find((b) => b.id === p.potionSlots[slot]);
}

export function potionDescription(type: PotionId) {
  const d = potions[type],
    restores = [d.life ? `${d.life} Life` : '', d.mana ? `${d.mana} Qi` : '']
      .filter(Boolean)
      .join(' and ');
  return [
    restores ? `Recover ${restores}` : '',
    d.effect === 'ward'
      ? `Next ${WARD_ATTACKS} enemy attacks deal ${WARD_REDUCTION * 100}% less damage`
      : '',
    d.effect === 'vicious'
      ? `Next attack deals ${VICIOUS_MULTIPLIER}× damage`
      : '',
    d.effect === 'cleanse'
      ? `Clears Burn, Silence, Weaken and Vulnerable and blocks them for ${CLEANSE_TURNS} turns`
      : '',
    d.effect === 'accelerate'
      ? 'Does not use your turn, and you act twice before the enemies'
      : '',
    d.effect === 'fire'
      ? `Deals ${FIERY_DAMAGE} damage to all enemies and Burns them for ${FIERY_BURN_TURNS} turns`
      : '',
  ]
    .filter(Boolean)
    .join('. ');
}

/**
 * Resolves drinking from potion slot 0 or 1. Returns true when Quick Draught
 * keeps the player's turn (so the caller should skip `finishTurn`).
 */
export function usePotion(s: Session, slot: 0 | 1): boolean {
  const b = s.battle!,
    p = s.player,
    bottle = slottedBottle(p, slot)!,
    d = potions[bottle.type],
    quick = quickDraughtReady(s);
  bottle.charges--;
  log(
    s,
    `${d.name}: spent 1 charge${quick || d.effect === 'accelerate' ? '' : ', 1 turn'}.`,
  );
  if (d.life || d.mana) recover(s, d.life, d.mana);
  if (d.effect === 'ward') b.ward = WARD_ATTACKS;
  if (d.effect === 'vicious') b.vicious = true;
  if (d.effect === 'cleanse') {
    b.statuses = [];
    // Counted down at the end of each of your turns, this one included.
    b.cleansed = CLEANSE_TURNS + Number(!quick);
    log(s, 'Cleansed: Burn, Silence, Weaken and Vulnerable are gone.');
  }
  // The drink's own turn and one more come back before the enemies act.
  if (d.effect === 'accelerate')
    b.extraTurns = quick ? Math.max(1, b.extraTurns) : 2;
  // Fire through every enemy, past defense (shields still soak it), and
  // it keeps burning.
  if (d.effect === 'fire')
    for (const e of b.enemies) {
      if (e.life <= 0) continue;
      hit(s, e.id, FIERY_DAMAGE, 'magic', 0, false, false, true);
      if (e.life > 0) status(s, e.id, 'burn', 0, FIERY_BURN_TURNS);
    }
  if (quick) {
    b.quickDraughtUsed = true;
    b.token++;
    log(s, 'Quick Draught: your turn continues.');
    settlement(s);
    return true;
  }
  return false;
}
