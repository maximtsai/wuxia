/**
 * Dev-only jump links: start the game already set up, without a save.
 * Only the dev server reads them (see createGame); production builds drop
 * this file. Saving is off while a jump link is in use. See docs/tools.md.
 *
 *   ?fight=rift-3&class=caster&level=22   straight into a fight
 *   ?room=potions&gold=500                a room, with gold
 *   ?class=shadow&level=15&unlock=all     every gate open
 */
import { classes, encounters, type ClassId } from '../content/phase2';
import { portals, rooms, type PortalId, type RoomId } from '../content/world';
import { beginBattle, type Session } from '../core/session';
import { simPlayer } from './simulate';

const KEYS = ['fight', 'room', 'class', 'level', 'gold', 'unlock'];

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
  const room = params.get('room');
  if (room) {
    if (!Object.hasOwn(rooms, room))
      throw new Error(`Jump link: unknown room "${room}"`);
    s.world.room = room as RoomId;
  }
  if (params.has('gold')) s.player.gold = Number(params.get('gold'));
  s.log = [`Jump link: ${params.toString()}. Saving is off.`];
  if (fight && !beginBattle(s, fight))
    throw new Error(`Jump link: could not start "${fight}"`);
  return s;
}
