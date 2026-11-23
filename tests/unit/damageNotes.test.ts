import { describe, expect, it } from 'vitest';
import { act, beginBattle, newSession } from '../../src/core/session';
import { selectClass } from '../../src/core/progression';
import type { CombatEvent } from '../../src/core/combat/events';
import { interactables } from '../../src/content/world';
import { damageNote, noteStyle } from '../../src/game/characters/damageNotes';
import {
  AIM_Y,
  BAR_Y,
  FIGHTER_Y,
  INTENT_Y,
  MARKS_Y,
  QI_Y,
  NAME_Y,
} from '../../src/game/battleLayout';

const event = (payload: object) => ({ sequence: 1, ...payload }) as CombatEvent;
const damage = (over: object = {}) =>
  event({
    type: 'damage',
    targetId: 'enemy0',
    amount: 12,
    channel: 'physical',
    shieldAbsorbed: 0,
    crit: false,
    ...over,
  });

describe('damage notes', () => {
  it('shows the damage a blow did', () => {
    expect(damageNote(damage())).toEqual({ text: '12', tone: 'hit' });
    expect(damageNote(damage({ channel: 'qi' }))?.tone).toBe('qi');
  });
  it('marks a critical hit and draws it larger than a normal one', () => {
    expect(damageNote(damage({ crit: true }))).toEqual({
      text: '12!',
      tone: 'crit',
    });
    expect(noteStyle.crit.size).toBeGreaterThan(noteStyle.hit.size * 1.3);
  });
  it('shows what a shield soaked up as a shield and the amount', () => {
    expect(damageNote(damage({ amount: 0, shieldAbsorbed: 9 }))).toEqual({
      text: '9',
      tone: 'block',
      icon: 'shield',
    });
    expect(damageNote(damage({ amount: 0 }))).toBeNull();
  });
  it('marks an avoided attack with an icon alone: no number and no "miss"', () => {
    expect(
      damageNote(
        event({ type: 'attack-avoided', targetId: 'player', source: 'Smoke' }),
      ),
    ).toEqual({ text: '', tone: 'avoid', icon: 'wind' });
  });
  it('uses no words: every note is a number, a mark or an icon', () => {
    const notes = [
      damageNote(damage()),
      damageNote(damage({ crit: true })),
      damageNote(damage({ amount: 0, shieldAbsorbed: 4 })),
      damageNote(
        event({ type: 'attack-avoided', targetId: 'player', source: 'x' }),
      ),
    ];
    for (const note of notes) expect(note!.text).toMatch(/^[0-9+!]*$/);
  });
  it('shows Life restored but not other resources or losses', () => {
    const change = (resource: string, amount: number) =>
      damageNote(
        event({
          type: 'resource-changed',
          actorId: 'player',
          resource,
          amount,
          source: 'potion',
        }),
      );
    expect(change('life', 30)).toEqual({
      text: '+30',
      tone: 'heal',
      icon: 'life',
    });
    expect(change('qi', 10)).toBeNull();
    expect(change('life', -5)).toBeNull();
  });
});

describe('critical hits in combat events', () => {
  const lastDamage = (random: () => number) => {
    const s = newSession();
    selectClass(s.player, 'warrior');
    beginBattle(s, 'practice');
    act(s, 'attack', s.battle!.token, random);
    return s.battle!.events.filter((e) => e.type === 'damage').pop();
  };
  it('records whether each blow was a critical strike', () => {
    expect(lastDamage(() => 0)).toMatchObject({ crit: true });
    expect(lastDamage(() => 0.99)).toMatchObject({ crit: false });
  });
});

describe('battlefield heights', () => {
  it('stacks intent, fighter, marks, Life bar and name without overlap', () => {
    // The largest intent badge is 102 units across, with a rim; the mark
    // over a targeted enemy's head sits just under it.
    expect(INTENT_Y + 57).toBeLessThan(AIM_Y);
    expect(AIM_Y + 12).toBeLessThan(FIGHTER_Y - 200);
    expect(MARKS_Y - 13).toBeGreaterThan(FIGHTER_Y);
    expect(BAR_Y - 19).toBeGreaterThan(MARKS_Y + 10);
    // The name belongs under the Life bar.
    expect(NAME_Y - 14).toBeGreaterThan(BAR_Y + 19);
    // So does the player's Qi bar, 30 units tall, touching but not covering.
    expect(QI_Y - 15).toBeGreaterThanOrEqual(BAR_Y + 19);
  });
  it('keeps everything a turn needs above the floating action tiles', () => {
    // The tiles and the tag over them take at most the bottom 22% of the
    // 900-unit battlefield.
    expect(QI_Y + 15).toBeLessThan(900 * 0.78);
    expect(NAME_Y + 14).toBeLessThan(900 * 0.78);
  });
});

describe('new game', () => {
  it('starts beside the Keeper rather than on top of them', () => {
    const start = newSession().position,
      keeper = interactables.entry.find((o) => o.id === 'keeper')!;
    expect(Math.abs(start.x - keeper.x)).toBeGreaterThan(120);
  });
});
