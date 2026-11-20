import { roomArt } from '../../content/roomArt';
import { doorways, rooms, type ExitDirection } from '../../content/world';
import type { Session } from '../../core/types';
import { travelReason } from '../../core/world';

export function doorwayHint(session: Session, direction: ExitDirection) {
  const destination = exitsFrom(session)[direction];
  if (!destination) return '';
  const reason = travelReason(session, destination);
  if (reason && destination === 'ending')
    return 'Clear the Human Gateway to leave the temple.';
  return (
    reason ?? (destination === 'potions' ? 'Potions, meals & refills' : '')
  );
}

/**
 * Where a doorway's name hangs. Painted rooms share one layout: inside the
 * top of the back doorway, under the beam of each side passage, and in the gap
 * of the front railing. Rooms whose art differs override it in `roomArt`.
 */
const PAINTED_SIGNS: Record<ExitDirection, { x: number; y: number }> = {
  up: { x: 800, y: 100 },
  down: { x: 800, y: 778 },
  left: { x: 88, y: 268 },
  right: { x: 1512, y: 268 },
};
/** Rooms without art: on the drawn door, or beside the arrow. */
const PLAIN_SIGNS: Record<ExitDirection, { x: number; y: number }> = {
  up: { x: 800, y: 200 },
  down: { x: 800, y: 760 },
  left: { x: 140, y: 650 },
  right: { x: 1460, y: 650 },
};

export function exitsFrom(session: Session) {
  const exits: Partial<Record<ExitDirection, keyof typeof rooms>> =
    rooms[session.world.room].exits;
  return exits;
}

export function doorwaySigns(session: Session) {
  const exits = exitsFrom(session);
  return (Object.keys(exits) as ExitDirection[])
    .map((direction) => {
      const destination = exits[direction]!;
      const { x, y } = doorways[direction];
      const art = roomArt[session.world.room];
      const sign =
        art?.signs?.[direction] ??
        (art ? PAINTED_SIGNS : PLAIN_SIGNS)[direction];
      const name =
        destination === 'ending' ? 'Temple Exit' : rooms[destination].name;
      const locked = !!travelReason(session, destination);
      const hint = doorwayHint(session, direction);
      return `<button type="button" class="doorway-sign${locked ? ' locked' : ''}" data-direction="${direction}" aria-label="${name}${locked ? ' (locked)' : ''}" ${hint ? `aria-describedby="doorway-hint-${direction}"` : ''} style="--door-x:${x / 16}cqw;--door-y:${y / 9}cqh;--sign-x:${sign.x / 16}cqw;--sign-y:${sign.y / 9}cqh">
        <span class="doorway-threshold" aria-hidden="true"><span class="doorway-chevron"></span></span>
        <span class="doorway-plaque">${name}${locked ? '<span class="doorway-lock" aria-hidden="true"></span>' : ''}
        ${hint ? `<span class="doorway-hint" id="doorway-hint-${direction}">${hint}</span>` : ''}</span>
      </button>`;
    })
    .join('');
}
