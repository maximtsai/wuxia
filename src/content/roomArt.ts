import type { ExitDirection, RoomId } from './world';

/**
 * Painted rooms. Adding art for a room is a data change only:
 *
 * 1. Put `background.png` (16:9, drawn for the 1600×900 scene) and any
 *    transparent prop PNGs in `public/images/rooms/<room id>/`.
 * 2. Add the room below, listing each prop with its centre and display size
 *    in scene coordinates (0–1600 across, 0–900 down).
 *
 * Rooms without an entry keep the plain placeholder floor.
 */
export interface RoomProp {
  /** File name without `.png`, inside the room's folder. */
  file: string;
  /** Centre of the prop in scene coordinates. */
  x: number;
  y: number;
  /** Drawn size in scene coordinates. */
  width: number;
  height: number;
  /**
   * Id of the room object this prop depicts (see `interactables`). The
   * placeholder ring for that object is hidden once it has art.
   */
  depicts?: string;
  /** Draw behind the characters instead of in front of them. */
  behind?: boolean;
}
export interface RoomArt {
  props?: readonly RoomProp[];
  /**
   * Highest point the player can walk to, when the art's counters or back
   * wall sit lower than the default room boundary.
   */
  walkTop?: number;
  /** Where to draw a doorway's name when the default spot covers the art. */
  signs?: Partial<Record<ExitDirection, { x: number; y: number }>>;
}

export const roomArt: Partial<Record<RoomId, RoomArt>> = {
  entry: {
    signs: { up: { x: 800, y: 315 } },
  },
  potions: {
    walkTop: 490,
    props: [
      { file: 'potion-table', x: 590, y: 413, width: 420, height: 150 },
      { file: 'food-table', x: 1120, y: 413, width: 420, height: 150 },
      {
        file: 'well',
        x: 285,
        y: 425,
        width: 170,
        height: 170,
        depicts: 'well',
      },
    ],
  },
};

/** Every image a painted room needs, as [texture key, path under `images/rooms/`]. */
export function roomArtFiles(id: RoomId): [key: string, path: string][] {
  const art = roomArt[id];
  if (!art) return [];
  return [
    [`room-${id}-background`, `${id}/background.png`],
    ...(art.props ?? []).map(
      (p) =>
        [`room-${id}-${p.file}`, `${id}/${p.file}.png`] as [string, string],
    ),
  ];
}
