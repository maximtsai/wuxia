/**
 * Dev-only jump links: start the game already set up, without a save.
 * Only the dev server reads them (see createGame); production builds drop
 * this file. Saving is off while a jump link is in use. See docs/tools.md.
 *
 *   ?fight=rift-3&class=caster&level=22   straight into a fight
 *   ?room=potions&gold=500                a room, with gold
 *   ?class=shadow&level=15&unlock=all     every gate open
 *   ?fight=rift-3&life=0.2                start hurt (share of max Life)
 *   ?room=human&seals=10&errand=answered  part-way through the gate and errand
 *   ?fight=human-13&wear=buckler          wearing gear (comma-separated ids)
 *   ?fight=human-3&draughts=vicious,fortify  carrying these two draughts
 */
import { classes, encounters, type ClassId } from '../content/phase2';
import {
  errandSteps,
  watchSteps,
  type Watch,
  SWORDSMAN_GIFT,
  portals,
  rooms,
  type Errand,
  type PortalId,
  type RoomId,
} from '../content/world';
import { beginBattle, type Session } from '../core/session';
import { giveItem, wear, wearReason } from '../core/progression';
import { isItem, potions, type PotionId } from '../content/catalog';
import { simPlayer } from './simulate';

const KEYS = [
  'fight',
  'room',
  'class',
  'level',
  'gold',
  'unlock',
  'life',
  'seals',
  'errand',
  'tea',
  'sword',
  'watch',
  'wear',
  'draughts',
];

/** A ready session for the link, or null when the URL has no jump options. */
export function jumpSession(params: URLSearchParams): Session | null {
  if (!KEYS.some((k) => params.has(k))) return null;
  const fight = params.get('fight') ?? '',
    classId = (params.get('class') ?? 'warrior') as ClassId;
  if (fight && !encounters[fight])
    throw new Error(`Jump link: unknown fight "${fight}"`);
  if (!Object.hasOwn(classes, classId))
    throw new Error(`Jump link: unknown class "${classId}"`);
  const level = Number(
    params.get('level') ?? (fight ? encounters[fight].level + 1 : 1),
  );
  // Learns its class's techniques in the simulator's build order, so a jump
  // fight plays like a simulated one.
  const s = simPlayer(fight, classId, level);
  const unlock = params.get('unlock');
  if (unlock)
    for (const portal of Object.keys(portals) as PortalId[])
      if (unlock === 'all' || unlock === portal)
        s.world.cleared[portal] = portals[portal].count;
  if (params.has('seals'))
    s.world.cleared.human = Math.max(
      0,
      Math.min(portals.human.count, Number(params.get('seals'))),
    );
  // A cup of the Tea Lady's tea, waiting for the next fight.
  if (params.has('tea')) s.world.tea = true;
  // The Resting Swordsman's sword already given.
  if (params.has('sword')) {
    s.world.swordGiven = true;
    giveItem(s.player, SWORDSMAN_GIFT);
  }
  // Where the Temple Guards' supper and bets stand.
  const watch = params.get('watch');
  if (watch) {
    if (!watchSteps.includes(watch as Watch))
      throw new Error(`Jump link: unknown watch step "${watch}"`);
    s.world.watch = watch as Watch;
  }
  const errand = params.get('errand');
  if (errand) {
    if (!errandSteps.includes(errand as Errand))
      throw new Error(`Jump link: unknown errand step "${errand}"`);
    s.world.errand = errand as Errand;
  }
  const room = params.get('room');
  if (room) {
    if (!Object.hasOwn(rooms, room))
      throw new Error(`Jump link: unknown room "${room}"`);
    s.world.room = room as RoomId;
  }
  // Gear put on, by item id, before any fight starts.
  for (const id of params.get('wear')?.split(',').filter(Boolean) ?? []) {
    if (!isItem(id)) throw new Error(`Jump link: unknown item "${id}"`);
    giveItem(s.player, id);
    const why = wearReason(s.player, id);
    if (why || !wear(s.player, id))
      throw new Error(`Jump link: cannot wear "${id}": ${why ?? 'refused'}`);
  }
  // Up to two draughts, owned, full and in the two carried slots.
  const carry = params.get('draughts')?.split(',').filter(Boolean) ?? [];
  carry.slice(0, 2).forEach((type, slot) => {
    if (!Object.hasOwn(potions, type))
      throw new Error(`Jump link: unknown draught "${type}"`);
    const id = `b-${type}`,
      p = s.player;
    if (!p.bottles.some((b) => b.id === id))
      p.bottles.push({
        id,
        type: type as PotionId,
        charges: potions[type as PotionId].charges,
      });
    p.potionSlots = p.potionSlots.map((v) =>
      v === id ? null : v,
    ) as typeof p.potionSlots;
    p.potionSlots[slot] = id;
  });
  s.player.life = s.player.maxLife;
  s.player.mana = s.player.maxMana;
  if (params.has('gold')) s.player.gold = Number(params.get('gold'));
  if (params.has('life'))
    s.player.life = Math.max(
      1,
      Math.round(s.player.maxLife * Number(params.get('life'))),
    );
  s.log = [`Jump link: ${params.toString()}. Saving is off.`];
  if (fight && !beginBattle(s, fight))
    throw new Error(`Jump link: could not start "${fight}"`);
  return s;
}
