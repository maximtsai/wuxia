import { CRIT_MULTIPLIER } from '../../content/balance';
import { enemyTypes, type EnemyType } from '../../content/enemies';
import { log } from '../log';
import type { Session } from '../types';
import { WEAKEN_FACTOR } from './actions';
import { applyBuff, hit, spendBuff, status } from './effects';
import { recordCombatEvent } from './events';
import { chooseIntent, motionForKind } from './intents';
import {
  alive,
  bankExperience,
  criticalChance,
  definition,
  fighter,
  nameOf,
} from './state';
import { EAT_FOR_ENERGY, finishTurn } from './turns';

export function enemyAct(s: Session, random: () => number = Math.random) {
  const b = s.battle;
  if (!b || (b.turn !== 'enemy' && b.turn !== 'shadow')) return false;
  const e = fighter(s, b.actor)!;
  if (b.turn === 'shadow') {
    const target = b.enemies.find((v) => v.life > 0)!;
    recordCombatEvent(b, {
      type: 'action-used',
      actorId: 'shadow',
      actionId: 'attack',
      targetIds: [target.id],
    });
    const training = definition(s).training;
    if (training && s.player.energy < training.cost) {
      b.turn = 'finished';
      b.token++;
      recordCombatEvent(b, { type: 'battle-ended', outcome: 'finished' });
      log(s, `Training ended because you ran low on Energy. ${EAT_FOR_ENERGY}`);
      return true;
    }
    const unshielded = target.shield === 0;
    if (training) s.player.energy -= training.cost;
    const crit = random() < criticalChance(e.speed);
    hit(
      s,
      target.id,
      e.damage * (crit ? CRIT_MULTIPLIER : 1),
      'physical',
      0,
      crit,
    );
    log(s, 'Shadow attacks.');
    if (training) bankExperience(s, training.xp * (unshielded ? 2 : 1));
  } else {
    let intent = b.intents[e.id];
    if (
      !alive(s, intent.target) ||
      (intent.kind === 'heal' &&
        fighter(s, intent.target)!.life === fighter(s, intent.target)!.maxLife)
    ) {
      intent = {
        name: 'Retargeted strike',
        kind: 'physical',
        target: 'player',
        power: e.damage,
        cost: 0,
      };
      b.intents[e.id] = intent;
      log(
        s,
        `${e.name}: intent changed because the original target is unavailable.`,
      );
      return true;
    }
    const t: EnemyType = enemyTypes[e.type ?? 'brawler'],
      move = intent.move ? t.moves[intent.move] : undefined;
    const redirect = b.borrowedForceTarget;
    if (
      redirect &&
      alive(s, redirect) &&
      intent.target === 'player' &&
      (intent.kind === 'physical' || intent.kind === 'magic')
    ) {
      delete b.borrowedForceTarget;
      intent = { ...intent, target: redirect, redirected: true };
      log(
        s,
        `Borrowed Force turns ${e.name}’s ${intent.name} on ${nameOf(s, redirect)}.`,
      );
    }
    if (intent.kind !== 'rest')
      recordCombatEvent(b, {
        type: 'action-used',
        actorId: e.id,
        actionId: intent.name,
        targetIds: [intent.target],
        motion: move?.motion ?? motionForKind[intent.kind],
        intent,
        ...(intent.shieldBreak &&
          intent.target === 'player' &&
          b.playerShield > 0 && { shieldBreak: true }),
      });
    e.mana -= intent.cost;
    e.aiming = intent.kind === 'aim';
    if (move?.once) (e.used ??= []).push(intent.move!);
    if (intent.kind !== 'buff')
      log(
        s,
        `${e.name}: ${intent.name}${intent.target === e.id ? '' : ` → ${nameOf(s, intent.target)}`}${intent.cost ? ` (${intent.cost} Qi)` : ''}.`,
      );
    if (intent.kind === 'heal') {
      const target = fighter(s, intent.target)!;
      const gain = Math.min(intent.power, target.maxLife - target.life);
      target.life += gain;
      log(s, `${nameOf(s, target.id)} heals ${gain} Life.`);
    } else if (intent.kind === 'guard') {
      const target = fighter(s, intent.target) ?? e;
      target.shield = Math.min(
        Math.max(target.maxShield, e.maxShield, 20),
        target.shield + intent.power,
      );
      log(
        s,
        target === e
          ? `${e.name} raises its shield.`
          : `${e.name} shields ${target.name}.`,
      );
    } else if (intent.kind === 'drain') {
      const taken = Math.min(s.player.mana, intent.power);
      s.player.mana -= taken;
      e.mana += taken;
      log(s, `${e.name} drains ${taken} of your Qi.`);
    } else if (intent.kind === 'rest') {
      log(s, `${e.name} catches its breath.`);
    } else if (intent.kind === 'aim') {
      log(s, `${e.name} takes aim.`);
    } else if (intent.kind === 'stance') {
      log(s, `${e.name} settles into its stance.`);
    } else if (intent.kind === 'focus') {
      e.focused = true;
      log(s, `${e.name} steadies: its next attack is a sure critical hit.`);
    } else if (intent.kind === 'physical' || intent.kind === 'magic') {
      // Focused, the blow is a sure critical hit, and the focus is spent.
      const crit = !!e.focused || random() < criticalChance(e.speed);
      e.focused = false;
      if (crit) log(s, 'Enemy critical strike!');
      const weak = e.statuses.some((v) => v.kind === 'weaken')
        ? WEAKEN_FACTOR
        : 1;
      // A ward softens every blow of an attack and is spent once per attack.
      const warded = intent.target === 'player' && b.ward > 0;
      // A finisher hits harder at a target already below half its Life.
      const struck = fighter(s, intent.target),
        targetShield =
          intent.target === 'player' ? b.playerShield : (struck?.shield ?? 0),
        finish =
          intent.finisher &&
          (intent.target === 'player'
            ? s.player.life < s.player.maxLife / 2
            : !!struck && struck.life < struck.maxLife / 2)
            ? intent.finisher
            : 1;
      if (finish > 1) log(s, `${e.name} goes for the finish.`);
      let landed = false;
      for (let i = 0; i < (intent.hits ?? 1) && alive(s, intent.target); i++) {
        const connected = hit(
          s,
          intent.target,
          intent.power * (crit ? CRIT_MULTIPLIER : 1) * weak * finish,
          intent.kind,
          // Shield-breaking moves bite the shield on the first hit.
          i === 0 && targetShield > 0 ? (intent.shieldBreak ?? 0) : 0,
          crit,
          warded,
          false,
          !!intent.throughShield,
          intent.redirected ? e.id : undefined,
        );
        landed ||= connected;
      }
      if (warded) {
        b.ward--;
        log(s, `Ward: ${b.ward} attacks remain.`);
      }
      if (landed && intent.status && alive(s, intent.target))
        status(s, intent.target, intent.status, 0, intent.statusTurns);
      // The smash vents its anger: it starts riling up from nothing again.
      if (move?.spendsAnger && spendBuff(e, 'Anger'))
        log(s, `${e.name} spends its anger.`);
    }
    // Taking aim leaves the marksman open until he fires.
    if (intent.selfStatus && e.life > 0)
      status(
        s,
        e.id,
        intent.selfStatus,
        intent.riposte ?? 0,
        intent.selfStatusTurns,
      );
    if (move?.selfShield && e.maxShield > 0) {
      e.shield = Math.min(
        e.maxShield,
        e.shield + Math.round(e.maxShield * move.selfShield),
      );
      log(s, `${e.name} rebuilds its shield.`);
    }
    // Buff moves, and moves that carry a buff (a second wind), stack it.
    if (move?.buff) {
      const buff = move.buff,
        recipients = buff.allies ? b.enemies.filter((v) => v.life > 0) : [e];
      let stacks = 0;
      for (const v of recipients) {
        const n = applyBuff(v, move.name, buff);
        if (v === e) stacks = n;
      }
      log(
        s,
        `${e.name}: ${move.name}${buff.cap === 1 ? '' : ` ×${stacks}`}${buff.allies ? ' (all allies)' : ''}.`,
      );
    }
    // Its next move is chosen as soon as this one is done, so its plaque
    // always shows what comes next, even while others are still to act.
    if (e.life > 0) b.intents[e.id] = chooseIntent(s, e);
  }
  finishTurn(s);
  return true;
}
