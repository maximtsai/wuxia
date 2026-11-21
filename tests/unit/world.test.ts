import { describe, it, expect } from 'vitest';
import {
  rooms,
  interactables,
  doorways,
  doorwayInteractRadius,
  nearestInteractable,
  type ExitDirection,
  campaign,
  newWorld,
  validateWorld,
  FULL_RECOVERY_PRICE,
  type RoomId,
} from '../../src/content/world';
import {
  travel,
  travelReason,
  nearbyDoorway,
  travelThroughDoorway,
  delivery,
  buyWeapon,
} from '../../src/core/world';
import {
  newSession,
  beginBattle,
  entryReason,
  act,
  enemyAct,
  returnToRoom,
  equip,
  retryPrepared,
  move,
  rest,
  restReason,
  recoveryPrice,
  eat,
  eatReason,
} from '../../src/core/session';
import { selectClass } from '../../src/core/progression';
import { MAX_FRAME_SECONDS, approach, frameSeconds } from '../../src/core/time';
import { weapons, foods } from '../../src/content/catalog';
import { decodeSave, save, SAVE_KEY } from '../../src/platform/save';
const ready = () => {
  const s = newSession();
  selectClass(s.player, 'warrior');
  return s;
};
describe('frame pacing', () => {
  it('reports real seconds above the floor and caps longer frames', () => {
    expect(frameSeconds(1000 / 60)).toBeCloseTo(1 / 60, 9);
    expect(frameSeconds(1000 / 30)).toBeCloseTo(1 / 30, 9);
    expect(frameSeconds(1000 / 15)).toBeCloseTo(MAX_FRAME_SECONDS, 9);
    // A stalled frame counts as one slow frame, never a leap forward.
    expect(frameSeconds(5000)).toBe(MAX_FRAME_SECONDS);
    expect(frameSeconds(-5)).toBe(0);
  });
  it('eases the same amount per second at any step size', () => {
    const ease = (frames: number) => {
      let v = 0;
      for (let i = 0; i < frames; i++) v += (1 - v) * approach(1 / frames, 6);
      return v;
    };
    // One second of easing at rate 6, taken in 60, 30 or 15 steps.
    for (const frames of [60, 30, 15])
      expect(ease(frames)).toBeCloseTo(1 - Math.exp(-6), 9);
  });
});
describe('temple and campaign', () => {
  it('walks the same distance per second from 60 fps down to 15', () => {
    const walk = (frames: number, seconds: number) => {
      const s = ready();
      s.world.room = 'entry';
      s.position = { x: 400, y: 700 };
      for (let i = 0; i < frames; i++) move(s, 1400, 700, seconds / frames);
      return s.position.x - 400;
    };
    // One second of travel: identical at 60, 30 and 15 fps.
    for (const fps of [60, 30, 15]) expect(walk(fps, 1)).toBeCloseTo(270, 6);
    // Below the floor the world slows rather than leaping: 8 fps covers eight
    // frames' worth of capped time, not a full second.
    expect(walk(8, 1)).toBeCloseTo(270 * 8 * MAX_FRAME_SECONDS, 6);
  });
  it('walking through each connected doorway arrives at its reciprocal entrance without bouncing back', () => {
    for (const [from, room] of Object.entries(rooms)) {
      for (const [direction, to] of Object.entries(room.exits)) {
        const s = ready();
        s.world.room = from as RoomId;
        s.world.cleared.human = 20;
        s.player.energy = 0;
        const exit = doorways[direction as ExitDirection];
        s.position = { ...exit.arrival };
        for (let i = 0; i < 100 && s.world.room === from; i++)
          move(s, exit.x, exit.y, 0.05);
        expect(s.world.room).toBe(to);
        const reverse = Object.entries(rooms[to as RoomId].exits).find(
          ([, id]) => id === from,
        )!;
        expect(s.position).toEqual(
          doorways[reverse[0] as ExitDirection].arrival,
        );
        expect(s.player.energy).toBe(0);
        expect(travelThroughDoorway(s)).toBe(false);
        expect(s.world.room).toBe(to);
      }
    }
  });
  it('walking cannot cross locked or absent exits, or travel during combat', () => {
    const s = ready();
    for (const direction of ['down', 'left'] as const) {
      s.position = { ...doorways[direction].arrival };
      for (let i = 0; i < 100; i++)
        move(s, doorways[direction].x, doorways[direction].y, 0.05);
      expect(s.world.room).toBe('entry');
    }
    s.position = { x: doorways.up.x, y: doorways.up.y };
    beginBattle(s);
    expect(travelThroughDoorway(s)).toBe(false);
    move(s, doorways.up.x, doorways.up.y - 10, 0.05);
    expect(s.world.room).toBe('entry');
  });
  it('exit buttons use the same reciprocal arrival position', () => {
    const s = ready();
    expect(travel(s, 'potions')).toBe(true);
    expect(s.position).toEqual(doorways.down.arrival);
    expect(travel(s, 'human')).toBe(true);
    expect(s.position).toEqual(doorways.right.arrival);
  });
  it('finds connected entrances in hint range while keeping travel locks', () => {
    const s = ready();
    s.position = { x: doorways.up.x, y: doorways.up.y + doorwayInteractRadius };
    expect(nearbyDoorway(s)).toBeNull();
    s.position.y--;
    expect(nearbyDoorway(s)).toEqual({
      direction: 'up',
      destination: 'potions',
    });
    // The shortcut is available before crossing the automatic walk threshold.
    expect(travelThroughDoorway(s)).toBe(false);
    expect(travel(s, nearbyDoorway(s)!.destination)).toBe(true);
    expect(s.position).toEqual(doorways.down.arrival);
    expect(nearbyDoorway(s)).toEqual({
      direction: 'down',
      destination: 'entry',
    });

    s.world.room = 'entry';
    s.position = { ...doorways.left.arrival };
    expect(nearbyDoorway(s)).toBeNull();
    s.position = { ...doorways.down.arrival };
    const locked = nearbyDoorway(s)!;
    expect(locked.destination).toBe('ending');
    expect(travelReason(s, locked.destination)).toBe(
      'Complete all 20 Human Gateway stages',
    );
    expect(travel(s, locked.destination)).toBe(false);
    expect(s.world.room).toBe('entry');
  });
  it('informational scenery does not claim the interaction key', () => {
    expect(nearestInteractable('ending', { x: 800, y: 420 })).toBeNull();
    expect(nearestInteractable('potions', { x: 470, y: 690 })?.id).toBe('well');
  });
  it('matches map connections, is reciprocal, and reaches every room', () => {
    validateWorld();
    expect(rooms.potions.exits).toEqual({
      down: 'entry',
      left: 'human',
      right: 'merchant',
    });
    expect(rooms.statue.exits).toEqual({
      down: 'advanced',
      left: 'riftEntry',
      right: 'monster',
    });
    const seen = new Set<string>();
    const walk = (id: RoomId) => {
      if (seen.has(id)) return;
      seen.add(id);
      Object.values(rooms[id].exits).forEach((v) => walk(v as RoomId));
    };
    walk('entry');
    expect(seen.size).toBe(13);
    expect(Object.keys(campaign)).toHaveLength(35);
  });
  it('blocks disconnected/locked exits and allows free zero-Energy travel', () => {
    const s = ready();
    s.player.energy = 0;
    expect(travel(s, 'ending')).toBe(false);
    expect(travel(s, 'library')).toBe(false);
    expect(travel(s, 'potions')).toBe(true);
    expect(s.player.energy).toBe(0);
    s.world.room = 'riftEntry';
    expect(travel(s, 'rift')).toBe(false);
    s.world.cleared.human = 20;
    expect(travel(s, 'rift')).toBe(true);
    s.world.room = 'entry';
    expect(travel(s, 'ending')).toBe(true);
    expect(s.world.endingSeen).toBe(true);
  });
  it('gates portal order and settles Human clearance once with no replay', () => {
    const s = ready();
    expect(beginBattle(s, 'human-1')).toBe(false);
    s.world.room = 'human';
    expect(beginBattle(s, 'human-2')).toBe(false);
    expect(s.player.energy).toBe(50);
    expect(beginBattle(s, 'human-1')).toBe(true);
    s.battle!.enemies[0].life = 1;
    act(s, 'attack', s.battle!.token, () => 0.99);
    expect(s.world.cleared.human).toBe(0);
    // Victory banks rewards; leaving the portal commits clearance and loot.
    expect(s.battle!.earned).toMatchObject({
      gold: campaign['human-1'].gold,
      xp: campaign['human-1'].xp,
      cleared: true,
    });
    const gold = s.player.gold;
    expect(act(s, 'attack', s.battle!.token)).toBe(false);
    expect(s.player.gold).toBe(gold);
    returnToRoom(s);
    expect(s.world.cleared.human).toBe(1);
    expect(s.player.gold).toBe(gold + campaign['human-1'].gold);
    expect(s.encounterResult).toMatchObject({
      cleared: true,
      nextStage: 'human-2',
    });
    expect(entryReason(s, 'human-1')).toMatch(/cannot be replayed/);
    expect(beginBattle(s, 'human-1')).toBe(false);
    expect(beginBattle(s, 'human-2')).toBe(true);
  });
  it('Monster Portal stages stay replayable without advancing clearance', () => {
    const s = ready();
    s.world.room = 'monster';
    s.world.cleared.monster = 1;
    expect(entryReason(s, 'monster-1')).toBeNull();
    expect(beginBattle(s, 'monster-1')).toBe(true);
    s.battle!.enemies.forEach((e) => Object.assign(e, { life: 0, shield: 0 }));
    s.battle!.enemies[0].life = 1;
    s.battle!.enemies[0].defense = 0;
    s.battle!.actor = 'player';
    s.battle!.turn = 'player';
    s.battle!.queue = ['player'];
    expect(act(s, 'attack', s.battle!.token, () => 0.99, 'enemy0')).toBe(true);
    expect(s.battle!.turn).toBe('victory');
    expect(s.world.cleared.monster).toBe(1);
  });
  it('defeat and prepared retry cannot grant clearance', () => {
    const s = ready();
    s.world.room = 'human';
    s.player.life = 1;
    beginBattle(s, 'human-1');
    act(s, 'attack', s.battle!.token, () => 0.99);
    enemyAct(s, () => 0.99);
    expect(s.battle!.turn).toBe('defeat');
    expect(s.world.cleared.human).toBe(0);
    expect(retryPrepared(s)).toBe(true);
    expect(s.player.energy).toBe(40);
    expect(s.world.cleared.human).toBe(0);
  });
  it('settling the final Human victory opens the ending and Rift', () => {
    const s = ready();
    s.world.room = 'human';
    s.world.cleared.human = 19;
    beginBattle(s, 'human-20');
    const b = s.battle!;
    // Exercise settlement with a controlled final hit, independent of boss tuning.
    b.actor = 'player';
    b.turn = 'player';
    b.queue = ['player'];
    b.enemies.forEach((e, i) =>
      Object.assign(e, { life: i === 0 ? 1 : 0, shield: 0, defense: 0 }),
    );
    expect(act(s, 'attack', b.token, () => 0.99, 'enemy0')).toBe(true);
    expect(b.turn).toBe('victory');
    expect(s.world.cleared.human).toBe(19);
    returnToRoom(s);
    expect(s.world.cleared.human).toBe(20);
    expect(s.encounterResult!.templeUnlocked).toBe(true);
    s.world.room = 'entry';
    expect(travel(s, 'ending')).toBe(true);
    s.world.room = 'riftEntry';
    expect(travel(s, 'rift')).toBe(true);
  });
  it('delivery pays once at the Library and can be repeated from merchant', () => {
    const s = ready();
    expect(delivery(s)).toBe(false);
    s.world.room = 'merchant';
    expect(delivery(s)).toBe(true);
    expect(delivery(s)).toBe(false);
    expect(s.player.gold).toBe(0);
    s.world.room = 'library';
    expect(delivery(s)).toBe(true);
    const paid = s.player.gold;
    expect(paid).toBeGreaterThan(0);
    expect(delivery(s)).toBe(false);
    expect(s.player.gold).toBe(paid);
    s.world.room = 'merchant';
    expect(delivery(s)).toBe(true);
  });
  it('shops enforce stock, gold, ownership, and equipment requirements', () => {
    const s = ready();
    s.player.gold = weapons.tempered.price + weapons.focus.price;
    s.player.strength = weapons.tempered.strength - 1;
    expect(buyWeapon(s, 'tempered')).toBe(false);
    s.world.room = 'advanced';
    expect(buyWeapon(s, 'tempered')).toBe(true);
    expect(s.player.gold).toBe(weapons.focus.price);
    expect(buyWeapon(s, 'tempered')).toBe(false);
    expect(equip(s, 'tempered')).toBe(false);
    expect(buyWeapon(s, 'focus')).toBe(true);
    expect(equip(s, 'focus')).toBe(true);
  });
  it('v5 roundtrips world and gear, v3 starts at Entry, invalid unlocks preserve saves', () => {
    const s = ready();
    s.world.room = 'library';
    s.world.delivery = true;
    s.world.cleared.human = 7;
    s.player.inventory.push('focus');
    let raw = '';
    const storage = {
      getItem: () => raw || null,
      setItem: (_k: string, v: string) => {
        raw = v;
      },
    };
    expect(save(storage, s)).toContain('saved');
    expect(JSON.parse(raw).version).toBe(5);
    expect(decodeSave(raw).world).toEqual(s.world);
    expect(decodeSave(raw).player.inventory).toContain('focus');
    expect(decodeSave(raw).player.tree.origin).toBe('warrior');
    const legacyV4 = JSON.parse(raw);
    legacyV4.version = 4;
    delete legacyV4.player.tree;
    expect(decodeSave(JSON.stringify(legacyV4)).player.tree).toEqual({
      origin: 'warrior',
      allocated: [],
      masteries: {},
    });
    expect(
      decodeSave(JSON.stringify({ version: 3, player: s.player })).world,
    ).toEqual(newWorld());
    const invalid = JSON.parse(raw);
    invalid.world.endingSeen = true;
    raw = JSON.stringify(invalid);
    expect(() => decodeSave(raw)).toThrow();
    const old = raw;
    expect(save(storage, s)).toContain('left untouched');
    expect(raw).toBe(old);
    expect(SAVE_KEY).toBe('rpg.phase1.save');
  });
  it('the Keeper charges once for full recovery and leaves bottle charges alone', () => {
    const s = ready();
    s.player.gold = FULL_RECOVERY_PRICE * 2;
    expect(restReason(s)).toBe('Already fully restored');
    expect(rest(s)).toBe(false);
    expect(s.player.gold).toBe(FULL_RECOVERY_PRICE * 2);
    s.player.life = 1;
    s.player.mana = s.player.energy = 0;
    s.player.bottles[0].charges = 1;
    expect(recoveryPrice(s)).toBe(FULL_RECOVERY_PRICE);
    expect(rest(s)).toBe(true);
    expect(s.player.gold).toBe(FULL_RECOVERY_PRICE);
    expect(s.player.life).toBe(s.player.maxLife);
    expect(s.player.mana).toBe(s.player.maxMana);
    expect(s.player.energy).toBe(s.player.maxEnergy);
    expect(s.player.bottles[0].charges).toBe(1);
    expect(rest(s)).toBe(false);
    expect(s.player.gold).toBe(FULL_RECOVERY_PRICE);
    beginBattle(s, 'practice');
    expect(rest(s)).toBe(false);
    expect(restReason(s)).toBe('Return to the room first');
    expect(s.player.gold).toBe(FULL_RECOVERY_PRICE);
  });
  it.each([
    [0, 0],
    [FULL_RECOVERY_PRICE - 1, FULL_RECOVERY_PRICE - 1],
    [FULL_RECOVERY_PRICE, 0],
    [FULL_RECOVERY_PRICE + 1, 1],
  ])(
    'recovery with %i gold leaves %i after the fee or full waiver',
    (gold, remaining) => {
      const s = ready();
      s.player.gold = gold;
      s.player.energy = 0;
      expect(rest(s)).toBe(true);
      expect(s.player.gold).toBe(remaining);
      expect(s.player.energy).toBe(s.player.maxEnergy);
    },
  );
  it('keeps recovery unlimited and ignores the retired limit in older saves', () => {
    const s = ready();
    for (let i = 0; i < 12; i++) {
      s.player.energy = 0;
      expect(rest(s)).toBe(true);
    }
    s.player.life = 1;
    let raw = '';
    const storage = {
      getItem: () => raw || null,
      setItem: (_k: string, v: string) => {
        raw = v;
      },
    };
    save(storage, s);
    expect(decodeSave(raw).world).not.toHaveProperty('restoresUsed');
    const legacy = JSON.parse(raw);
    legacy.world.restoresUsed = 10;
    const loaded = decodeSave(JSON.stringify(legacy));
    expect(loaded.world).not.toHaveProperty('restoresUsed');
    expect(rest(loaded)).toBe(true);
    expect(loaded.player.life).toBe(loaded.player.maxLife);
  });
  it('offers full recovery only through the Keeper, with saving left to the monk', () => {
    expect(
      interactables.entry.find((o) => o.id === 'keeper')!.actions,
    ).toContain('rest');
    expect(interactables.entry.find((o) => o.id === 'monk')!.actions).toEqual([
      'save',
    ]);
    const s = ready();
    s.world.room = 'potions';
    s.player.energy = 0;
    s.player.gold = FULL_RECOVERY_PRICE;
    expect(rest(s)).toBe(false);
    expect(restReason(s)).toContain('Keeper');
    expect(s.player.gold).toBe(FULL_RECOVERY_PRICE);
  });
  it('food costs gold, restores mostly Energy, caps at max and is never wasted', () => {
    const s = ready();
    for (const f of Object.values(foods))
      expect(f.energy).toBeGreaterThan(f.life + f.mana);
    expect(eatReason(s, 'riceBall')).toBe(`Needs ${foods.riceBall.price} gold`);
    s.player.gold = 100;
    expect(eatReason(s, 'riceBall')).toBe('Already fully restored');
    s.player.energy = 0;
    s.player.life = s.player.maxLife - 1;
    expect(eat(s, 'feast')).toBe(true);
    expect(s.player.gold).toBe(100 - foods.feast.price);
    expect(s.player.energy).toBe(
      Math.min(s.player.maxEnergy, foods.feast.energy),
    );
    expect(s.player.life).toBe(s.player.maxLife); // capped, not overfilled
    expect(eat(s, 'unknown' as never)).toBe(false);
  });
});
