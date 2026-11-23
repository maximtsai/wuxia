import { describe, expect, it } from 'vitest';
import { gatePreview } from '../../src/core/preview';
import { encounters } from '../../src/content/phase2';
import { enemyX } from '../../src/game/battleLayout';
import { act, beginBattle, enemyAct, newSession } from '../../src/core/session';
import { selectClass } from '../../src/core/progression';

describe('gate preview', () => {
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
