import { CRIT_MULTIPLIER } from '../../content/balance';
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
  criticalChance,
  definition,
  gainQi,
  healAmount,
  recover,
} from './state';
import { addShadowToOrder } from './turnOrder';
import { finishTurn } from './turns';

export interface ActionInfo {
  name: string;
  detail: string;
  cost: number;
  target: Skill['target'];
  /** Present for limited-use techniques; `left` counts the current encounter. */
  uses?: { left: number; max: number };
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
      detail: `Free physical attack. One enemy; restores ${BASIC_ATTACK_QI_GAIN} Qi after resolving. Power ${Math.floor(calculateActionPower(s.player, basicAttack, 'attack', s.player.mana))} before defense and critical.`,
      cost: 0,
      target: 'single' as const,
    };
  const d = effectiveSkill(s.player, id);
  const target = s.battle?.enemies.find(
    (e) => e.id === s.battle?.selectedTarget && e.life > 0,
  );
  const power = calculateActionPower(s.player, d, id, s.player.mana, target);
  return {
    name: d.name,
    detail:
      `${d.description}${d.percent !== undefined ? ` Deals ${d.percent}% of ${d.effect === 'avenger' ? 'your missing Life' : "the target's current Life"}.` : ''}${d.noCrit ? ' Cannot critically strike.' : ''}${d.hits ? ` Power ${Math.floor(power)} per hit before defense and critical.` : ''}${d.effect === 'heal' ? ` Restores ${healAmount(s.player, d)} Life.` : ''}${d.effect === 'charge' ? ` Restores ${d.power} Qi.` : ''}`.trim(),
    cost: d.effect === 'manaBomb' ? s.player.mana : d.cost,
    target: d.target,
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
    if (d.effect === 'avenger' && p.life === p.maxLife)
      return 'No missing Life';
    if (p.mana < d.cost) return 'Not enough Qi';
    // Silence stops every technique that costs Qi; free ones still work.
    if (
      b.statuses.some((v) => v.kind === 'silence') &&
      (d.cost > 0 || d.effect === 'manaBomb')
    )
      return 'Silenced';
    if (d.effect === 'charge' && p.mana === p.maxMana) return 'Qi is full';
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
  if (id === 'potion0' || id === 'potion1') {
    if (usePotion(s, id === 'potion0' ? 0 : 1)) return true;
  } else {
    const d: Skill = id === 'attack' ? basicAttack : effectiveSkill(p, id);
    const mana = p.mana;
    p.mana -= d.cost;
    if (d.effect === 'manaBomb') p.mana = 0;
    if (d.uses !== undefined) {
      const spent = (b.usesSpent[id as SkillId] ?? 0) + 1;
      b.usesSpent[id as SkillId] = spent;
      log(
        s,
        `${d.name}: ${d.uses - spent}/${d.uses} uses left this encounter.`,
      );
    }
    log(s, `${d.name}: ${d.effect === 'manaBomb' ? mana : d.cost} Qi spent.`);
    if (d.effect === 'heal') recover(s, healAmount(p, d), 0);
    else if (d.effect === 'charge') recover(s, 0, d.power);
    else if (d.effect === 'focus') {
      b.focused = true;
      log(s, 'Focused: your next attack is a sure critical hit.');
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
      const critChance = d.noCrit ? 0 : criticalChance(effectiveSpeed(p));
      const fixedPower =
        d.effect === 'enemyLife' ? 0 : calculateActionPower(p, d, id, mana);
      let stop = false,
        landed = false,
        focusSpent = false;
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
          const power =
            d.effect === 'enemyLife'
              ? calculateActionPower(p, d, id, mana, e)
              : fixedPower;
          // Focus makes every blow of the next attack a critical hit.
          const crit = !d.noCrit && (b.focused || random() < critChance);
          if (b.focused && !d.noCrit) focusSpent = true;
          if (crit) log(s, 'Critical strike!');
          if (training) p.energy -= training.cost;
          landed = true;
          hit(
            s,
            e.id,
            power * weak * vicious * (crit ? CRIT_MULTIPLIER : 1),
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
      if (focusSpent) b.focused = false;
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
