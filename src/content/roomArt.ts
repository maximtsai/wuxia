import {
  CAPTAIN_SEAL,
  guardOffDuty,
  sealRecordReady,
  type ExitDirection,
  type RoomId,
  type WorldState,
} from './world';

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
  /** File name without `.png`, inside the room's folder or rooms/shared. */
  file: string;
  /** Reusable small props live in rooms/shared rather than the room's folder. */
  shared?: boolean;
  /** Centre of the prop in scene coordinates. */
  x: number;
  y: number;
  /** Drawn size in scene coordinates. */
  width: number;
  height: number;
  /** Mirror the sprite horizontally around its centre. */
  flipX?: boolean;
  /**
   * Id of the room object this prop depicts (see `interactables`). The
   * placeholder ring for that object is hidden once it has art.
   */
  depicts?: string;
  /**
   * Draw behind everyone, like part of the wall. Otherwise the prop is
   * depth-sorted by its bottom edge: characters whose feet are above that edge
   * walk behind it, and characters below it walk in front.
   */
  behind?: boolean;
  /**
   * The line characters are sorted against, when it is not the bottom edge:
   * someone whose feet are below this y is drawn in front of the prop. The
   * anvil uses it so the smith, who stands beside it, works over its top.
   */
  sortY?: number;
  /** Show the prop only while this world condition holds. */
  when?: (world: WorldState) => boolean;
}
export interface RoomArt {
  props?: readonly RoomProp[];
  /** Centres of painted lantern faces; only their paper receives a faint flicker. */
  lanterns?: readonly { x: number; y: number }[];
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
    // The front exit's name sits on the steps.
    signs: { down: { x: 800, y: 730 } },
    lanterns: [
      { x: 200, y: 82 },
      { x: 1400, y: 82 },
    ],
    props: [
      {
        file: 'healing-table',
        x: 388,
        y: 373,
        width: 282,
        height: 94,
      },
      {
        file: 'monk-mat',
        x: 1170,
        y: 487,
        width: 224,
        height: 66,
        behind: true,
      },
    ],
  },
  potions: {
    lanterns: [
      { x: 200, y: 82 },
      { x: 800, y: 82 },
      { x: 1400, y: 82 },
    ],
    // Just below the tables' front edge, so nobody walks into a counter.
    walkTop: 540,
    props: [
      // Compensate the cutouts' alpha margins to retain their visible widths.
      { file: 'potion-table', x: 535, y: 425, width: 580, height: 188 },
      { file: 'food-table', x: 1115, y: 425, width: 557, height: 188 },
      {
        file: 'mess-crate',
        shared: true,
        x: 1450,
        y: 430,
        width: 130,
        height: 110,
      },
    ],
  },
  human: {
    lanterns: [
      { x: 304, y: 100 },
      { x: 1300, y: 100 },
    ],
    props: [
      {
        file: 'resting-mat',
        x: 320,
        y: 645,
        width: 340,
        height: 170,
        behind: true,
      },
      {
        file: 'gateway',
        x: 800,
        y: 320,
        width: 400,
        height: 440,
        depicts: 'human-gate',
        behind: true,
      },
      {
        file: 'kit-bench',
        shared: true,
        x: 1174,
        y: 318,
        width: 208,
        height: 111,
        behind: true,
        when: (world) => world.cleared.human >= CAPTAIN_SEAL,
      },
      {
        file: 'scroll-basket',
        shared: true,
        x: 1244,
        y: 343,
        width: 61,
        height: 63,
        behind: true,
        when: (world) => sealRecordReady(world) && !guardOffDuty(world),
      },
    ],
  },
  merchant: {
    lanterns: [
      { x: 200, y: 82 },
      { x: 1400, y: 82 },
    ],
    props: [
      {
        file: 'kit-bench',
        shared: true,
        x: 1140,
        y: 355,
        width: 240,
        height: 128,
      },
      {
        file: 'sword-rack',
        x: 450,
        y: 210,
        width: 160,
        height: 220,
        behind: true,
      },
      {
        file: 'polearm-rack',
        x: 1150,
        y: 200,
        width: 200,
        height: 250,
        behind: true,
      },
      {
        file: 'parcel-shelf',
        x: 1380,
        y: 220,
        width: 170,
        height: 170,
        behind: true,
      },
    ],
  },
  upstairs: {
    lanterns: [
      { x: 200, y: 82 },
      { x: 1400, y: 82 },
    ],
    props: [
      {
        file: 'travel-bundle',
        shared: true,
        x: 350,
        y: 367,
        width: 180,
        height: 119,
      },
      {
        file: 'lounge-table',
        x: 1160,
        y: 390,
        width: 440,
        height: 220,
        behind: true,
      },
      { file: 'tea-set', x: 1133, y: 370, width: 92, height: 40 },
      {
        file: 'guest-teacup',
        x: 1201,
        y: 386,
        width: 29,
        height: 22,
        when: guardOffDuty,
      },
      {
        file: 'hanging-scroll',
        x: 1150,
        y: 160,
        width: 130,
        height: 240,
        behind: true,
      },
    ],
  },
  advanced: {
    lanterns: [
      { x: 200, y: 82 },
      { x: 1400, y: 82 },
    ],
    props: [
      {
        file: 'hermit-rug',
        x: 560,
        y: 745,
        width: 204,
        height: 60,
        behind: true,
      },
      {
        file: 'kit-bench',
        shared: true,
        x: 365,
        y: 350,
        width: 230,
        height: 122,
      },
      {
        file: 'furnace',
        x: 1140,
        y: 280,
        width: 260,
        height: 325,
        behind: true,
      },
      {
        file: 'anvil',
        x: 1080,
        y: 480,
        width: 240,
        height: 160,
        // Above the smith's feet (world.ts), so his hammer, tongs and the
        // hot iron show over the anvil's top.
        sortY: 525,
      },
      {
        file: 'tool-rack',
        x: 1380,
        y: 210,
        width: 150,
        height: 170,
        behind: true,
      },
    ],
  },
  library: {
    lanterns: [
      { x: 200, y: 82 },
      { x: 1400, y: 82 },
    ],
    props: [
      {
        file: 'scroll-basket',
        shared: true,
        x: 365,
        y: 375,
        width: 115,
        height: 119,
      },
      {
        file: 'scroll-shelves',
        x: 800,
        y: 190,
        width: 1080,
        height: 280,
        behind: true,
      },
      {
        file: 'archivist-rug',
        x: 1051,
        y: 471,
        width: 488,
        height: 118,
        flipX: true,
        behind: true,
      },
      {
        file: 'reading-nook-rug',
        x: 301,
        y: 741,
        width: 450,
        height: 144,
        behind: true,
      },
      {
        file: 'reading-desk',
        x: 1064,
        y: 418,
        width: 420,
        height: 150,
      },
      {
        file: 'scroll-basket',
        shared: true,
        x: 1286,
        y: 439,
        width: 76,
        height: 79,
        when: (world) => world.sealRecord === 'filed',
      },
      {
        file: 'reading-chair-back',
        x: 151,
        y: 682,
        width: 74,
        height: 114,
        sortY: 737,
      },
      {
        file: 'candle-table',
        x: 296,
        y: 690,
        width: 217.08,
        height: 127.44,
      },
      {
        file: 'reading-chair-front',
        x: 441,
        y: 682,
        width: 73,
        height: 114,
      },
    ],
  },
  monster: {
    lanterns: [
      { x: 442, y: 147 },
      { x: 1190, y: 147 },
    ],
    signs: { up: { x: 800, y: 165 }, left: { x: 70, y: 390 } },
    props: [
      {
        file: 'monster-portal',
        shared: true,
        x: 1050,
        y: 360,
        width: 300,
        height: 360,
        depicts: 'monster-portal',
        behind: true,
      },
    ],
  },
  training: {
    walkTop: 415,
    lanterns: [
      { x: 430, y: 150 },
      { x: 1175, y: 150 },
    ],
    props: [
      {
        file: 'training-posts',
        shared: true,
        x: 800,
        y: 420,
        width: 520,
        height: 280,
        depicts: 'wards',
      },
      {
        file: 'broom-and-rope',
        x: 548,
        y: 447,
        width: 128,
        height: 173,
        flipX: true,
      },
    ],
  },
  ending: { signs: { up: { x: 800, y: 220 } } },
  // The sentinel is part of the back wall; all three approaches stay clear.
  statue: {},
  riftEntry: {
    // On the lowest steps, inside the arch and under the charm rope.
    signs: { up: { x: 800, y: 292 } },
    props: [
      {
        file: 'seals',
        x: 800,
        y: 235,
        width: 240,
        height: 80,
        depicts: 'stairway',
        behind: true,
      },
    ],
  },
  rift: {
    // On the stone steps down, below the arrow.
    signs: { down: { x: 800, y: 852 } },
    props: [
      {
        file: 'dark-rift',
        x: 800,
        y: 270,
        width: 400,
        height: 440,
        depicts: 'dark-rift',
        behind: true,
      },
      {
        file: 'masterwork-forge',
        x: 1110,
        y: 305,
        width: 300,
        height: 350,
        depicts: 'masterwork',
      },
    ],
  },
};

/** Texture key for a room prop; shared props reuse one GPU texture across rooms. */
export const roomPropKey = (id: RoomId, prop: RoomProp) =>
  prop.shared ? `room-shared-${prop.file}` : `room-${id}-${prop.file}`;

/** Every image a painted room needs, as [texture key, path under `images/rooms/`]. */
export function roomArtFiles(id: RoomId): [key: string, path: string][] {
  const art = roomArt[id];
  if (!art) return [];
  return [
    [`room-${id}-background`, `${id}/background.png`],
    ...(art.props ?? []).map(
      (p) =>
        [roomPropKey(id, p), `${p.shared ? 'shared' : id}/${p.file}.png`] as [
          string,
          string,
        ],
    ),
  ];
}
