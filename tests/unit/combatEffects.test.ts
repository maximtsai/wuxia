import { describe, expect, it } from 'vitest';
import {
  statusBadges,
  guardBadge,
  buffBadges,
} from '../../src/game/ui/combatEffects';
import { enemyStats, enemyTypes } from '../../src/content/enemies';
import type { Fighter } from '../../src/core/types';

describe('combat effect badges', () => {
  it('distinguishes remaining turns from warded attacks and hides expired effects', () => {
    const statuses = statusBadges([
      { kind: 'burn', turns: 2, power: 4 },
      { kind: 'silence', turns: 0, power: 0 },
    ]);
    expect(statuses).toContain('2 turns remaining');
    expect(statuses).toContain('data-ui="icon-burn"');
    expect(statuses).not.toContain('icon-silence');
    expect(guardBadge(2)).toContain('next 2 enemy attacks');
    expect(guardBadge(0)).toBe('');
  });

  it('recognizes an ally-granted buff even when the recipient has no such move', () => {
    const stats = enemyStats('spearGuard');
    const ally: Fighter = {
      ...stats,
      id: 'enemy0',
      maxLife: stats.life,
      maxShield: stats.shield,
      statuses: [],
      stacks: { 'Void blessing': 2 },
    };
    const badges = buffBadges(ally);
    expect(badges).toContain('data-ui="icon-damage-up"');
    expect(badges).toContain('Void blessing');
    expect(badges).toContain('2 stacks');
    expect(badges).toContain('×2');
    const blessing = enemyTypes.voidOracle.moves.empower.buff.amount;
    expect(badges).toContain(
      `+${Math.round(blessing * 2 * 100)}% damage for the rest of the fight`,
    );
  });
});
