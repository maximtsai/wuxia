import type { Intent } from '../types';

export type CombatEventPayload =
  | { type: 'battle-started'; encounterId: string; openingOrder: string[] }
  | {
      type: 'action-used';
      actorId: string;
      actionId: string;
      targetIds: string[];
      /** Animation to play, when the action names one (enemy moves). */
      motion?: string;
      /** The executed enemy move, before its next intent can replace it. */
      intent?: Intent;
      /** A shield-breaking move that meets the player's shield up. */
      shieldBreak?: boolean;
      /** A parry's answer, struck once the attack it caught is over. */
      riposte?: boolean;
    }
  | {
      type: 'resource-changed';
      actorId: string;
      resource: 'life' | 'qi' | 'energy';
      amount: number;
      source: string;
    }
  | {
      type: 'damage';
      targetId: string;
      amount: number;
      channel: 'physical' | 'qi';
      shieldAbsorbed: number;
      /** A critical strike, so presentation can show it as one. */
      crit: boolean;
    }
  | {
      type: 'status-applied';
      targetId: string;
      status: 'burn' | 'weaken' | 'silence' | 'vulnerable' | 'veiled' | 'parry';
      turns: number;
    }
  | { type: 'attack-avoided'; targetId: string; source: string }
  | { type: 'turn-started'; actorId: string; round: number }
  | { type: 'battle-ended'; outcome: 'victory' | 'defeat' | 'finished' };

export type CombatEvent = CombatEventPayload & { sequence: number };

interface EventTarget {
  eventSequence: number;
  events: CombatEvent[];
}

const EVENT_LIMIT = 100;

export function recordCombatEvent(
  target: EventTarget,
  payload: CombatEventPayload,
) {
  target.eventSequence++;
  target.events.push({
    ...payload,
    sequence: target.eventSequence,
  } as CombatEvent);
  if (target.events.length > EVENT_LIMIT)
    target.events.splice(0, target.events.length - EVENT_LIMIT);
}
