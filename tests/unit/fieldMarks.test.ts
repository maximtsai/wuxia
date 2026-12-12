import { describe, expect, it } from 'vitest';
import type { Battle, Fighter, Intent } from '../../src/core/types';
import {
  enemyMarks,
  intentBadge,
  playerMarks,
} from '../../src/game/ui/fieldMarks';

const enemy = (over: Partial<Fighter> = {}) =>
  ({
    id: 'enemy0',
    name: 'Bandit',
    life: 50,
    maxLife: 50,
    mana: 40,
    speed: 5,
    damage: 20,
    defense: 0,
    magicDefense: 0,
    shield: 0,
    maxShield: 0,
    statuses: [],
    behavior: 'striker',
    ...over,
  }) as Fighter;
const intent = (over: Partial<Intent> = {}): Intent => ({
  name: 'Strike',
  kind: 'physical',
  target: 'player',
  power: 20,
  cost: 0,
  ...over,
});

describe('intent badges', () => {
  it('uses one icon per kind of move', () => {
    const icons = (
      ['physical', 'magic', 'heal', 'guard', 'drain', 'rest'] as const
    ).map((kind) => intentBadge(intent({ kind }), enemy()).icon);
    expect(new Set(icons).size).toBe(icons.length);
  });
  it('never calls a move that is not an attack light or heavy', () => {
    for (const kind of ['heal', 'guard', 'buff', 'drain', 'rest'] as const)
      expect(intentBadge(intent({ kind, power: 0 }), enemy()).weight).toBe(
        'normal',
      );
  });
  it('counts the blows and carries what else the move does', () => {
    expect(intentBadge(intent({ hits: 2 }), enemy()).hits).toBe(2);
    expect(intentBadge(intent(), enemy()).hits).toBe(1);
    expect(intentBadge(intent({ status: 'burn' }), enemy()).effect).toBe(
      'burn',
    );
    expect(intentBadge(intent({ shieldBreak: 8 }), enemy()).effect).toBe(
      'shield',
    );
    expect(intentBadge(intent(), enemy()).effect).toBeUndefined();
  });
  it('marks a blow aimed at the summoned shadow', () => {
    expect(intentBadge(intent({ target: 'shadow' }), enemy()).ally).toBe(true);
    expect(intentBadge(intent(), enemy()).ally).toBe(false);
  });
});

describe('field marks', () => {
  it('shows an enemy’s shield, Qi, statuses and buff stacks as numbers', () => {
    const marks = enemyMarks(
      enemy({
        shield: 33,
        statuses: [{ kind: 'weaken', turns: 2, power: 0 }],
        stacks: { 'Battle focus': 2 },
      }),
    );
    expect(marks.map((m) => m.icon)).toEqual([
      'shield',
      'qi',
      'weaken',
      'rank',
    ]);
    expect(marks.map((m) => m.value)).toEqual(['33', '40', '2', '2']);
  });
  it('leaves out what is not in play', () => {
    expect(enemyMarks(enemy()).map((m) => m.icon)).toEqual(['qi']);
  });
  it('shows the player’s shield, guard and statuses, never words', () => {
    const marks = playerMarks({
      playerShield: 12,
      ward: 1,
      statuses: [{ kind: 'burn', turns: 3, power: 4 }],
      buffs: {},
    } as Battle);
    expect(marks.map((m) => m.icon)).toEqual(['shield', 'guard', 'burn']);
    for (const m of marks) expect(m.value).toMatch(/^[0-9]+$/);
    expect(
      playerMarks({
        playerShield: 0,
        ward: 0,
        statuses: [],
        buffs: {},
      } as never),
    ).toEqual([]);
  });
});
