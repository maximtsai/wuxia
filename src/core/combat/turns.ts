import { skills, type SkillId } from '../../content/phase2';
import { portalStage } from '../../content/world';
import { log } from '../log';
import { owns } from '../progression';
import type { Session } from '../types';
import { BURN_SHARE } from './actions';
import { answerParries, hit, tickBuffs } from './effects';
import { recordCombatEvent } from './events';
import { setIntents } from './intents';
import { alive, bankExperience, definition, fighter, nameOf } from './state';
import { livingCycle } from './turnOrder';

export const EAT_FOR_ENERGY = 'Eat at the Provision Hall to recover Energy.';

export function activate(s: Session) {
  const b = s.battle!;
  b.queue = b.queue.filter((id) => alive(s, id));
  if (!b.queue.length) {
    b.round++;
    b.queue = livingCycle(b.openingOrder, (id) => alive(s, id));
    setIntents(s);
  }
  b.actor = b.queue[0];
  b.turn =
    b.actor === 'player' ? 'player' : b.actor === 'shadow' ? 'shadow' : 'enemy';
  recordCombatEvent(b, {
    type: 'turn-started',
    actorId: b.actor,
    round: b.round,
  });
}

export function settlement(s: Session) {
  const b = s.battle!;
  if (!s.player.life) {
    b.turn = 'defeat';
    recordCombatEvent(b, { type: 'battle-ended', outcome: 'defeat' });
    log(
      s,
      definition(s).training
        ? 'Training defeat. Collect earned EXP when you return.'
        : 'Defeat. Retry with your entry supplies or return to the temple.',
    );
    return true;
  }
  if (b.enemies.every((e) => !e.life)) {
    b.turn = 'victory';
    recordCombatEvent(b, { type: 'battle-ended', outcome: 'victory' });
    if (!definition(s).training) {
      const d = definition(s);
      b.earned.gold = d.gold;
      const stage = portalStage(b.encounterId);
      b.earned.cleared =
        !!stage && stage.stage === s.world.cleared[stage.portal] + 1;
      bankExperience(s, d.xp);
      // The first real win hands over a better blade.
      if (s.player.wins === 0 && !owns(s.player, 'earned'))
        b.earned.items.push('earned');
      // A boss stage hands over its equipment on the first clear.
      if (b.earned.cleared && d.reward) b.earned.items.push(d.reward);
      log(s, 'Victory! Return to collect your rewards.');
    } else log(s, 'Training complete.');
    return true;
  }
  return false;
}

export function finishTurn(s: Session) {
  const b = s.battle!;
  answerParries(s);
  // Acceleration: the player goes again, with nothing ticking in between.
  if (b.actor === 'player' && b.extraTurns > 0) {
    if (b.borrowedForceTarget && !alive(s, b.borrowedForceTarget))
      delete b.borrowedForceTarget;
    b.extraTurns--;
    b.token++;
    if (settlement(s)) return;
    log(s, 'Accelerated: you act again.');
    recordCombatEvent(b, {
      type: 'turn-started',
      actorId: 'player',
      round: b.round,
    });
    return;
  }
  const id = b.actor,
    targetFighter = id === 'player' ? undefined : fighter(s, id),
    list = id === 'player' ? b.statuses : (targetFighter?.statuses ?? []);
  for (const effect of [...list]) {
    if (effect.kind === 'burn' && alive(s, id)) {
      const max =
        id === 'player' ? s.player.maxLife : (targetFighter?.maxLife ?? 0);
      hit(
        s,
        id,
        Math.max(1, Math.round(max * BURN_SHARE)),
        'magic',
        0,
        false,
        false,
        true,
      );
    }
    effect.turns--;
    if (!effect.turns) log(s, `${nameOf(s, id)}: ${effect.kind} wore off.`);
  }
  if (id === 'player') {
    b.statuses = list.filter((v) => v.turns > 0);
    if (b.cleansed > 0) b.cleansed--;
    for (const key of Object.keys(b.buffs) as SkillId[]) {
      const left = (b.buffs[key] ?? 0) - 1;
      if (left > 0) b.buffs[key] = left;
      else {
        delete b.buffs[key];
        log(s, `${skills[key].name} wore off.`);
      }
    }
  } else if (targetFighter) {
    targetFighter.statuses = list.filter((v) => v.turns > 0);
    tickBuffs(s, targetFighter);
  }
  if (b.borrowedForceTarget && !alive(s, b.borrowedForceTarget))
    delete b.borrowedForceTarget;
  b.token++;
  if (settlement(s)) return;
  const training = definition(s).training;
  if (training && s.player.energy < training.cost) {
    b.turn = 'finished';
    recordCombatEvent(b, { type: 'battle-ended', outcome: 'finished' });
    log(s, `Training ended because you ran low on Energy. ${EAT_FOR_ENERGY}`);
    return;
  }
  b.queue.shift();
  activate(s);
}
