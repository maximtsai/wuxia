import { ENTRY_ENERGY } from '../../content/balance';
import { potions, shields } from '../../content/catalog';
import { encounters } from '../../content/phase2';
import { TEA_QI_BONUS } from '../../content/balance';
import { portals, portalStage, TEA_BONUS } from '../../content/world';
import { t } from '../../text';
import { log } from '../log';
import {
  addExperience,
  earnedSkillPoints,
  effectiveSpeed,
  giveItem,
  owns,
} from '../progression';
import { copyTreeProgress } from '../tree/allocation';
import type { Battle, Player, Session } from '../types';
import { campaignReason, completeStage } from '../world';
import { recordCombatEvent } from './events';
import { setIntents } from './intents';
import { alive, definition } from './state';
import { createOpeningOrder, livingCycle } from './turnOrder';
import { activate } from './turns';

export const copyPlayer = (p: Player): Player => ({
  ...p,
  bag: [...p.bag],
  bottles: p.bottles.map((b) => ({ ...b })),
  potionSlots: [...p.potionSlots],
  tree: copyTreeProgress(p.tree),
});

function newBattle(
  s: Session,
  id: string,
  preparation: Player | null,
  token = 0,
) {
  s.levelUp = null;
  s.encounterResult = null;
  const d = encounters[id];
  const b: Battle = {
    encounterId: id,
    preparation,
    enemies: d.enemies.map((e, i) => ({
      ...e,
      id: `enemy${i}`,
      maxLife: e.life,
      maxShield: e.shield,
      statuses: [],
      step: 0,
      stacks: {},
      used: [],
      baseDamage: e.damage,
      baseDefense: e.defense,
      buffs: {},
    })),
    shadow: null,
    turn: 'player',
    openingOrder: [],
    queue: [],
    actor: 'player',
    round: 1,
    token,
    ward: 0,
    vicious: false,
    cleansed: 0,
    extraTurns: 0,
    quickDraughtUsed: false,
    playerShield: s.player.shield ? shields[s.player.shield].shield : 0,
    statuses: [],
    intents: {},
    selectedTarget: 'enemy0',
    eventSequence: 0,
    events: [],
    usesSpent: {},
    cooldowns: {},
    buffs: {},
    playerActions: 0,
    earned: { gold: 0, xp: 0, items: [], cleared: false },
  };
  s.battle = b;
  b.openingOrder = createOpeningOrder(effectiveSpeed(s.player), b.enemies);
  b.queue = livingCycle(b.openingOrder, (actorId) => alive(s, actorId));
  recordCombatEvent(b, {
    type: 'battle-started',
    encounterId: id,
    openingOrder: [...b.openingOrder],
  });
  setIntents(s);
  activate(s);
  s.log = [
    d.training
      ? 'Training: each hit costs Energy. Collect earned EXP when you leave.'
      : `Encounter entry: ${ENTRY_ENERGY} Energy.`,
    b.actor === 'player'
      ? 'You act first.'
      : `${b.enemies.find((e) => e.id === b.actor)?.name ?? 'The enemy'} acts first.`,
  ];
}

export function entryReason(s: Session, id = 'practice') {
  const d = encounters[id];
  const gate = campaignReason(s, id);
  if (gate) return gate;
  return !d
    ? 'Unknown encounter'
    : s.battle
      ? 'Already in combat'
      : !s.player.classId
        ? 'Choose a class first'
        : s.player.life <= 0
          ? 'Recover Life first'
          : s.player.energy < (d.training?.cost ?? ENTRY_ENERGY)
            ? t('refuse.energy', { energy: d.training?.cost ?? ENTRY_ENERGY })
            : null;
}

export function beginBattle(s: Session, id = 'practice') {
  if (entryReason(s, id)) return false;
  if (!encounters[id].training) s.player.energy -= ENTRY_ENERGY;
  // A cup of the Tea Lady's tea: a little Life and Qi over the usual limit,
  // for this fight. Practice does not use it up.
  if (!encounters[id].training && s.world.tea) {
    s.world.tea = false;
    s.player.life += TEA_BONUS;
    s.player.mana += TEA_QI_BONUS;
  }
  newBattle(s, id, encounters[id].training ? null : copyPlayer(s.player));
  return true;
}

export function retryPrepared(s: Session, token: number) {
  const b = s.battle;
  if (!b?.preparation || b.turn !== 'defeat' || b.token !== token) return false;
  Object.assign(s.player, copyPlayer(b.preparation));
  newBattle(s, b.encounterId, b.preparation, b.token + 1);
  s.log[0] = 'Retry prepared. No extra Energy spent.';
  return true;
}

function nextPortalStage(id: string) {
  const stage = portalStage(id);
  return stage && stage.stage < portals[stage.portal].count
    ? `${stage.portal}-${stage.stage + 1}`
    : null;
}

/** The next unsealed stage once the current victory is collected. */
export function nextSeal(s: Session) {
  const battle = s.battle;
  return battle?.turn === 'victory' && battle.earned.cleared
    ? nextPortalStage(battle.encounterId)
    : null;
}

export function returnToRoom(s: Session) {
  if (!s.battle || s.battle.turn === 'enemy' || s.battle.turn === 'shadow')
    return false;
  const b = s.battle,
    xp = b.earned.xp,
    p = s.player,
    before = { ...p },
    pointsBefore = earnedSkillPoints(p);
  const training = !!definition(s).training;
  const won = b.turn === 'victory' && !training;
  const gold = won ? b.earned.gold : 0;
  const items = won ? b.earned.items.filter((id) => !owns(p, id)) : [];
  p.gold += gold;
  for (const id of items) giveItem(p, id);
  if (won) p.wins++;
  const cleared = won && completeStage(s, b.encounterId);
  const stage = portalStage(b.encounterId);
  s.encounterResult = {
    encounterId: b.encounterId,
    outcome:
      b.turn === 'victory' || b.turn === 'defeat' || b.turn === 'finished'
        ? b.turn
        : 'retreat',
    xp,
    gold,
    items: [...items],
    cleared,
    nextStage: cleared ? nextPortalStage(b.encounterId) : null,
    templeUnlocked:
      !!cleared &&
      stage?.portal === 'human' &&
      stage.stage === portals.human.count,
  };
  // Qi gathered past your usual amount does not leave the fight with you.
  p.mana = Math.min(p.mana, p.maxMana);
  // Defeat throws you out of the gate barely standing; a level-up below
  // still restores you.
  if (b.turn === 'defeat') {
    p.life = Math.min(p.maxLife, 1);
    p.mana = Math.min(p.maxMana, 1);
    log(s, 'You stagger out of the gate with 1 Life and 1 Qi.');
  }
  const levels = xp > 0 ? addExperience(p, xp) : 0;
  // Bottle charges reset at the return to peace, never during combat or training.
  if (!training) {
    p.bottles.forEach((bottle) => {
      bottle.charges = potions[bottle.type].charges;
    });
    log(s, 'Potions refilled.');
  }
  // Stop every encounter-only effect, including references still held by presentation.
  b.statuses = [];
  b.ward = b.playerShield = b.cleansed = b.extraTurns = 0;
  b.vicious = false;
  delete b.borrowedForceTarget;
  b.shadow = null;
  b.usesSpent = {};
  b.cooldowns = {};
  b.buffs = {};
  b.playerActions = 0;
  b.intents = {};
  b.events = [];
  b.enemies.forEach((e, i) => {
    e.statuses = [];
    e.stacks = {};
    e.buffs = {};
    e.used = [];
    e.shield = 0;
    e.damage = e.baseDamage ?? e.damage;
    e.defense = encounters[b.encounterId].enemies[i].defense;
  });
  s.battle = null;
  s.levelUp =
    levels > 0
      ? {
          previousLevel: before.level,
          level: p.level,
          xp,
          skillPoints: earnedSkillPoints(p) - pointsBefore,
          gains: {
            life: p.maxLife - before.maxLife,
            qi: p.maxMana - before.maxMana,
            energy: p.maxEnergy - before.maxEnergy,
            strength: p.strength - before.strength,
            speed: p.speed - before.speed,
          },
        }
      : null;
  if (xp > 0)
    log(
      s,
      `Collected ${xp} EXP.${levels ? ` Reached level ${p.level}. Life, Qi and Energy restored.` : ''}`,
    );
  if (gold > 0) log(s, `Collected ${gold} gold.`);
  if (cleared) log(s, 'Stage cleared. New routes are available in the temple.');
  return true;
}
