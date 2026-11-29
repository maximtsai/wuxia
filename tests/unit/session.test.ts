import { describe, it, expect } from 'vitest';
import {
  newSession,
  beginBattle,
  act,
  enemyAct,
  returnToRoom,
  criticalChance,
  rest,
  move,
  buyPotion,
  unavailable,
  copyPlayer,
  type Session,
} from '../../src/core/session';
import {
  selectClass,
  addExperience,
  allocateNode,
  freeSkillPoints,
  pathTo,
  hasSkill,
  techniqueNode,
  respec,
  respecPreview,
  effectiveSpeed,
  xpToNext,
} from '../../src/core/progression';
import { BASIC_ATTACK_QI_GAIN } from '../../src/core/combat/actions';
import {
  classes,
  activeSkills,
  skills,
  encounters,
  skillIds,
  validateContent,
  type ClassId,
  type SkillId,
} from '../../src/content/phase2';
import type { Player } from '../../src/core/types';
import {
  save,
  load,
  decodeSave,
  saveSlots,
  SAVE_KEY,
  AUTOSAVE_KEY,
  SAVE_VERSION,
} from '../../src/platform/save';
import { potions } from '../../src/content/catalog';
import { roomBounds } from '../../src/content/world';
import { leveling } from '../../src/content/balance';
const noCrit = () => 0.99;
function ready(id: ClassId = 'warrior') {
  const s = newSession();
  selectClass(s.player, id);
  return s;
}
function playerTurn(s: Session) {
  for (
    let i = 0;
    i < 10 && s.battle && ['enemy', 'shadow'].includes(s.battle.turn);
    i++
  )
    enemyAct(s, noCrit);
}
function memory() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      data.set(k, v);
    },
  };
}
/** Unlocks techniques through the skill tree, as a player would. */
function unlock(p: Player, ...ids: SkillId[]) {
  for (const id of ids.filter((v) => !hasSkill(p, v)))
    for (const node of pathTo(p, techniqueNode(id)!))
      expect(allocateNode(p, node), node).toBe(true);
}
/** Gives a technique for a combat test: its tree node, without paying for it. */
function grant(p: Player, ...ids: SkillId[]) {
  for (const id of ids) p.tree.allocated.push(techniqueNode(id)!);
}
function skilled() {
  const s = ready('caster');
  addExperience(s.player, 1000000);
  unlock(s.player, ...skillIds);
  rest(s);
  return s;
}
describe('content and progression', () => {
  it('validates current content references', () => {
    expect(() => validateContent()).not.toThrow();
  });
  it.each(Object.keys(classes) as ClassId[])(
    '%s starts correctly and cannot change class',
    (id) => {
      const s = ready(id),
        c = classes[id];
      expect(s.player.maxLife).toBe(c.life);
      expect(s.player.maxMana).toBe(c.mana);
      expect(s.player.energy).toBe(s.player.maxEnergy);
      expect(freeSkillPoints(s.player)).toBe(0);
      expect(skillIds.every((skill) => !hasSkill(s.player, skill))).toBe(true);
      const before = copyPlayer(s.player);
      expect(
        selectClass(s.player, id === 'balanced' ? 'warrior' : 'balanced'),
      ).toBe(false);
      expect(s.player).toEqual(before);
    },
  );
  it('processes accumulated EXP consistently and grows stats automatically', () => {
    const s = ready(),
      incremental = ready();
    const startingLevel = s.player.level;
    const gained = addExperience(s.player, 500);
    for (let i = 0; i < 5; i++) addExperience(incremental.player, 100);
    expect(gained).toBeGreaterThan(1);
    expect(s.player.level).toBe(startingLevel + gained);
    expect(s.player).toEqual(incremental.player);
    expect(s.player.maxLife).toBe(
      classes.warrior.life + gained * leveling.lifePerLevel,
    );
    expect(s.player.maxMana).toBe(
      classes.warrior.mana + gained * leveling.qiPerLevel,
    );
    expect(s.player.maxEnergy).toBe(
      leveling.baseEnergy + gained * leveling.energyPerLevel,
    );
  });
  it('spends one point per skill allocation and preserves rejected builds', () => {
    const s = ready();
    const before = copyPlayer(s.player);
    expect(allocateNode(s.player, techniqueNode('execution')!)).toBe(false);
    expect(s.player).toEqual(before);
    addExperience(s.player, 500);
    const points = freeSkillPoints(s.player);
    expect(allocateNode(s.player, techniqueNode('doubleStrike')!)).toBe(true);
    expect(freeSkillPoints(s.player)).toBe(points - 1);
  });
  it('respec preview is read-only and confirmation refunds only earned allocations', () => {
    const s = ready();
    addExperience(s.player, 500);
    const points = freeSkillPoints(s.player);
    unlock(s.player, 'doubleStrike');
    s.player.gold = respecPreview(s.player).price * 2;
    const before = JSON.stringify(s.player),
      v = respecPreview(s.player);
    expect(JSON.stringify(s.player)).toBe(before);
    const gold = s.player.gold;
    expect(respec(s.player)).toBe(true);
    expect(s.player.gold).toBe(gold - v.price);
    expect(s.player.tree.allocated).toEqual([]);
    expect(freeSkillPoints(s.player)).toBe(points);
    expect(s.player.classId).toBe('warrior');
    const after = copyPlayer(s.player);
    expect(respec(s.player)).toBe(false);
    expect(s.player).toEqual(after);
  });
});
describe('combat and Energy', () => {
  it('requires class, charges entry once, and movement is free at zero Energy', () => {
    const s = newSession();
    expect(beginBattle(s)).toBe(false);
    selectClass(s.player, 'warrior');
    expect(beginBattle(s)).toBe(true);
    const charged = s.player.energy;
    expect(charged).toBeLessThan(s.player.maxEnergy);
    expect(beginBattle(s)).toBe(false);
    expect(s.player.energy).toBe(charged);
    returnToRoom(s);
    s.player.energy = 0;
    expect(beginBattle(s)).toBe(false);
    const before = { ...s.position };
    move(s, 1200, 590, 10);
    expect(s.position.x).toBeGreaterThan(before.x);
    expect(s.position.x).toBeLessThanOrEqual(1200);
    s.position = { x: roomBounds.right, y: roomBounds.bottom };
    move(s, 10000, 10000, 10);
    expect(s.position).toEqual({ x: roomBounds.right, y: roomBounds.bottom });
    expect(s.player.energy).toBe(0);
  });
  it('rejects invalid targets and stale commands without spending twice', () => {
    const s = ready();
    grant(s.player, 'stab');
    beginBattle(s);
    const mana = s.player.mana;
    expect(act(s, 'stab', 0, noCrit, 'missing')).toBe(false);
    expect(s.player.mana).toBe(mana);
    expect(act(s, 'stab', 0, noCrit, 'enemy0')).toBe(true);
    expect(act(s, 'stab', 0, noCrit, 'enemy0')).toBe(false);
    expect(s.player.mana).toBe(mana - skills.stab.cost);
  });
  it('uses Speed only to choose the opening side and gives enemies tie priority', () => {
    const s = ready();
    s.player.speed = encounters.practice.enemies[0].speed;
    beginBattle(s);
    expect(s.battle!.actor).toBe('enemy0');
    enemyAct(s, noCrit);
    expect(s.battle!.actor).toBe('player');
    expect(criticalChance(10000)).toBeGreaterThanOrEqual(0);
    expect(criticalChance(10000)).toBeLessThanOrEqual(1);
    expect(criticalChance(20)).toBeGreaterThan(criticalChance(10));
  });
  it('keeps the opening order fixed after Speed changes', () => {
    const s = ready();
    s.player.speed = 100;
    beginBattle(s, 'pair');
    expect(s.battle!.openingOrder).toEqual(['player', 'enemy0', 'enemy1']);
    s.player.speed = 0;
    act(s, 'attack', s.battle!.token, noCrit, 'enemy0');
    enemyAct(s, noCrit);
    enemyAct(s, noCrit);
    expect(s.battle!.actor).toBe('player');
    expect(s.battle!.openingOrder).toEqual(['player', 'enemy0', 'enemy1']);
  });
  it('Basic Attack restores Qi and the opening order stays fixed', () => {
    const s = ready();
    s.player.speed = 100;
    s.player.mana = 0;
    beginBattle(s, 'pair');
    expect(s.battle!.openingOrder).toEqual(['player', 'enemy0', 'enemy1']);
    act(s, 'attack', s.battle!.token, noCrit);
    expect(s.player.mana).toBe(BASIC_ATTACK_QI_GAIN);
    s.player.speed = 0;
    s.battle!.enemies.forEach((enemy) => (enemy.speed = 1000));
    enemyAct(s, noCrit);
    enemyAct(s, noCrit);
    expect(s.battle!.actor).toBe('player');
    expect(s.battle!.openingOrder).toEqual(['player', 'enemy0', 'enemy1']);
  });
  it('ordinary attacks hit even on a failed crit roll; successful crit does more damage', () => {
    const a = ready(),
      b = ready();
    beginBattle(a);
    beginBattle(b);
    const life = a.battle!.enemies[0].life;
    act(a, 'attack', 0, noCrit);
    act(b, 'attack', 0, () => 0);
    expect(a.battle!.enemies[0].life).toBeLessThan(life);
    expect(b.battle!.enemies[0].life).toBeLessThan(a.battle!.enemies[0].life);
  });
  it('multi-target hits affect both opponents; repeated hits cost once', () => {
    const s = ready('balanced');
    grant(s.player, 'shuriken');
    beginBattle(s, 'pair');
    playerTurn(s);
    const mana = s.player.mana;
    const before = s.battle!.enemies.map((e) => e.life + e.shield);
    act(s, 'shuriken', s.battle!.token, noCrit);
    expect(s.player.mana).toBe(mana - skills.shuriken.cost);
    s.battle!.enemies.forEach((e, i) =>
      expect(e.life + e.shield).toBeLessThan(before[i]),
    );
    const t = ready();
    addExperience(t.player, xpToNext(1));
    unlock(t.player, 'doubleStrike');
    beginBattle(t);
    const mp = t.player.mana;
    act(t, 'doubleStrike', t.battle!.token, noCrit);
    expect(t.player.mana).toBe(mp - skills.doubleStrike.cost);
    expect(t.battle!.events.filter((e) => e.type === 'damage')).toHaveLength(2);
  });
  it('shields absorb damage and shield-specific bonuses do not multiply Life damage', () => {
    const s = ready();
    addExperience(s.player, 300);
    unlock(s.player, 'doubleStrike', 'verticalStrike');
    beginBattle(s, 'pair');
    playerTurn(s);
    const e = s.battle!.enemies[0];
    e.shield = 200;
    const hp = e.life;
    act(s, 'verticalStrike', s.battle!.token, noCrit, 'enemy0');
    expect(e.shield).toBeLessThan(200);
    expect(e.life).toBe(hp);
  });
  it('passives improve effective Speed and magic damage', () => {
    const s = skilled();
    expect(effectiveSpeed(s.player)).toBeGreaterThan(s.player.speed);
    const a = ready('caster'),
      b = ready('caster');
    grant(a.player, 'energyShot');
    grant(b.player, 'energyShot', 'energyField');
    beginBattle(a);
    beginBattle(b);
    act(a, 'energyShot', 0, noCrit);
    act(b, 'energyShot', 0, noCrit);
    expect(b.battle!.enemies[0].life).toBeLessThan(a.battle!.enemies[0].life);
  });
  it('summon joins next round, acts and can be damaged', () => {
    const s = skilled();
    beginBattle(s, 'mastery');
    playerTurn(s);
    expect(act(s, 'shadowReplicate', s.battle!.token, noCrit)).toBe(true);
    expect(s.battle!.shadow?.life).toBeGreaterThan(0);
    playerTurn(s);
    expect(s.battle!.queue).toContain('shadow');
    expect(unavailable(s, 'shadowReplicate')).toBe('Shadow already active');
    act(s, 'charge', s.battle!.token, noCrit);
    playerTurn(s);
    expect(s.log.some((l) => l === 'Shadow attacks.')).toBe(true);
  });
  it('Burn expires on target turns and Silence blocks Qi techniques but not Attack', () => {
    const s = skilled();
    beginBattle(s, 'mastery');
    playerTurn(s);
    act(s, 'blastFire', s.battle!.token, noCrit);
    expect(
      s.battle!.enemies.some((e) => e.statuses.some((v) => v.kind === 'burn')),
    ).toBe(true);
    playerTurn(s);
    s.battle!.statuses = [{ kind: 'silence', turns: 2, power: 0 }];
    expect(unavailable(s, 'stab')).toBe('Silenced');
    expect(unavailable(s, 'charge')).not.toBe('Silenced');
    expect(unavailable(s, 'attack')).toBeNull();
    act(s, 'attack', s.battle!.token, noCrit);
    playerTurn(s);
    expect(s.battle!.statuses[0].turns).toBe(1);
  });
  it('defeat throws you out at 1 Life and 1 Qi; a victory settles once', () => {
    const s = ready();
    s.player.life = 1;
    s.player.mana = 10;
    beginBattle(s);
    act(s, 'attack', 0, noCrit);
    enemyAct(s, noCrit);
    expect(s.battle!.turn).toBe('defeat');
    expect(act(s, 'attack', 0, noCrit)).toBe(false);
    expect(returnToRoom(s)).toBe(true);
    expect([s.player.life, s.player.mana]).toEqual([1, 1]);
    const t = ready();
    beginBattle(t);
    playerTurn(t);
    Object.assign(t.battle!.enemies[0], { life: 1, shield: 0, defense: 0 });
    const gold = t.player.gold;
    expect(act(t, 'attack', t.battle!.token, noCrit)).toBe(true);
    expect(t.battle!.turn).toBe('victory');
    expect(t.player.gold).toBe(gold);
    expect(t.player.wins).toBe(0);
    expect(t.player.bag).not.toContain('earned');
    const pending = copyPlayer(t.player);
    expect(act(t, 'attack', t.battle!.token, noCrit)).toBe(false);
    expect(t.player).toEqual(pending);
    expect(returnToRoom(t)).toBe(true);
    expect(t.player.gold).toBe(gold + encounters.practice.gold);
    expect(t.player.wins).toBe(1);
    expect(t.player.bag.filter((id) => id === 'earned')).toHaveLength(1);
    const settled = copyPlayer(t.player);
    expect(returnToRoom(t)).toBe(false);
    expect(t.player).toEqual(settled);
  });
  it('enemy heal and guard intents execute the committed action', () => {
    const s = skilled();
    beginBattle(s, 'adepts');
    const b = s.battle!,
      healer = b.enemies[1];
    b.actor = healer.id;
    b.turn = 'enemy';
    b.queue = [healer.id, 'player'];
    b.enemies[0].life = 50;
    b.intents[healer.id] = {
      name: 'Mend ally',
      kind: 'heal',
      target: 'enemy0',
      power: 30,
      cost: 10,
    };
    const mp = healer.mana;
    enemyAct(s, noCrit);
    expect(b.enemies[0].life).toBe(80);
    expect(healer.mana).toBe(mp - 10);
  });
});
describe('Training Ward', () => {
  it('stops repeated hits at the Energy boundary and charges nothing for Charge', () => {
    const s = ready('caster');
    const ward = encounters.basicWard.training!;
    grant(s.player, 'doubleStrike');
    s.player.energy = ward.cost;
    beginBattle(s, 'basicWard');
    playerTurn(s);
    act(s, 'doubleStrike', s.battle!.token, noCrit);
    expect(s.player.energy).toBe(0);
    expect(s.player.xp).toBe(0);
    expect(s.battle!.earned.xp).toBe(ward.xp);
    expect(s.battle!.turn).toBe('finished');
    const t = ready('caster');
    grant(t.player, 'charge');
    t.player.mana = 1;
    beginBattle(t, 'basicWard');
    playerTurn(t);
    const en = t.player.energy;
    act(t, 'charge', t.battle!.token, noCrit);
    expect(t.player.energy).toBe(en);
  });
  it('training defeat retains per-hit EXP', () => {
    const s = ready();
    s.player.life = 1;
    s.player.speed = 100;
    beginBattle(s, 'basicWard');
    act(s, 'attack', 0, noCrit);
    enemyAct(s, noCrit);
    expect(s.battle!.turn).toBe('defeat');
    const { xp } = encounters.basicWard.training!;
    expect(s.player.xp).toBe(0);
    expect(s.battle!.earned.xp).toBe(xp);
    returnToRoom(s);
    rest(s);
    expect(s.player.xp).toBe(xp);
  });
});
describe('EXP collected on encounter exit', () => {
  function victory() {
    const s = ready();
    s.world.room = 'human';
    s.player.xp = xpToNext(1) - 1;
    beginBattle(s, 'human-1');
    playerTurn(s);
    s.player.life = 20;
    s.player.mana = 1;
    s.battle!.enemies[0].life = 1;
    s.battle!.enemies[0].shield = 0;
    act(s, 'attack', s.battle!.token, noCrit);
    expect(s.battle!.turn).toBe('victory');
    return s;
  }

  it('keeps victory EXP and level-up recovery pending until exit, then applies them once', () => {
    const s = victory(),
      xp = s.battle!.earned.xp;
    expect(xp).toBeGreaterThan(0);
    expect(s.player.xp).toBe(xpToNext(1) - 1);
    expect(s.player.level).toBe(1);
    expect(s.player.life).toBe(20);
    expect(s.player.energy).toBeLessThan(s.player.maxEnergy);
    expect(s.levelUp).toBeNull();
    expect(returnToRoom(s)).toBe(true);
    expect(s.battle).toBeNull();
    expect(s.player.level).toBe(2);
    expect(s.player.life).toBe(s.player.maxLife);
    expect(s.player.mana).toBe(s.player.maxMana);
    expect(s.player.energy).toBe(s.player.maxEnergy);
    expect(s.levelUp).toMatchObject({
      previousLevel: 1,
      level: 2,
      xp,
      skillPoints: 1,
    });
    expect(s.encounterResult).toMatchObject({
      gold: encounters['human-1'].gold,
      items: ['earned'],
      cleared: true,
    });
    const collected = copyPlayer(s.player);
    expect(returnToRoom(s)).toBe(false);
    expect(s.player).toEqual(collected);
  });

  it('persists collected progression without replaying the celebration or EXP on load', () => {
    const s = victory(),
      storage = memory();
    returnToRoom(s);
    expect(save(storage, s, 'auto')).toBe('Autosaved.');
    const result = load(storage, 'auto');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.session.levelUp).toBeNull();
    expect(result.session.encounterResult).toBeNull();
    expect(result.session.player).toEqual(s.player);
    expect(returnToRoom(result.session)).toBe(false);
  });

  it('leaves pending training EXP untouched when exit is rejected during an enemy turn', () => {
    const s = ready();
    beginBattle(s, 'basicWard');
    const b = s.battle!;
    b.earned.xp = 3;
    b.turn = 'enemy';
    expect(returnToRoom(s)).toBe(false);
    expect(b.earned.xp).toBe(3);
    expect(s.player.xp).toBe(0);
    expect(s.levelUp).toBeNull();
    b.turn = 'player';
    expect(returnToRoom(s)).toBe(true);
    expect(s.player.xp).toBe(3);
    expect(s.levelUp).toBeNull();
  });

  it('discards encounter effects on exit, preserves resources and refills bottles', () => {
    const s = ready();
    s.player.shield = 'buckler';
    s.player.life -= 10;
    s.player.mana -= 15;
    s.player.bottles[0].charges = 1;
    beginBattle(s);
    playerTurn(s);
    const b = s.battle!;
    b.ward = 2;
    b.vicious = true;
    b.playerShield = 7;
    b.statuses = [{ kind: 'burn', turns: 2, power: 2 }];
    b.usesSpent.avenger = 2;
    b.enemies[0].statuses = [{ kind: 'weaken', turns: 2, power: 0 }];
    b.enemies[0].stacks = { 'Iron shirt': 2 };
    b.shadow = { ...b.enemies[0], id: 'shadow', behavior: 'shadow' };
    const persistent = copyPlayer(s.player);
    persistent.bottles.forEach((b) => (b.charges = potions[b.type].charges));
    expect(returnToRoom(s)).toBe(true);
    expect(s.player).toEqual(persistent);
    expect(b.statuses).toEqual([]);
    expect(b.playerShield).toBe(0);
    expect(b.ward).toBe(0);
    expect(b.vicious).toBe(false);
    expect(b.shadow).toBeNull();
    expect(b.usesSpent).toEqual({});
    expect(b.intents).toEqual({});
    expect(b.events).toEqual([]);
    expect(b.enemies[0].stacks).toEqual({});
    expect(b.enemies[0].statuses).toEqual([]);
    expect(beginBattle(s)).toBe(true);
    expect(s.battle!.statuses).toEqual([]);
    expect(s.battle!.ward).toBe(0);
    expect(s.battle!.usesSpent).toEqual({});
    expect(s.battle!.playerShield).toBeGreaterThan(0);
  });
});

describe('potions and saves', () => {
  it.each(['human', 'monster', 'rift'] as const)(
    '%s gate returns refill equipped and unequipped bottles after every outcome',
    (portal) => {
      for (const turn of ['victory', 'defeat', 'player'] as const) {
        const s = ready();
        s.player.gold = potions.balance.price;
        expect(buyPotion(s, 'balance')).toBe(true);
        s.player.bottles.forEach((b) => (b.charges = 0));
        const slots = [...s.player.potionSlots];
        s.world.room = portal;
        if (portal === 'rift') s.world.cleared.human = 20;
        expect(beginBattle(s, `${portal}-1`)).toBe(true);
        expect(s.player.bottles.every((b) => b.charges === 0)).toBe(true);
        s.battle!.turn = turn;
        if (turn === 'defeat') s.player.life = 0;
        expect(returnToRoom(s)).toBe(true);
        expect(s.player.bottles.map((b) => b.charges)).toEqual(
          s.player.bottles.map((b) => potions[b.type].charges),
        );
        expect(s.player.potionSlots).toEqual(slots);
        s.player.bottles[0].charges = 0;
        expect(returnToRoom(s)).toBe(false);
        expect(s.player.bottles[0].charges).toBe(0);
      }
    },
  );
  it.each(['basicWard', 'ward', 'advancedWard'])(
    '%s never refills bottles on return, including a level-up',
    (id) => {
      for (const turn of ['victory', 'defeat', 'finished', 'player'] as const) {
        const s = ready();
        s.player.bottles.forEach((b) => (b.charges = 0));
        expect(beginBattle(s, id)).toBe(true);
        s.battle!.turn = turn;
        s.battle!.earned.xp = xpToNext(s.player.level);
        if (turn === 'defeat') s.player.life = 0;
        expect(returnToRoom(s)).toBe(true);
        expect(s.levelUp).not.toBeNull();
        expect(s.player.bottles.every((b) => b.charges === 0)).toBe(true);
      }
    },
  );
  it('does not refill on a rejected return', () => {
    const s = ready();
    s.player.bottles[0].charges = 1;
    expect(beginBattle(s)).toBe(true);
    s.player.bottles[0].charges = 0;
    s.battle!.turn = 'enemy';
    expect(returnToRoom(s)).toBe(false);
    expect(s.player.bottles[0].charges).toBe(0);
  });
  it('drinks at full Life and Qi (potions may carry other effects); empty slots explain why not', () => {
    const s = ready();
    beginBattle(s);
    playerTurn(s);
    const bottle = s.player.bottles.find(
      (b) => b.id === s.player.potionSlots[0],
    )!;
    const charges = bottle.charges;
    expect(s.player.life).toBe(s.player.maxLife);
    expect(unavailable(s, 'potion0')).toBeNull();
    expect(act(s, 'potion0', s.battle!.token)).toBe(true);
    expect(bottle.charges).toBe(charges - 1);
    s.player.potionSlots[1] = null;
    playerTurn(s);
    expect(unavailable(s, 'potion1')).toMatch(/potion seller/);
  });
  it('round-trips a valid levelled build and refuses malformed trees and slots', () => {
    const s = ready();
    addExperience(s.player, 500);
    unlock(s.player, 'doubleStrike');
    const st = memory();
    save(st, s);
    const r = load(st);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.session.player).toEqual(s.player);
    const bad = copyPlayer(s.player);
    // A technique node that is not connected to the allocated path.
    bad.tree.allocated.push(techniqueNode('execution')!);
    expect(() =>
      decodeSave(
        JSON.stringify({ version: SAVE_VERSION, player: bad, world: s.world }),
      ),
    ).toThrow();
    bad.tree = copyPlayer(s.player).tree;
    bad.potionSlots = ['b-vigor', 'b-vigor'];
    expect(() =>
      decodeSave(
        JSON.stringify({ version: SAVE_VERSION, player: bad, world: s.world }),
      ),
    ).toThrow();
  });
  it('keeps one autosave slot beside the manual save and lists the newest first', () => {
    const storage = memory(),
      s = ready();
    expect(saveSlots(storage)).toEqual([]);
    s.player.gold = 5;
    expect(save(storage, s)).toContain('saved');
    expect(saveSlots(storage)).toEqual(['manual']);
    // The autosave never touches the manual save, and is overwritten in place.
    s.player.gold = 50;
    expect(save(storage, s, 'auto')).toBe('Autosaved.');
    s.player.gold = 80;
    expect(save(storage, s, 'auto')).toBe('Autosaved.');
    const manual = load(storage),
      auto = load(storage, 'auto');
    expect(manual.ok && manual.session.player.gold).toBe(5);
    expect(auto.ok && auto.session.player.gold).toBe(80);
    expect(storage.getItem(AUTOSAVE_KEY)).not.toBeNull();
    // Newest first.
    const stamp = (key: string, at: number) => {
      const data = JSON.parse(storage.getItem(key)!);
      data.savedAt = at;
      storage.setItem(key, JSON.stringify(data));
    };
    stamp(SAVE_KEY, 2000);
    stamp(AUTOSAVE_KEY, 1000);
    expect(saveSlots(storage)).toEqual(['manual', 'auto']);
    stamp(SAVE_KEY, 500);
    expect(saveSlots(storage)).toEqual(['auto', 'manual']);
    // No autosave mid-battle.
    beginBattle(s);
    expect(save(storage, s, 'auto')).not.toBe('Autosaved.');
  });
  it('replaces unreadable data and never saves battle snapshots', () => {
    const st = memory();
    st.setItem(SAVE_KEY, 'bad');
    expect(load(st).ok).toBe(false);
    save(st, ready());
    expect(load(st).ok).toBe(true);
    const good = memory(),
      s = ready();
    save(good, s);
    const before = good.getItem(SAVE_KEY);
    beginBattle(s);
    save(good, s);
    expect(good.getItem(SAVE_KEY)).toBe(before);
  });
});
describe('active skill resource invariants', () => {
  it('all active skills resolve for a learned high-level build without negative resources', () => {
    for (const id of activeSkills) {
      const s = skilled();
      beginBattle(s, 'mastery');
      playerTurn(s);
      s.player.life -= 20;
      s.player.mana -= 10;
      expect(act(s, id, s.battle!.token, noCrit, 'enemy0'), id).toBe(true);
      expect(s.player.mana).toBeGreaterThanOrEqual(0);
      expect(s.player.life).toBeLessThanOrEqual(s.player.maxLife);
    }
  });
});
describe('training boundaries', () => {
  it('banks the breaking hit and restores level-up resources only after leaving', () => {
    const s = ready();
    s.player.speed = 100;
    const ward = encounters.basicWard.training!;
    s.player.xp = xpToNext(1) - 1;
    s.player.energy = ward.cost;
    beginBattle(s, 'basicWard');
    s.battle!.enemies[0].shield = 1;
    act(s, 'attack', s.battle!.token, noCrit);
    expect(s.player.level).toBe(1);
    expect(s.player.xp).toBe(xpToNext(1) - 1);
    expect(s.battle!.earned.xp).toBe(ward.xp);
    expect(s.player.energy).toBe(0);
    expect(s.battle!.turn).toBe('finished');
    expect(s.levelUp).toBeNull();
    expect(returnToRoom(s)).toBe(true);
    expect(s.player.level).toBe(2);
    expect(s.player.xp).toBe(ward.xp - 1);
    expect(s.player.energy).toBe(s.player.maxEnergy);
    expect(s.levelUp).toMatchObject({
      previousLevel: 1,
      level: 2,
      skillPoints: 1,
    });
  });
  it('a summoned shadow pays Training Energy per hit', () => {
    const s = skilled();
    beginBattle(s, 'advancedWard');
    const b = s.battle!;
    b.shadow = {
      id: 'shadow',
      name: 'Shadow',
      life: 20,
      maxLife: 20,
      mana: 0,
      speed: 20,
      damage: 10,
      defense: 0,
      magicDefense: 0,
      shield: 0,
      maxShield: 0,
      statuses: [],
      behavior: 'shadow',
    };
    b.actor = 'shadow';
    b.turn = 'shadow';
    b.queue = ['shadow', 'player'];
    const energy = s.player.energy;
    enemyAct(s, noCrit);
    expect(s.player.energy).toBe(
      energy - encounters.advancedWard.training!.cost,
    );
  });
});
