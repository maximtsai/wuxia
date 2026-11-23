import { describe, expect, it } from 'vitest';
import { bottleDock } from '../../src/game/bottleDock';
import { newSession } from '../../src/core/session';
import { selectClass } from '../../src/core/progression';
import { potions } from '../../src/content/catalog';

describe('bottle dock', () => {
  it('keeps exact bottle charges accessible when showing only beads', () => {
    const p = newSession().player;
    selectClass(p, 'warrior');
    p.bottles[0].charges = 1;
    const dock = bottleDock(p);
    const max = potions.vigor.charges; // the Warrior's draught
    expect(dock).toContain(`1 of ${max} charges`);
    expect(dock.match(/data-ui="pip-life"/g)).toHaveLength(1);
    expect(dock.match(/data-ui="pip-empty"/g)).toHaveLength(max - 1);
    p.potionSlots[0] = null;
    expect(bottleDock(p)).toContain('Slot 1: Empty');
  });
});
