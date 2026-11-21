import type { EncounterDefinition, EnemyDefinition } from './phase2';
import { enemyStats, type EnemyTypeId } from './enemies';
export const rooms = {
  entry: {
    name: 'Entry',
    landmark: 'Keeper and restoration alcove',
    exits: { up: 'potions', down: 'ending' },
  },
  potions: {
    name: 'Provision Hall',
    landmark: 'Potion stand, food stall and tonic station',
    exits: { down: 'entry', left: 'human', right: 'merchant' },
  },
  human: {
    name: 'Human Gateway',
    landmark: 'Twenty seals around the gateway',
    exits: { right: 'potions' },
  },
  merchant: {
    name: 'Armoury',
    landmark: 'Weapon racks and delivery counter',
    exits: { left: 'potions', up: 'upstairs' },
  },
  upstairs: {
    name: "Mentor's Loft",
    landmark: 'Quiet lounge and Mentor',
    exits: { down: 'merchant', left: 'advanced' },
  },
  advanced: {
    name: 'Master Forge',
    landmark: 'Tempered equipment forge',
    exits: { right: 'upstairs', left: 'library', up: 'statue' },
  },
  library: {
    name: 'Library',
    landmark: 'Archives and delivery desk',
    exits: { right: 'advanced' },
  },
  statue: {
    name: 'Sentinel Hall',
    landmark: 'Stone sentinel and two guards',
    exits: { down: 'advanced', left: 'riftEntry', right: 'monster' },
  },
  riftEntry: {
    name: 'Rift Stair',
    landmark: 'Sealed Rift stairway',
    exits: { right: 'statue', up: 'rift' },
  },
  rift: {
    name: 'Dark Rift',
    landmark: 'Dark Rift and masterwork forge',
    exits: { down: 'riftEntry' },
  },
  monster: {
    name: 'Monster Gate',
    landmark: 'A portal that hums with something feral',
    exits: { left: 'statue', up: 'training' },
  },
  training: {
    name: 'Training Yard',
    landmark: 'Three training wards',
    exits: { down: 'monster' },
  },
  ending: {
    name: 'Beyond the Temple',
    landmark: 'An open road',
    exits: { up: 'entry' },
  },
} as const;
export type RoomId = keyof typeof rooms;
// Shared by movement, room transitions, and doorway rendering.
export const roomBounds = { left: 140, right: 1460, top: 160, bottom: 805 };
export const doorways = {
  up: { x: 800, y: 160, arrival: { x: 800, y: 270 } },
  down: { x: 800, y: 805, arrival: { x: 800, y: 695 } },
  left: { x: 140, y: 560, arrival: { x: 250, y: 560 } },
  right: { x: 1460, y: 560, arrival: { x: 1350, y: 560 } },
} as const;
export type ExitDirection = keyof typeof doorways;
/**
 * Things in a room the player can walk up to. Their card (name, one-line
 * blurb and actions) only appears while the player stands near them.
 * `figures` are NPC bodies drawn by the character stage; props have none.
 */
export interface Interactable {
  id: string;
  name: string;
  blurb: string;
  x: number;
  y: number;
  /** Scene commands offered on the card, first one bound to the E key. */
  actions: readonly string[];
  figures?: readonly { x: number; y: number }[];
  /** Looping body pose for the figures; standing idle when omitted. */
  pose?: 'meditate';
  /** Where the player stands to use it, when the default spot does not fit. */
  stand?: { x: number; y: number };
}
const npc = (
  id: string,
  name: string,
  blurb: string,
  x: number,
  actions: readonly string[],
): Interactable => ({
  id,
  name,
  blurb,
  x,
  y: 490,
  actions,
  figures: [{ x, y: 490 }],
});
const prop = (
  id: string,
  name: string,
  blurb: string,
  x: number,
  y: number,
  actions: readonly string[],
): Interactable => ({ id, name, blurb, x, y, actions });
export const interactables: Record<RoomId, readonly Interactable[]> = {
  entry: [
    npc(
      'keeper',
      'Keeper',
      'Recover here before your next fight. The fee is waived if you cannot afford it.',
      800,
      ['rest', 'dialogue'],
    ),
    {
      ...npc('monk', 'Meditating monk', 'Save your progress here.', 1130, [
        'save',
      ]),
      pose: 'meditate',
    },
  ],
  potions: [
    {
      ...npc(
        'food-seller',
        'Food seller',
        'Hot meals, mostly for Energy.',
        1140,
        ['food'],
      ),
      y: 525,
      figures: [{ x: 1140, y: 455 }],
      stand: { x: 1140, y: 685 },
    },
    {
      ...npc(
        'potion-seller',
        'Potion seller',
        'Bottles for your two slots.',
        560,
        ['shop'],
      ),
      y: 525,
      figures: [{ x: 560, y: 455 }],
      stand: { x: 560, y: 685 },
    },
    {
      ...prop(
        'well',
        'Tonic station',
        'Refills every bottle you own, free.',
        300,
        680,
        ['refill'],
      ),
      // Beside the station: in front of it would be off the bottom of the room.
      stand: { x: 470, y: 690 },
    },
  ],
  human: [
    prop('human-gate', 'Human Gateway', 'Twenty sealed trials.', 800, 470, [
      'encounters',
    ]),
  ],
  merchant: [
    npc('merchant', 'Merchant', 'Weapons, and parcels for the Library.', 800, [
      'vendor',
      'delivery',
    ]),
  ],
  upstairs: [
    npc('mentor', 'Mentor', 'Can refund your stats and skills.', 800, [
      'dialogue',
      'progression',
    ]),
  ],
  advanced: [
    npc('smith', 'Forge-smith', 'Tempered equipment.', 800, ['vendor']),
  ],
  library: [
    npc('archivist', 'Archivist', 'Archives and the delivery desk.', 800, [
      'library',
    ]),
  ],
  statue: [
    {
      ...prop(
        'guards',
        'Temple guards',
        'They watch the Rift stairway.',
        800,
        490,
        ['dialogue'],
      ),
      figures: [
        { x: 690, y: 490 },
        { x: 910, y: 490 },
      ],
    },
  ],
  riftEntry: [
    prop(
      'stairway',
      'Rift stairway',
      'Sealed until the human seals fall.',
      800,
      470,
      ['climb'],
    ),
  ],
  rift: [
    prop('dark-rift', 'Dark Rift', 'Five masterwork trials.', 800, 470, [
      'encounters',
    ]),
    prop('masterwork', 'Masterwork forge', 'The finest equipment.', 1110, 470, [
      'vendor',
    ]),
  ],
  monster: [
    prop(
      'monster-portal',
      'Monster portal',
      'Optional monster trials.',
      800,
      470,
      ['encounters'],
    ),
  ],
  training: [
    prop(
      'wards',
      'Training wards',
      'Practice strikes. Tiring, but you learn.',
      800,
      470,
      ['encounters'],
    ),
  ],
  ending: [
    prop(
      'road',
      'Open road',
      'The twenty seals are broken. The road is open.',
      800,
      420,
      [],
    ),
  ],
};
/** How close the player must stand for an object's card to appear. */
export const interactRadius = 190;
/**
 * Where the player stands to use an object. Beside a lone figure, a step
 * nearer the camera, so both bodies stay visible; between a pair; below a prop.
 */
export const standSpot = (o: Interactable) =>
  o.stand ??
  (o.pose === 'meditate'
    ? { x: o.x - 150, y: o.y } // beside a seated figure, which is too low to stand before
    : o.figures?.length === 1
      ? { x: o.x + (o.x > 1100 ? -130 : 130), y: o.y + 30 }
      : o.figures
        ? { x: o.x, y: o.y + 30 }
        : { x: o.x, y: o.y + 180 });
/** Informational scenery never claims the interaction key or shows a prompt. */
export function nearestInteractable(
  room: RoomId,
  at: { x: number; y: number },
) {
  let best: Interactable | null = null,
    bestDistance = interactRadius;
  for (const o of interactables[room]) {
    if (!o.actions.length) continue;
    const d = Math.hypot(at.x - o.x, at.y - o.y);
    if (d <= bestDistance) {
      best = o;
      bestDistance = d;
    }
  }
  return best;
}
// Where the player walks to use a room service from a menu.
export function serviceSpot(room: RoomId, command: string) {
  const o =
    interactables[room].find((i) => i.actions.includes(command)) ??
    interactables[room][0];
  return standSpot(o);
}
export const doorwayRadius = 55;
/** Approach range shared by doorway hints and the E-key shortcut. */
export const doorwayInteractRadius = 150;
export type PortalId = 'human' | 'monster' | 'rift';
export const portals = {
  human: { name: 'Human Gateway', count: 20 },
  monster: { name: 'Monster Portal', count: 10 },
  rift: { name: 'Dark Rift', count: 5 },
} as const;
export interface WorldState {
  room: RoomId;
  cleared: Record<PortalId, number>;
  delivery: boolean;
  deliveries: number;
  endingSeen: boolean;
}
/** Flat fee for full Life/Qi/Energy recovery; waived when unaffordable. Balance data. */
export const FULL_RECOVERY_PRICE = 5;
export const newWorld = (): WorldState => ({
  room: 'entry',
  cleared: { human: 0, monster: 0, rift: 0 },
  delivery: false,
  deliveries: 0,
  endingSeen: false,
});
export function portalStage(
  id: string,
): { portal: PortalId; stage: number } | null {
  const m = /^(human|monster|rift)-(\d+)$/.exec(id);
  return m ? { portal: m[1] as PortalId, stage: Number(m[2]) } : null;
}
/**
 * Human Gateway opponents per stage, after the original game (see
 * docs/reference-sinjid.md). Only names come from the reference (the Life
 * figures are kept for reference but unused); the rest of each enemy, including
 * its Life and moves, uses the shared stage formula below.
 */
/**
 * Human Gateway opponents by stage: each mechanic appears alone before it is
 * combined (see docs/enemy-design.md).
 */
const humanStages: EnemyTypeId[][] = [
  ['roadBrigand'],
  ['alleyCutpurse'],
  ['ironShirt'],
  ['roadBrigand', 'alleyCutpurse'],
  ['spearGuard'],
  ['inkDiviner'],
  ['roadBrigand', 'herbalist'],
  ['swordForHire'],
  ['silentBlade'],
  ['spearGuard', 'inkDiviner'],
  ['hexer'],
  ['ironShirt', 'herbalist'],
  ['wanderingMonk'],
  ['swordForHire', 'hexer'],
  ['silentBlade', 'alleyCutpurse'],
  ['maskedDuelist'],
  ['spearGuard', 'herbalist', 'inkDiviner'],
  ['wanderingMonk', 'maskedDuelist'],
  ['maskedDuelist', 'hexer', 'herbalist'],
  ['grandmaster'],
];
/** Monster Portal (levels 9–18): beasts and spirits, mixed with Human types later. */
const monsterStages: EnemyTypeId[][] = [
  ['venomCrawler'],
  ['lanternWisp'],
  ['graveRevenant'],
  ['mountainOgre'],
  ['venomCrawler', 'alleyCutpurse'],
  ['graveRevenant', 'alleyCutpurse'],
  ['lanternWisp', 'spearGuard'],
  ['mountainOgre', 'alleyCutpurse'],
  ['graveRevenant', 'lanternWisp'],
  ['graveRevenant', 'mountainOgre', 'lanternWisp'],
];
/** Dark Rift (levels 21–25): the hardest optional fights, ending with the Keeper. */
const riftStages: EnemyTypeId[][] = [
  ['riftWarden'],
  ['riftShade', 'riftShade'],
  ['voidOracle', 'riftShade'],
  ['voidOracle', 'riftWarden'],
  ['riftKeeper'],
];
export const campaign: Record<string, EncounterDefinition> = {};
for (const portal of Object.keys(portals) as PortalId[]) {
  for (let stage = 1; stage <= portals[portal].count; stage++) {
    const level =
      portal === 'human'
        ? stage
        : portal === 'monster'
          ? stage + 8
          : stage + 20;
    let enemies: EnemyDefinition[];
    if (portal === 'human') {
      const types = humanStages[stage - 1];
      enemies = types.map((t, i) => enemyStats(t, level, i, types.length));
    } else {
      const types = (portal === 'monster' ? monsterStages : riftStages)[
        stage - 1
      ];
      enemies = types.map((t, i) => enemyStats(t, level, i, types.length));
    }
    campaign[`${portal}-${stage}`] = {
      name: `${portals[portal].name} ${stage}`,
      level,
      enemies,
      xp: level * 50,
      gold: 12 + level * 5,
    };
  }
}
export function validateWorld() {
  for (const [id, room] of Object.entries(rooms)) {
    for (const next of Object.values(room.exits)) {
      if (
        !Object.hasOwn(rooms, next) ||
        !Object.values(rooms[next as RoomId].exits).includes(id as never)
      )
        throw new Error('Invalid room connection');
    }
  }
  if (Object.keys(campaign).length !== 35) throw new Error('Invalid campaign');
  if (
    humanStages.length !== portals.human.count ||
    monsterStages.length !== portals.monster.count ||
    riftStages.length !== portals.rift.count
  )
    throw new Error('Invalid portal roster');
}
validateWorld();
