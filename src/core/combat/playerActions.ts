import { potions, VICIOUS_MULTIPLIER } from '../../content/catalog';
import {
  skills,
  type CombatAction,
  type Skill,
  type SkillId,
} from '../../content/phase2';
import { t } from '../../text';
import { log } from '../log';
import { effectiveSkill, effectiveSpeed, hasSkill } from '../progression';
import type { Session } from '../types';
import {
  BASIC_ATTACK_QI_GAIN,
  basicAttack,
  calculateActionPower,
  WEAKEN_FACTOR,
} from './actions';
import { hit, status } from './effects';
import { recordCombatEvent } from './events';
import {
  potionDescription,
  quickDraughtReady,
  slottedBottle,
  usePotion,
} from './potions';
import {
  bankExperience,
  critMultiplier,
  criticalChance,
  definition,
  gainQi,
  gatherAmount,
  healAmount,
  nameOf,
  qiLimit,
  recover,
} from './state';
import { addShadowToOrder } from './turnOrder';
import { finishTurn } from './turns';

export interface ActionInfo {
  name: string;
  detail: string;
  cost: number;
  lifeCost?: number;
  target: Skill['target'];
  /** Present for limited-use techniques; `left` counts the current encounter. */
  uses?: { left: number; max: number };
  /** Own turns before a technique on cooldown is ready; not set for once-per-fight ones. */
  cooldown?: number;
}

export function actionInfo(s: Session, id: CombatAction): ActionInfo {
  if (id === 'potion0' || id === 'potion1') {
    const i = id === 'potion0' ? 0 : 1,
      b = slottedBottle(s.player, i);
    return {
      name: `Slot ${i + 1}: ${b ? potions[b.type].name : 'Empty'}`,
      detail: b
        ? `${potionDescription(b.type)} · ${b.charges}/${potions[b.type].charges} charges${quickDraughtReady(s) ? ' · Quick Draught keeps your turn.' : ''}`
        : 'Choose at the potion seller',
      cost: 0,
      target: 'self' as const,
    };
  }
  if (id === 'attack')
    return {
      name: 'Attack',
      detail: `Free physical attack. One enemy; restores ${BASIC_ATTACK_QI_GAIN} Qi after resolving. Power ${Math.floor(calculateActionPower(s.player, basicAttack, 'attack', s.player.mana, undefined, s.battle?.buffs))} before defense and critical.`,
      cost: 0,
      target: 'single' as const,
    };
  const d = effectiveSkill(s.player, id);
  const target = s.battle?.enemies.find(
    (e) => e.id === s.battle?.selectedTarget && e.life > 0,
  );
  const power = calculateActionPower(
    s.player,
    d,
    id,
    s.player.mana,
    target,
    s.battle?.buffs,
  );
  const qiRecovery =
    d.effect === 'burningMeridian'
      ? `Spend ${d.lifeCost} Life to recover up to ${d.power} Qi.`
      : '';
  return {
    name: d.name,
    detail:
      `${qiRecovery || d.description}${d.cooldown ? (d.cooldown >= 99 ? ' Once per fight.' : ` ${d.cooldown}-turn cooldown.`) : ''}${d.percent !== undefined && d.effect !== undefined && d.effect !== 'finisher' ? ` Deals ${d.percent}% of ${d.effect === 'avenger' ? 'your missing Life' : d.effect === 'attackScale' ? "a normal attack's damage" : "the target's current Life"}.` : ''}${d.noCrit ? ' Cannot critically strike.' : ''}${d.hits ? ` Power ${Math.floor(power)} per hit before defense and critical.` : ''}${d.effect === 'heal' ? ` Restores ${healAmount(d)} Life.` : ''}${d.effect === 'charge' ? ` Restores ${gatherAmount(s.player, d)} Qi.` : ''}`.trim(),
    cost: d.effect === 'manaBomb' ? s.player.mana : d.cost,
    ...(d.lifeCost && { lifeCost: d.lifeCost }),
    target: d.target,
    // Once-per-fight techniques (cooldown 99) just stay unavailable.
    cooldown:
      d.cooldown && d.cooldown < 99
        ? s.battle?.cooldowns[id] || undefined
        : undefined,
    uses:
      d.uses === undefined
        ? undefined
        : {
            left: Math.max(0, d.uses - (s.battle?.usesSpent[id] ?? 0)),
            max: d.uses,
          },
  };
}

export function unavailable(
  s: Session,
  id: CombatAction,
  target?: string | null,
): string | null {
  const b = s.battle,
    p = s.player;
  if (!b || b.turn !== 'player') return 'Wait for your turn';
  if (id === 'potion0' || id === 'potion1') {
    const bottle = slottedBottle(p, id === 'potion0' ? 0 : 1);
    if (!bottle) return 'Buy at the potion seller';
    // Drinkable at full Life and Qi: potions may carry other effects.
    return bottle.charges ? null : 'Empty. Refills after gate fights';
  }
  if (id !== 'attack') {
    if (!Object.hasOwn(skills, id)) return 'Unknown skill';
    const d: Skill = effectiveSkill(p, id);
    if (d.kind === 'passive') return 'Passive skill';
    if (!hasSkill(p, id)) return 'Not learned';
    if (d.uses !== undefined && (b.usesSpent[id] ?? 0) >= d.uses)
      return 'No uses left';
    const cooling = b.cooldowns[id] ?? 0;
    if (cooling > 0)
      return d.cooldown && d.cooldown >= 99
        ? 'Already used this fight'
        : `Ready in ${cooling} turn${cooling === 1 ? '' : 's'}`;
    if (d.effect === 'avenger' && p.life === p.maxLife)
      return 'No missing Life';
    if (p.mana < d.cost) return 'Not enough Qi';
    if (d.lifeCost && p.life <= d.lifeCost)
      return `Needs more than ${d.lifeCost} Life`;
    // Silence stops every technique that costs Qi; free ones still work.
    if (
      b.statuses.some((v) => v.kind === 'silence') &&
      (d.cost > 0 || d.effect === 'manaBomb')
    )
      return 'Silenced';
    if (
      (d.effect === 'charge' || d.effect === 'burningMeridian') &&
      p.mana >= qiLimit(p)
    )
      return 'Qi is full';
    if (d.effect === 'borrowedForce' && b.borrowedForceTarget)
      return 'Borrowed Force is already waiting for an attack';
    if (d.effect === 'heal' && p.life === p.maxLife) return 'Life is full';
    if (d.effect === 'summon' && b.shadow && b.shadow.life > 0)
      return 'Shadow already active';
  }
  const single = id === 'attack' || skills[id].target === 'single';
  if (
    single &&
    target !== undefined &&
    !b.enemies.some((e) => e.id === target && e.life > 0)
  )
    return 'Choose a living enemy';
  const training = definition(s).training;
  if (
    training &&
    (id === 'attack' ||
      skills[id].kind === 'physical' ||
      skills[id].kind === 'magic') &&
    p.energy < training.cost
  )
    return t('refuse.energy', { energy: training.cost });
  return null;
}

export function act(
  s: Session,
  id: CombatAction,
  token: number,
  random: () => number = Math.random,
  target?: string | null,
) {
  const b = s.battle;
  if (!b || b.token !== token || unavailable(s, id, target ?? b.selectedTarget))
    return false;
  const p = s.player;
  const targetIds =
    id === 'potion0' || id === 'potion1'
      ? ['player']
      : id === 'attack' || skills[id].target === 'single'
        ? [target ?? b.selectedTarget!]
        : skills[id].target === 'self'
          ? ['player']
          : b.enemies
              .filter((enemy) => enemy.life > 0)
              .map((enemy) => enemy.id);
  recordCombatEvent(b, {
    type: 'action-used',
    actorId: 'player',
    actionId: id,
    targetIds,
  });
  const firstAction = b.playerActions++ === 0;
  if (id === 'potion0' || id === 'potion1') {
    if (usePotion(s, id === 'potion0' ? 0 : 1)) return true;
  } else {
    const d: Skill = id === 'attack' ? basicAttack : effectiveSkill(p, id);
    // Each action counts down every cooldown, then this one starts its own.
    for (const key of Object.keys(b.cooldowns) as SkillId[])
      b.cooldowns[key] = Math.max(0, (b.cooldowns[key] ?? 0) - 1);
    if (d.cooldown && id !== 'attack') b.cooldowns[id] = d.cooldown;
    const mana = p.mana;
    p.mana -= d.cost;
    if (d.lifeCost) {
      p.life -= d.lifeCost;
      recordCombatEvent(b, {
        type: 'resource-changed',
        actorId: 'player',
        resource: 'life',
        amount: -d.lifeCost,
        source: 'life-cost',
      });
      log(s, `${d.name}: spent ${d.lifeCost} Life.`);
    }
    if (d.effect === 'manaBomb') p.mana = 0;
    if (d.uses !== undefined) {
      const spent = (b.usesSpent[id as SkillId] ?? 0) + 1;
      b.usesSpent[id as SkillId] = spent;
      log(
        s,
        `${d.name}: ${d.uses - spent}/${d.uses} uses left this encounter.`,
      );
    }
    if (d.cost || d.effect !== 'burningMeridian')
      log(s, `${d.name}: ${d.effect === 'manaBomb' ? mana : d.cost} Qi spent.`);
    if (d.effect === 'heal') recover(s, healAmount(d), 0);
    else if (d.effect === 'charge') recover(s, 0, gatherAmount(p, d));
    else if (d.effect === 'burningMeridian') gainQi(s, d.power, d.name);
    else if (d.effect === 'borrowedForce') {
      b.borrowedForceTarget = targetIds[0];
      log(
        s,
        `${d.name}: your next incoming attack will hit ${nameOf(s, targetIds[0])}.`,
      );
    } else if (d.effect === 'extraTurns') {
      b.extraTurns += d.power;
      log(s, `${d.name}: you act ${d.power} more times.`);
    } else if (d.effect === 'buff') {
      b.buffs[id as SkillId] = d.turns ?? 99;
      log(s, `${d.name}: in effect for the rest of the fight.`);
    } else if (d.effect === 'summon') {
      b.shadow = {
        id: 'shadow',
        name: 'Shadow',
        life: Math.floor(p.maxLife * 0.5),
        maxLife: Math.floor(p.maxLife * 0.5),
        mana: 0,
        speed: effectiveSpeed(p),
        damage: Math.floor(p.strength * 0.5) + d.power,
        defense: 2,
        magicDefense: 2,
        shield: 0,
        maxShield: 0,
        statuses: [],
        behavior: 'shadow',
      };
      b.openingOrder = addShadowToOrder(b.openingOrder);
      log(s, 'Your shadow will join next round.');
    } else {
      const targets =
        d.target === 'all'
          ? b.enemies.filter((e) => e.life > 0)
          : b.enemies.filter((e) => e.id === (target ?? b.selectedTarget));
      const training = definition(s).training;
      const weak = b.statuses.some((v) => v.kind === 'weaken')
        ? WEAKEN_FACTOR
        : 1;
      // What it deals depends on whom it hits, and how hurt they are by then.
      const perTarget = d.effect === 'enemyLife' || d.effect === 'finisher';
      const critChance = d.noCrit ? 0 : criticalChance(effectiveSpeed(p));
      const fixedPower = perTarget
        ? 0
        : calculateActionPower(p, d, id, mana, undefined, b.buffs);
      let stop = false,
        landed = false;
      const sureCrit = d.effect === 'firstStrike' && firstAction;
      const critDamage = critMultiplier(p);
      const vicious = b.vicious ? VICIOUS_MULTIPLIER : 1;
      for (let n = 0; n < d.hits && !stop; n++)
        for (const e of targets) {
          if (e.life <= 0) continue;
          if (training && p.energy < training.cost) {
            stop = true;
            log(s, 'You need more Energy for another training hit.');
            break;
          }
          const unshielded = e.shield === 0;
          const power = perTarget
            ? calculateActionPower(p, d, id, mana, e, b.buffs)
            : fixedPower;
          // Hidden Knife on the opening action is a sure critical hit.
          const crit = !d.noCrit && (sureCrit || random() < critChance);
          if (crit) log(s, 'Critical strike!');
          if (training) p.energy -= training.cost;
          landed = true;
          hit(
            s,
            e.id,
            power * weak * vicious * (crit ? critDamage : 1),
            d.kind === 'magic' ? 'magic' : 'physical',
            d.effect === 'shield' ? 12 : 0,
            crit,
          );
          if (training) {
            log(s, `Training: ${training.cost} Energy spent.`);
            bankExperience(s, training.xp * (unshielded ? 2 : 1));
          }
          if (e.life > 0 && !training && d.effect === 'burn')
            status(s, e.id, 'burn', 0, d.turns);
          if (e.life > 0 && d.effect === 'weaken')
            status(s, e.id, 'weaken', 0, d.turns);
          if (training && p.energy <= 0) {
            stop = true;
            break;
          }
        }
      if (landed && b.vicious) {
        b.vicious = false;
        log(s, `Vicious draught: ${VICIOUS_MULTIPLIER}× damage.`);
      }
      if (id === 'attack') gainQi(s, BASIC_ATTACK_QI_GAIN, basicAttack.name);
    }
  }
  finishTurn(s);
  return true;
}
