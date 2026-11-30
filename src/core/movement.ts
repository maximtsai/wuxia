import { WOUNDED_PACE } from '../content/balance';
import { roomArt } from '../content/roomArt';
import { roomBounds } from '../content/world';
import { frameSeconds } from './time';
import type { Player, Session } from './types';
import { travelThroughDoorway } from './world';

/** Walking pace in units per second, and the longest slice resolved at once. */
const WALK_SPEED = 378,
  MAX_SLICE = 0.05;

/** Your walking pace now: slower while you are down to 1 Life. */
export function walkSpeed(p: Player) {
  return WALK_SPEED * (p.life <= 1 ? WOUNDED_PACE : 1);
}

export function move(s: Session, x: number, y: number, seconds: number) {
  if (s.battle) return;
  // A slow frame still covers its full distance, but in slices short enough
  // that the walk cannot step straight over a doorway. Frames longer than
  // `MAX_FRAME_SECONDS` slow the walk down rather than teleporting the player.
  let remaining = frameSeconds(seconds * 1000);
  const room = s.world.room;
  while (remaining > 0) {
    const slice = Math.min(remaining, MAX_SLICE);
    remaining -= slice;
    const dx = x - s.position.x,
      dy = y - s.position.y,
      d = Math.hypot(dx, dy);
    if (!d) return;
    const step = Math.min(d, walkSpeed(s.player) * slice);
    s.position = {
      x: Math.min(
        roomBounds.right,
        Math.max(roomBounds.left, s.position.x + (dx / d) * step),
      ),
      y: Math.min(
        roomBounds.bottom,
        Math.max(
          roomArt[s.world.room]?.walkTop ?? roomBounds.top,
          s.position.y + (dy / d) * step,
        ),
      ),
    };
    travelThroughDoorway(s);
    // Arriving in the next room ends this frame's walk at its entrance.
    if (s.world.room !== room) return;
  }
}
