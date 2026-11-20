import { describe, expect, it } from 'vitest';
import { danger, gatePreview } from '../../src/core/preview';
import { encounters } from '../../src/content/phase2';
import { enemyStats, type EnemyTypeId } from '../../src/content/enemies';
import { enemyX } from '../../src/game/battleLayout';
import { act, beginBattle, enemyAct, newSession } from '../../src/core/session';
import { selectClass } from '../../src/core/progression';

describe('gate preview', () => {
  it('rates danger by the stage level against yours, never by exact stats', () => {
    expect(danger(1, 5)).toBe('easy');
    expect(danger(4, 5)).toBe('fair');
    expect(danger(5, 5)).toBe('fair');
    expect(danger(7, 5)).toBe('hard');
    expect(danger(8, 5)).toBe('deadly');
    // Each opponent beyond the first counts as two more levels.
    expect(danger(5, 5, 2)).toBe('hard');
    expect(danger(3, 5, 2)).toBe('fair');
    expect(danger(5, 5, 3)).toBe('deadly');
    const look = gatePreview('human-4', 1);
    expect(Object.keys(look).sort()).toEqual(['danger', 'foes', 'warnings']);
    expect(look.foes).toHaveLength(encounters['human-4'].enemies.length);
  });
  it('shows at most two warnings, and Shielded when an enemy starts with a shield', () => {
    for (const id of Object.keys(encounters)) {
      const look = gatePreview(id, 1);
      expect(look.warnings.length).toBeLessThanOrEqual(2);
      if (
        !encounters[id].training &&
        encounters[id].enemies.some((e) => e.shield)
      )
        expect(look.warnings[0]).toBe('Shielded');
    }
  });
  it('warns from the enemy types: escalation, Qi drain, speed and toughness', () => {
    const warn = (...types: EnemyTypeId[]) => {
      encounters['test-warn'] = {
        name: 'Test',
        level: 10,
        enemies: types.map((t, i) => enemyStats(t, 10, i, types.length)),
        xp: 1,
        gold: 1,
      };
      try {
        return gatePreview('test-warn', 10).warnings;
      } finally {
        delete encounters['test-warn'];
      }
    };
    expect(warn('roadBrigand')).toEqual([]);
    expect(warn('swordForHire')).toEqual(['Escalates', 'Hits hard']);
    expect(warn('hexer')).toEqual(['Drains Qi']);
    expect(warn('silentBlade')).toEqual(['Quick']);
    expect(warn('grandmaster')).toEqual(['Shielded', 'Tough']);
  });
});

describe('three-enemy encounters', () => {
  it('lay out three distinct spots and fight through to victory', () => {
    expect(new Set([0, 1, 2].map((i) => enemyX(i, 3))).size).toBe(3);
    const base = encounters['human-1'];
    encounters['test-trio'] = {
      ...base,
      name: 'Trio',
      enemies: [0, 1, 2].map((i) => ({ ...base.enemies[0], name: `Foe ${i}` })),
    };
    try {
      const s = newSession();
      selectClass(s.player, 'warrior');
      s.player.speed = 100;
      expect(beginBattle(s, 'test-trio')).toBe(true);
      const b = s.battle!;
      expect(b.enemies.map((e) => e.id)).toEqual([
        'enemy0',
        'enemy1',
        'enemy2',
      ]);
      // Every enemy gets a turn in the cycle and can be targeted.
      expect(
        b.openingOrder.filter((id) => id.startsWith('enemy')),
      ).toHaveLength(3);
      for (let round = 0; round < 60 && b.turn !== 'victory'; round++) {
        if (b.turn === 'player') {
          const target = b.enemies.find((e) => e.life > 0)!;
          for (const e of b.enemies) e.shield = 0;
          target.life = 1;
          expect(act(s, 'attack', b.token, () => 0.99, target.id)).toBe(true);
        } else if (b.turn === 'enemy') enemyAct(s, () => 0.99);
        else break;
      }
      expect(b.turn).toBe('victory');
    } finally {
      delete encounters['test-trio'];
    }
  });
});
