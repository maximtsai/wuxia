import { afterEach, describe, expect, it } from 'vitest';
import { encounters } from '../../src/content/phase2';
import {
  enemyStats,
  enemyTypes,
  type EnemyMove,
  type EnemyType,
  type EnemyTypeId,
} from '../../src/content/enemies';
import {
  act,
  beginBattle,
  enemyAct,
  newSession,
  returnToRoom,
  type Session,
} from '../../src/core/session';
import {
  addExperience,
  allocateNode,
  selectClass,
} from '../../src/core/progression';

const noCrit = () => 0.99;
afterEach(() => {
  delete encounters['test-duel'];
});

/** A fight against the given types, with very sturdy enemies and player. */
function duel(types: EnemyTypeId[], tweak?: (s: Session) => void) {
  encounters['test-duel'] = {
    name: 'Test duel',
    level: 10,
    enemies: types.map((t) => ({
      ...enemyStats(t),
      life: 5000,
    })),
    xp: 1,
    gold: 1,
  };
  const s = newSession();
  selectClass(s.player, 'warrior');
  addExperience(s.player, 1000);
  s.player.speed = 100;
  tweak?.(s);
  expect(beginBattle(s, 'test-duel')).toBe(true);
  s.player.life = 100_000;
  return s;
}
/**
 * Plays rounds: the player attacks enemy0 (or does `turn`); enemies act.
 * Returns the intent names enemy0 showed at the start of each player turn.
 */
function rounds(s: Session, n: number, turn?: (s: Session) => void) {
  const seen: string[] = [];
  const b = s.battle!;
  for (let i = 0; i < 200 && seen.length < n; i++) {
    if (b.turn === 'player') {
      seen.push(b.intents.enemy0.name);
      if (turn) turn(s);
      else act(s, 'attack', b.token, noCrit, 'enemy0');
    } else if (b.turn === 'enemy') enemyAct(s, noCrit);
    else break;
  }
  return seen;
}

describe('enemy types', () => {
  it('every pattern step names a move of its type', () => {
    for (const t of Object.values(enemyTypes))
      for (const step of t.pattern) expect(t.moves).toHaveProperty(step);
  });
  it('follow their pattern, round after round', () => {
    for (const id of ['roadBrigand', 'maskedDuelist'] as const) {
      const { pattern, moves } = enemyTypes[id] as EnemyType;
      const names = pattern.map((step) => moves[step].name);
      const n = pattern.length + 2;
      expect(rounds(duel([id]), n)).toEqual(
        Array.from({ length: n }, (_, i) => names[i % names.length]),
      );
    }
  });
  it('multi-hit moves land each hit, and resting does nothing', () => {
    const s = duel(['maskedDuelist']);
    const moves: EnemyMove[] = Object.values(
      (enemyTypes.maskedDuelist as EnemyType).moves,
    );
    const blows = (name: string) =>
      moves.find((m) => m.name === name)!.hits ?? 1;
    rounds(s, 3);
    const hits = (name: string) => {
      const events = s.battle!.events;
      const used = events.findIndex(
        (e) => e.type === 'action-used' && e.actionId === name,
      );
      const next = events.findIndex(
        (e, i) => i > used && e.type === 'action-used',
      );
      return events
        .slice(used, next < 0 ? undefined : next)
        .filter((e) => e.type === 'damage' && e.targetId === 'player').length;
    };
    expect(hits('Double cut')).toBe(blows('Double cut'));
    rounds(s, 2);
    expect(hits('Triple cut')).toBe(blows('Triple cut'));
    expect(s.log).toContain(
      `${enemyTypes.maskedDuelist.name} catches its breath.`,
    );
  });
  it('conditions override the pattern: the Herbalist mends a hurt ally', () => {
    const s = duel(['roadBrigand', 'herbalist']);
    rounds(s, 1);
    expect(s.battle!.intents.enemy1.name).toBe('Numbing needle');
    s.battle!.enemies[0].life = 1000; // below 60%
    rounds(s, 2);
    expect(
      s.log.some((l) =>
        l.startsWith(`Herbalist: Mend → ${enemyTypes.roadBrigand.name}`),
      ),
    ).toBe(true);
  });
  it('leave themselves Vulnerable while aiming, and drain Qi', () => {
    const s = duel(['marksman']);
    rounds(s, 2);
    expect(
      s.battle!.enemies[0].statuses.some((v) => v.kind === 'vulnerable'),
    ).toBe(true);
    const h = duel(['hexer']);
    expect(allocateNode(h.player, 'technique-stab')).toBe(true);
    const before = h.player.mana;
    // It taps first, then leeches.
    rounds(h, 3, (x) => act(x, 'stab', x.battle!.token, noCrit, 'enemy0'));
    expect(h.log.some((l) => /Hexer drains \d+ of your Qi/.test(l))).toBe(true);
    expect(h.player.mana).toBeLessThan(before);
  });
  it('break the player shield harder when it is up', () => {
    const s = duel(['wanderingMonk'], (x) => {
      x.player.strength = 20;
      x.player.shield = 'buckler';
    });
    expect(s.battle!.playerShield).toBeGreaterThan(0);
    rounds(s, 1);
    expect(s.battle!.intents.enemy0.name).toBe('Shattering palm');
    rounds(s, 2);
    expect(
      s.log.some((l) => l.includes('shield absorbs') && l.includes('takes')),
    ).toBe(true);
  });
  it('stack buffs during a fight, and leaving the fight resets them', () => {
    const s = duel(['fanDancer']);
    const base = s.battle!.enemies[0].damage;
    rounds(s, 7);
    const e = s.battle!.enemies[0];
    expect(e.stacks?.['Quickening dance']).toBeGreaterThan(0);
    expect(e.damage).toBeGreaterThan(base);
    s.player.life = 0;
    s.battle!.turn = 'defeat';
    const fight = s.battle!;
    expect(returnToRoom(s)).toBe(true);
    expect(fight.enemies[0].stacks).toEqual({});
    expect(fight.enemies[0].damage).toBe(base);
  });
  it('respect stack caps and one-and-done moves', () => {
    const s = duel(['ironShirt']);
    rounds(s, 13);
    expect(s.battle!.enemies[0].stacks?.['Iron shirt']).toBe(
      Object.values(enemyTypes.ironShirt.moves).find((m) => m.buff)!.buff!.cap,
    );
    const g = duel(['grandmaster']);
    rounds(g, 1);
    g.battle!.enemies[0].life = 1000; // below 40%
    rounds(g, 4);
    const winds = g.log.filter((l) => l.startsWith('Grandmaster: Second wind'));
    expect(winds.length).toBeGreaterThan(0);
    g.battle!.enemies[0].life = 1000;
    rounds(g, 4);
    expect(g.battle!.enemies[0].used).toEqual(['wind']);
    expect(
      g.log.filter((l) => l.startsWith('Grandmaster: Second wind')).length,
    ).toBe(winds.length);
  });
  it('fill every portal stage with authored types', () => {
    const generic = ['brawler', 'qiUser', 'mender', 'ward'];
    for (const [id, stage] of Object.entries(encounters))
      if (/^(human|monster|rift)-/.test(id))
        for (const e of stage.enemies) expect(generic).not.toContain(e.type);
  });
  it('a reviving enemy rises once at a share of its Life', () => {
    const s = duel(['graveRevenant']);
    const e = s.battle!.enemies[0];
    e.life = 1;
    act(s, 'attack', s.battle!.token, noCrit, 'enemy0');
    expect(e.life).toBe(
      Math.round(e.maxLife * enemyTypes.graveRevenant.revive!),
    );
    expect(s.log).toContain(
      `${enemyTypes.graveRevenant.name} falls, then rises again!`,
    );
    rounds(s, 1);
    e.life = 1;
    rounds(s, 1);
    expect(e.life).toBe(0);
    expect(s.battle!.turn).toBe('victory');
  });
  it('ally buffs reach every living enemy, and a timed one wears off', () => {
    const s = duel(['voidOracle', 'riftShade']);
    const shadeBase = s.battle!.enemies[1].damage;
    const [oracle, shade] = s.battle!.enemies;
    // The Oracle blesses on its first turn: both are stronger at once.
    while (!oracle.stacks?.['Void blessing']) rounds(s, 1);
    expect(shade.stacks?.['Void blessing']).toBeGreaterThan(0);
    expect(shade.damage).toBeGreaterThan(shadeBase);
    // Its blessing lasts only so many of each fighter's turns.
    expect(enemyTypes.voidOracle.moves.empower.buff.turns).toBeGreaterThan(0);
    rounds(s, 2);
    expect(s.log.some((l) => l.endsWith('Void blessing wore off.'))).toBe(true);
  });
  it('shield-bash strikes rebuild part of the shield', () => {
    const s = duel(['riftWarden']);
    const e = s.battle!.enemies[0];
    e.shield = 0;
    rounds(s, 1);
    // Check right after its turn, before the player's next attack lands.
    while (s.battle!.turn === 'enemy') enemyAct(s, noCrit);
    expect(e.shield).toBeGreaterThan(0);
    expect(s.log).toContain(
      `${enemyTypes.riftWarden.name} rebuilds its shield.`,
    );
  });
});
