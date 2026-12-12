import { describe, expect, it } from 'vitest';
import { beginBattle, newSession } from '../../src/core/session';
import { selectClass } from '../../src/core/progression';
import { enemyTypes, type EnemyType } from '../../src/content/enemies';
import {
  actionDetail,
  intentDetail,
  detailAttributes,
  detailMarkup,
} from '../../src/game/ui/combatDetails';

function fight() {
  const s = newSession();
  selectClass(s.player, 'warrior');
  beginBattle(s, 'practice');
  return s;
}
describe('combat inspection', () => {
  it('puts the rules, cost and selected target in separate fields', () => {
    const s = fight(),
      detail = actionDetail(s, 'doubleStrike');
    expect(detail.name).toBe('Double Strike');
    expect(detail.effect).toMatch(/strike/i);
    expect(detail.meta).toContain(`Target: ${s.battle!.enemies[0].name}`);
    expect(detail.meta?.some((v) => v.endsWith(' Qi'))).toBe(true);
  });
  it('explains announced effects and buff riders without a damage forecast', () => {
    const s = fight(),
      enemy = s.battle!.enemies[0];
    const [type, def] = Object.entries(enemyTypes).find(([, t]) =>
      Object.values(t.moves).some((m) => 'buff' in m),
    )!;
    const [id] = Object.entries((def as EnemyType).moves).find(
      ([, m]) => m.buff,
    )!;
    enemy.type = type as keyof typeof enemyTypes;
    const detail = intentDetail(s, enemy, {
      name: 'Announced move',
      kind: 'physical',
      target: 'player',
      power: 99999,
      cost: 0,
      move: id,
      status: 'silence',
      shieldBreak: 1,
    });
    expect(detail.effect).toContain('Silence');
    expect(detail.effect).toContain('shield');
    expect(detail.effect).toContain('rest of the fight');
    expect(detail.effect).not.toContain('99999');
    expect(detail.meta).toContain('Target: Enemy');
  });
  it('names a move on the caster itself as Self', () => {
    const s = fight(),
      enemy = s.battle!.enemies[0];
    const detail = intentDetail(s, enemy, {
      name: 'Guard',
      kind: 'guard',
      target: enemy.id,
      power: 0,
      cost: 0,
    });
    expect(detail.meta).toContain('Target: Self');
  });
  it('keeps names and descriptions as text in both markup and attributes', () => {
    const detail = {
      name: 'A "quoted" name',
      effect: '<img src=x onerror=alert(1)>',
    };
    expect(detailMarkup(detail)).not.toContain('<img');
    expect(detailAttributes(detail)).not.toContain('<img');
    expect(detailAttributes(detail)).toContain('&quot;');
  });
});
