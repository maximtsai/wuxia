import {
  rooms,
  doorways,
  doorwayRadius,
  doorwayInteractRadius,
  type ExitDirection,
  portals,
  portalStage,
  type RoomId,
  type PortalId,
  ERRAND_FROM_SEALS,
  ERRAND_REWARD,
  SWORDSMAN_GIFT,
  teaPrice,
  roomObjects,
  SUPPER_PRICE,
  SUPPER_TIP,
  WATCH_POT,
  watchBets,
  guardOffDuty,
  sealRecordReady,
  SEAL_RECORD_REWARD,
} from '../content/world';
import { itemPrice, type ItemId } from '../content/catalog';
import { DELIVERY_PAY } from '../content/balance';
import { shops } from '../content/data/items.js';
import { bagFull, giveItem, needsGold, owns } from './progression';
import type { Session } from './types';
import { t } from '../text';
function roomLock(s: Session, to: string) {
  return (to === 'ending' || to === 'rift') &&
    s.world.cleared.human < portals.human.count
    ? t('action.climb.sealed')
    : null;
}

export function travelReason(s: Session, to: string): string | null {
  if (s.battle) return 'Return from combat first';
  if (!s.player.classId) return 'Choose a class first';
  if (!Object.values(rooms[s.world.room].exits).includes(to as never))
    return 'No connecting exit';
  return roomLock(s, to);
}

/** The first unlocked exit along a shortest route to the tracked room. */
export function doorwayToward(
  s: Session,
  destination: RoomId,
): ExitDirection | null {
  const from = s.world.room;
  if (from === destination || s.battle || !s.player.classId) return null;
  const seen = new Set<RoomId>([from]);
  const queue: { room: RoomId; direction: ExitDirection | null }[] = [
    { room: from, direction: null },
  ];
  for (const { room, direction } of queue) {
    if (room === destination) return direction;
    for (const [exit, next] of Object.entries(rooms[room].exits)) {
      if (seen.has(next) || roomLock(s, next)) continue;
      seen.add(next);
      queue.push({
        room: next,
        direction: direction ?? (exit as ExitDirection),
      });
    }
  }
  return null;
}
export function travel(s: Session, to: RoomId) {
  if (travelReason(s, to)) return false;
  const entrance = Object.entries(rooms[to].exits).find(
    ([, room]) => room === s.world.room,
  );
  if (!entrance) return false;
  s.world.room = to;
  s.position = { ...doorways[entrance[0] as ExitDirection].arrival };
  if (to === 'ending') s.world.endingSeen = true;
  return true;
}
export function travelThroughDoorway(s: Session) {
  for (const [direction, to] of Object.entries(rooms[s.world.room].exits)) {
    const doorway = doorways[direction as ExitDirection];
    if (
      Math.hypot(s.position.x - doorway.x, s.position.y - doorway.y) <=
      doorwayRadius
    )
      return travel(s, to as RoomId);
  }
  return false;
}
/** Includes locked exits so an attempted interaction can explain the lock. */
export function nearbyDoorway(s: Session) {
  let nearest: { direction: ExitDirection; destination: RoomId } | null = null;
  let distance = doorwayInteractRadius;
  for (const [direction, destination] of Object.entries(
    rooms[s.world.room].exits,
  )) {
    const doorway = doorways[direction as ExitDirection];
    const d = Math.hypot(s.position.x - doorway.x, s.position.y - doorway.y);
    if (d < distance) {
      nearest = {
        direction: direction as ExitDirection,
        destination: destination as RoomId,
      };
      distance = d;
    }
  }
  return nearest;
}
export function campaignReason(s: Session, id: string) {
  const stage = portalStage(id);
  if (!stage) return null;
  if (stage.stage < 1 || stage.stage > portals[stage.portal].count)
    return 'Unknown stage';
  if (s.world.room !== stage.portal) return 'Visit the corresponding portal';
  if (stage.portal === 'rift' && s.world.cleared.human < portals.human.count)
    return 'Complete the Human Gateway first';
  if (stage.stage > s.world.cleared[stage.portal] + 1)
    return 'Clear the previous stage first';
  // Every portal is a steady climb: each stage is cleared once, in order.
  if (stage.stage <= s.world.cleared[stage.portal])
    return 'Cleared · stages cannot be replayed';
  return null;
}
export function completeStage(s: Session, id: string) {
  const v = portalStage(id);
  if (!v || v.stage !== s.world.cleared[v.portal] + 1) return false;
  s.world.cleared[v.portal] = v.stage;
  return true;
}
export function delivery(s: Session) {
  if (s.battle || !s.player.classId) return false;
  if (s.world.room === 'merchant' && !s.world.delivery) {
    s.world.delivery = true;
    return true;
  }
  if (s.world.room === 'library' && s.world.delivery) {
    s.world.delivery = false;
    if (s.world.trackedErrand === 'parcel') delete s.world.trackedErrand;
    s.world.deliveries++;
    s.player.gold += DELIVERY_PAY;
    return true;
  }
  return false;
}

export function collectSealRecord(s: Session) {
  const { world } = s;
  const guardRoom = guardOffDuty(world) ? 'upstairs' : 'human';
  if (
    s.battle ||
    !s.player.classId ||
    world.room !== guardRoom ||
    !sealRecordReady(world)
  )
    return false;
  world.sealRecord = 'carrying';
  return true;
}

export function fileSealRecord(s: Session) {
  const { world } = s;
  if (
    s.battle ||
    !s.player.classId ||
    world.room !== 'library' ||
    world.sealRecord !== 'carrying'
  )
    return false;
  world.sealRecord = 'filed';
  if (world.trackedErrand === 'seal-record') delete world.trackedErrand;
  s.player.gold += SEAL_RECORD_REWARD;
  return true;
}
/**
 * The Gate Guard's errand, one step per call, each only in the room of the
 * person concerned: he hands over his letter once half the Human Gateway
 * seals are broken, the Tea Lady takes it and sends an answer, and he pays
 * for the answer. Then she sends a flask of tea down to him. It all happens
 * once.
 */
export function errand(s: Session) {
  if (s.battle || !s.player.classId) return false;
  const w = s.world;
  if (
    w.room === 'human' &&
    w.errand === 'none' &&
    w.cleared.human >= ERRAND_FROM_SEALS
  )
    w.errand = 'carrying';
  else if (w.room === 'upstairs' && w.errand === 'carrying')
    w.errand = 'answered';
  else if (w.room === 'human' && w.errand === 'answered') {
    w.errand = 'done';
    s.player.gold += ERRAND_REWARD;
  }
  // Her turn: a flask of tea goes down to him. From then her tea is free
  // (`teaPrice`), and he comes up once every seal is broken.
  else if (w.room === 'upstairs' && w.errand === 'done') w.errand = 'flask';
  else if (w.room === 'human' && w.errand === 'flask') w.errand = 'served';
  else return false;
  if (w.errand === 'served' && w.trackedErrand === 'tea')
    delete w.trackedErrand;
  return true;
}
/**
 * A cup of the Tea Lady's tea, in her room: paid for now, and good for the
 * start of the next fight (`beginBattle`). One cup at a time.
 */
export function tea(s: Session) {
  const w = s.world,
    price = teaPrice(w);
  if (
    s.battle ||
    !s.player.classId ||
    w.room !== 'upstairs' ||
    w.tea ||
    s.player.gold < price
  )
    return false;
  s.player.gold -= price;
  w.tea = true;
  return true;
}
/**
 * The Temple Guards' quest, one step per call, each only in the room of the
 * people concerned (`watchSteps` in content/world.ts). Supper is asked for in
 * their hall, bought at the Food Seller's and paid back on delivery; then
 * each bet is taken in the hall once enough seals are broken, answered in the
 * room of whoever knows, and settled back in the hall. The third pays out
 * the pot.
 */
export function watch(s: Session) {
  if (s.battle || !s.player.classId) return false;
  const w = s.world,
    p = s.player,
    hall = w.room === 'statue';
  if (w.watch === 'none' && hall) w.watch = 'hungry';
  else if (w.watch === 'hungry' && w.room === 'potions') {
    if (p.gold < SUPPER_PRICE) return false;
    p.gold -= SUPPER_PRICE;
    w.watch = 'supper';
  } else if (w.watch === 'supper' && hall) {
    p.gold += SUPPER_PRICE + SUPPER_TIP;
    w.watch = 'fed';
  } else {
    const at = w.watch,
      bet = watchBets.find(
        (b) => b.ready === at || b.asked === at || b.known === at,
      );
    if (!bet) return false;
    if (bet.ready === at && hall && w.cleared.human >= bet.seals)
      w.watch = bet.asked;
    else if (bet.asked === at && w.room === bet.room) w.watch = bet.known;
    else if (bet.known === at && hall) {
      w.watch = bet.done;
      if (bet.done === 'settled') {
        p.gold += WATCH_POT;
        if (w.trackedErrand === 'watch') delete w.trackedErrand;
      }
    } else return false;
  }
  return true;
}
/**
 * The Resting Swordsman's sword, handed over once, in his room, when every
 * Human Gateway seal is broken. It goes into the inventory, not the hand.
 */
export function swordGift(s: Session) {
  const w = s.world;
  if (
    s.battle ||
    !s.player.classId ||
    w.room !== 'human' ||
    w.swordGiven ||
    w.cleared.human < portals.human.count
  )
    return false;
  w.swordGiven = true;
  giveItem(s.player, SWORDSMAN_GIFT);
  return true;
}
/**
 * What each equipment seller sells, by their id, in shelf order (from
 * `content/data/items.js`, which checks every id). In the Master Forge the
 * Forge-smith sells iron and the Silk Hermit Qi gear.
 */
export const shopStock = shops as Readonly<Record<string, readonly ItemId[]>>;
/**
 * The equipment seller being shopped with: `preferred` when they are in this
 * room (the one the player stands by), else the room's first seller.
 */
export function sellerHere(s: Session, preferred?: string | null) {
  const here = roomObjects(s.world.room, s.world).filter(
    (o) => o.actions.includes('vendor') && Object.hasOwn(shopStock, o.id),
  );
  return here.find((o) => o.id === preferred) ?? here[0] ?? null;
}
/** Why an item cannot be bought from this seller, or null when it can. */
export function buyReason(s: Session, seller: string | null, id: ItemId) {
  const p = s.player;
  if (s.battle || !p.classId) return 'Not now';
  if (
    !seller ||
    sellerHere(s, seller)?.id !== seller ||
    !shopStock[seller]?.includes(id)
  )
    return 'Not sold here';
  if (owns(p, id)) return 'Owned';
  if (bagFull(p)) return 'Your bag is full';
  if (p.gold < itemPrice(id)) return needsGold(p, itemPrice(id));
  return null;
}
/** Buys an item from a seller into your bag. */
export function buyItem(s: Session, seller: string | null, id: ItemId) {
  if (buyReason(s, seller, id)) return false;
  s.player.gold -= itemPrice(id);
  giveItem(s.player, id);
  return true;
}
export const portalIds = Object.keys(portals) as PortalId[];
