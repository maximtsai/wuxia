import {
  CRIT_BASE,
  CRIT_CAP,
  CRIT_MULTIPLIER,
  CRIT_PER_SPEED,
  QI_OVERCHARGE,
} from '../../content/balance';
import { encounters, type Skill } from '../../content/phase2';
import { log } from '../log';
import { effectiveSkill, hasSkill } from '../progression';
import type { Player, Session } from '../types';
import { recordCombatEvent } from './events';

export function criticalChance(speed: number) {
  return Math.min(CRIT_CAP, CRIT_BASE + Math.max(0, speed) * CRIT_PER_SPEED);
}

/** Critical damage multiplier, raised by Lethality. */
export function critMultiplier(p: Player) {
  return (
    CRIT_MULTIPLIER +
    (hasSkill(p, 'lethality')
      ? (effectiveSkill(p, 'lethality').percent ?? 0) / 100
      : 0)
  );
}

/**
 * The most Qi you can hold in a fight: gathered past your usual amount, and
 * further still with Sea of Qi.
 */
export const qiLimit = (p: Player) =>
  p.maxMana *
  (hasSkill(p, 'seaOfQi')
    ? Math.max(QI_OVERCHARGE, effectiveSkill(p, 'seaOfQi').power)
    : QI_OVERCHARGE);

export const definition = (s: Session) => encounters[s.battle!.encounterId];

export function fighter(s: Session, id: string) {
  return (
    s.battle!.enemies.find((e) => e.id === id) ??
    (s.battle!.shadow?.id === id ? s.battle!.shadow : undefined)
  );
}

/** Display name for log lines: "You" for the player, otherwise the fighter's name. */
export function nameOf(s: Session, id: string) {
  return id === 'player' ? 'You' : (fighter(s, id)?.name ?? id);
}

export function alive(s: Session, id: string) {
  return id === 'player' ? s.player.life > 0 : (fighter(s, id)?.life ?? 0) > 0;
}

export function recover(s: Session, life: number, mana: number) {
  // Never less than nothing: tea can leave Life over its limit.
  const l = Math.max(0, Math.min(life, s.player.maxLife - s.player.life)),
    m = Math.max(0, Math.min(mana, qiLimit(s.player) - s.player.mana));
  s.player.life += l;
  s.player.mana += m;
  if (l)
    recordCombatEvent(s.battle!, {
      type: 'resource-changed',
      actorId: 'player',
      resource: 'life',
      amount: l,
      source: 'recovery',
    });
  if (m)
    recordCombatEvent(s.battle!, {
      type: 'resource-changed',
      actorId: 'player',
      resource: 'qi',
      amount: m,
      source: 'recovery',
    });
  log(s, `Restored ${l} Life and ${m} Qi.`);
}

export function gainQi(s: Session, amount: number, source: string) {
  const gained = Math.max(
    0,
    Math.min(amount, qiLimit(s.player) - s.player.mana),
  );
  s.player.mana += gained;
  recordCombatEvent(s.battle!, {
    type: 'resource-changed',
    actorId: 'player',
    resource: 'qi',
    amount: gained,
    source,
  });
  log(s, `${source}: restored ${gained} Qi.`);
}

/** Heal restores a flat amount of Life: the skill's power. */
export const healAmount = (skill: Skill) => skill.power;

/** Gather Qi restores a share of your usual Qi: the skill's power, in percent. */
export const gatherAmount = (p: Player, skill: Skill) =>
  Math.floor((p.maxMana * skill.power) / 100);

export function bankExperience(s: Session, amount: number) {
  s.battle!.earned.xp += amount;
  log(s, `+${amount} EXP earned. Collect it when you leave.`);
}
