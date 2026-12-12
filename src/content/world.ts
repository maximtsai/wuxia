import {
  STAGE_EXP_PER_LEVEL,
  STAGE_GOLD_BASE,
  STAGE_GOLD_PER_LEVEL,
  TEA_PRICE,
} from './balance';
import type { EncounterDefinition, EnemyDefinition } from './phase2';
import { enemyStats, type EnemyTypeId } from './enemies';
import { stages as stageData } from './data/enemies.js';
import type { ItemId } from './catalog';
export const rooms = {
  entry: {
    name: 'Entry',
    landmark: 'Keeper and restoration alcove',
    exits: { up: 'potions', down: 'ending' },
  },
  potions: {
    name: 'Provision Hall',
    landmark: 'Potion stand and food stall',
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
  /**
   * Where each figure stands. `sortY` draws one as if its feet were at that
   * y: someone seated behind a desk whose arms must lie over it.
   */
  figures?: readonly {
    x: number;
    y: number;
    sortY?: number;
    /** Separate depth line for legs that sit between pieces of furniture. */
    legSortY?: number;
  }[];
  /** Looping body pose for the figures; standing idle when omitted. */
  pose?: 'meditate' | 'lounge';
  /** Which way a lone figure faces: 1 right, -1 left (the default). */
  faces?: 1 | -1;
  /** Where the player stands to use it, when the default spot does not fit. */
  stand?: { x: number; y: number };
  /** Present only while this holds; always, when omitted. */
  when?: (world: WorldState) => boolean;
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
      325,
      ['rest', 'dialogue'],
    ),
    {
      ...npc('monk', 'Meditating Monk', 'Save your progress here.', 1170, [
        'save',
      ]),
      pose: 'meditate',
    },
  ],
  potions: [
    {
      ...npc(
        'food-seller',
        'Food Seller',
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
        'Potion Seller',
        'Bottles for your two slots.',
        560,
        ['shop'],
      ),
      y: 525,
      figures: [{ x: 560, y: 455 }],
      stand: { x: 560, y: 685 },
    },
  ],
  human: [
    prop('human-gate', 'Human Gateway', 'Twenty sealed trials.', 800, 470, [
      'encounters',
    ]),
    // He stands his watch beside the gate and says what waits behind the
    // next seal (gateGuardLines in dialogue.ts).
    {
      ...npc(
        'gate-guard',
        'Gate Guard',
        'Knows what waits behind each seal.',
        1080,
        ['dialogue'],
      ),
      // Until the day he leaves his post (see `guardOffDuty`).
      when: (w) => !guardOffDuty(w),
    },
    // He sits on the resting mat and has advice that suits the player's
    // level (swordsmanLines in dialogue.ts).
    {
      ...npc(
        'swordsman',
        'Resting Swordsman',
        'Has advice for whoever is next through the gate.',
        330,
        ['dialogue'],
      ),
      y: 655,
      figures: [{ x: 330, y: 655 }],
      // Beside the mat, on its open side.
      stand: { x: 470, y: 665 },
      pose: 'meditate',
      when: (w) => w.cleared.human < portals.human.count,
    },
    // The same man once every seal is broken: turned to the room, one leg
    // stretched out, and ready to say why he never stood
    // (swordsmanAfter in dialogue.ts).
    {
      ...npc(
        'swordsman-rested',
        'Resting Swordsman',
        'Watched you break the last seal.',
        330,
        ['dialogue'],
      ),
      y: 655,
      figures: [{ x: 330, y: 655 }],
      stand: { x: 470, y: 665 },
      pose: 'lounge',
      faces: 1,
      when: (w) => w.cleared.human >= portals.human.count,
    },
  ],
  merchant: [
    npc('merchant', 'Merchant', 'Weapons, and parcels for the Library.', 800, [
      'vendor',
      'delivery',
    ]),
  ],
  upstairs: [
    npc('mentor', 'Mentor', 'Keeps to the loft.', 800, ['dialogue']),
    {
      ...npc('tea-lady', 'Tea Lady', 'Keeps the lounge.', 1400, ['dialogue']),
      // In front of her and to the right: the usual spot beside her is where
      // the Gate Guard stands once he comes up, and he would answer instead.
      stand: { x: 1440, y: 562 },
    },
    // The Gate Guard, once he has finally come up for tea.
    {
      ...npc('guard-visit', 'Gate Guard', 'Off duty, at last.', 1280, [
        'dialogue',
      ]),
      when: (w) => guardOffDuty(w),
    },
  ],
  advanced: [
    // At the anvil, facing it, hammer over the iron; you stand on his left.
    {
      ...npc('smith', 'Forge-smith', 'Tempered equipment.', 1210, ['vendor']),
      y: 535,
      figures: [{ x: 1210, y: 535 }],
      faces: -1,
      stand: { x: 1090, y: 580 },
    },
    // Hovering cross-legged near the front, left of centre: silks, staves
    // and Qi charms, where the Forge-smith sells iron.
    {
      ...npc('hermit', 'Silk Hermit', 'Silks, staves and Qi charms.', 560, [
        'vendor',
      ]),
      y: 745,
      figures: [{ x: 560, y: 745 }],
      pose: 'meditate',
      stand: { x: 700, y: 760 },
    },
  ],
  library: [
    // Seated on the floor behind the low reading desk (roomArt.ts), writing
    // on its scroll. He is sorted in front of the desk so his arms lie over
    // it; his body stops at its back edge (the `clerk` outfit). You stand at
    // the desk's front-left corner, where you do not hide him.
    {
      ...npc(
        'archivist',
        'Archivist',
        'Pays for parcels from the Merchant.',
        1039,
        ['library'],
      ),
      y: 412,
      figures: [{ x: 1039, y: 412, sortY: 495 }],
      pose: 'meditate',
      stand: { x: 924, y: 538 },
    },
    {
      ...npc(
        'field-chronicler',
        'Field Chronicler',
        'A former fighter keeping notes on opponents you have defeated.',
        161,
        ['field-notes'],
      ),
      y: 731,
      figures: [{ x: 161, y: 731, sortY: 755, legSortY: 738 }],
      faces: 1,
      stand: { x: 215, y: 626 },
    },
  ],
  statue: [
    {
      ...prop(
        'guards',
        'Temple Guards',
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
      'Monster Portal',
      'Optional monster trials.',
      1050,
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
/**
 * What is in a room now: every object, less those whose `when` does not hold
 * in this world. Without a world, all of them.
 */
export const roomObjects = (room: RoomId, world?: WorldState) =>
  world
    ? interactables[room].filter((o) => !o.when || o.when(world))
    : interactables[room];
/** Informational scenery never claims the interaction key or shows a prompt. */
export function nearestInteractable(
  room: RoomId,
  at: { x: number; y: number },
  world?: WorldState,
) {
  let best: Interactable | null = null,
    bestDistance = interactRadius;
  for (const o of roomObjects(room, world)) {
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
export function serviceSpot(room: RoomId, command: string, world?: WorldState) {
  const here = roomObjects(room, world),
    o = here.find((i) => i.actions.includes(command)) ?? here[0];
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
/**
 * The Gate Guard's errand: not yet taken, carrying his letter to the Tea
 * Lady, carrying her answer back, and done; then hers, carrying a flask of
 * tea down to him, and served (core/world.ts `errand`).
 */
export const errandSteps = [
  'none',
  'carrying',
  'answered',
  'done',
  'flask',
  'served',
] as const;
export type Errand = (typeof errandSteps)[number];
// Errand, tea and recovery prices live in `data/balance.js`.
export {
  ERRAND_FROM_SEALS,
  ERRAND_REWARD,
  FULL_RECOVERY_PRICE,
  TEA_BONUS,
  TEA_QI_BONUS,
  TEA_PRICE,
} from './balance';
/** What the Resting Swordsman hands over once every seal is broken. */
export const SWORDSMAN_GIFT = 'swordsmanBlade' as const;
export const CAPTAIN_SEAL = 5;
export const SEAL_RECORD_FROM = 15;
export const SEAL_RECORD_REWARD = 30;

export const sealRecordReady = (w: WorldState) =>
  w.cleared.human >= SEAL_RECORD_FROM && !w.sealRecord;
/**
 * The Temple Guards' quest (core/world.ts `watch`). They cannot leave the
 * Rift stairway, so the player first brings them supper from the Food Seller
 * (`hungry`, then carrying it: `supper`), and once they are `fed` settles
 * three bets for them. For each bet: they ask (`bet`), someone in the temple
 * answers (`known`), and the player reports back (`even`, or `settled` after
 * the third, when the pot is paid out).
 */
export const watchSteps = [
  'none',
  'hungry',
  'supper',
  'fed',
  'bet1',
  'known1',
  'even1',
  'bet2',
  'known2',
  'even2',
  'bet3',
  'known3',
  'settled',
] as const;
export type Watch = (typeof watchSteps)[number];
/**
 * The three bets in order: the step from which the guards offer each one, the
 * steps it then passes through, the room of whoever knows the answer, and how
 * many Human Gateway seals must be broken first, so the bets are spread over
 * the climb. Balance data.
 */
export const watchBets = [
  {
    ready: 'fed',
    asked: 'bet1',
    known: 'known1',
    done: 'even1',
    room: 'entry',
    seals: 0,
  },
  {
    ready: 'even1',
    asked: 'bet2',
    known: 'known2',
    done: 'even2',
    room: 'upstairs',
    seals: 6,
  },
  {
    ready: 'even2',
    asked: 'bet3',
    known: 'known3',
    done: 'settled',
    room: 'upstairs',
    seals: 12,
  },
] as const satisfies readonly {
  ready: Watch;
  asked: Watch;
  known: Watch;
  done: Watch;
  room: RoomId;
  seals: number;
}[];
/** The bet the guards would offer now, if there is one and its seals are broken. */
export const betReady = (w: WorldState) =>
  watchBets.find((b) => b.ready === w.watch && w.cleared.human >= b.seals);
/**
 * What supper costs at the Food Seller, what the guards add when they pay it
 * back, and the pot they hand over after the third bet. Balance data.
 */
export const SUPPER_PRICE = 12,
  SUPPER_TIP = 8,
  WATCH_POT = 90;
/** A quest item the player is carrying, shown with their gear. */
export interface Carried {
  id: 'supper' | 'seal-record';
  name: string;
  note: string;
}
/** What the player carries for someone, by where the quests stand. */
export function carried(w: WorldState): Carried[] {
  const items: Carried[] = [];
  if (w.watch === 'supper')
    items.push({
      id: 'supper',
      name: 'Supper for the watch',
      note: 'Two hot dishes for the Temple Guards in the Sentinel Hall.',
    });
  if (w.sealRecord === 'carrying')
    items.push({
      id: 'seal-record',
      name: 'The Captain’s record',
      note: 'A roll for the Archivist in the Library.',
    });
  return items;
}
/** What a cup costs now: nothing once her flask has reached the guard. */
export const teaPrice = (w: WorldState) =>
  w.errand === 'served' ? 0 : TEA_PRICE;
/**
 * Whether the Gate Guard has left his post for the Mentor's Loft: every seal
 * broken, and the flask delivered.
 */
export const guardOffDuty = (w: WorldState) =>
  w.cleared.human >= portals.human.count && w.errand === 'served';
export const trackedErrands = [
  'tea',
  'parcel',
  'watch',
  'seal-record',
] as const;
export type TrackedErrand = (typeof trackedErrands)[number];
export interface WorldState {
  room: RoomId;
  cleared: Record<PortalId, number>;
  delivery: boolean;
  deliveries: number;
  errand: Errand;
  /** A cup of tea drunk and not yet used: it goes at the next fight. */
  tea: boolean;
  /** The Resting Swordsman has given the player his sword. */
  swordGiven: boolean;
  /** How far the Temple Guards' supper and bets have got. */
  watch: Watch;
  sealRecord?: 'carrying' | 'filed';
  trackedErrand?: TrackedErrand;
  endingSeen: boolean;
}
export const newWorld = (): WorldState => ({
  room: 'entry',
  cleared: { human: 0, monster: 0, rift: 0 },
  delivery: false,
  deliveries: 0,
  errand: 'none',
  tea: false,
  swordGiven: false,
  watch: 'none',
  endingSeen: false,
});
export function portalStage(
  id: string,
): { portal: PortalId; stage: number } | null {
  const m = /^(human|monster|rift)-(\d+)$/.exec(id);
  return m ? { portal: m[1] as PortalId, stage: Number(m[2]) } : null;
}
/**
 * Who each stage sends (`data/enemies.js`): each mechanic appears alone
 * before it is combined (see docs/enemy-design.md), and later stages name
 * stronger types and elites.
 */
const stageRosters = stageData as Record<PortalId, string[][]>;
/** A roster entry: an enemy type id, with `elite:` in front for its elite. */
function rosterEnemy(entry: string): EnemyDefinition {
  const elite = entry.startsWith('elite:');
  return enemyStats(
    (elite ? entry.slice('elite:'.length) : entry) as EnemyTypeId,
    elite,
  );
}
/** What each Human Gateway boss gives on its first clear. */
const humanBossRewards: Record<number, ItemId> = {
  5: 'captainSabre',
  10: 'ironShield',
  15: 'sealCutter',
  20: 'jadeShield',
};
export const campaign: Record<string, EncounterDefinition> = {};
for (const portal of Object.keys(portals) as PortalId[]) {
  for (let stage = 1; stage <= portals[portal].count; stage++) {
    const level =
      portal === 'human'
        ? stage
        : portal === 'monster'
          ? stage + 8
          : stage + 20;
    const enemies = stageRosters[portal][stage - 1].map(rosterEnemy);
    campaign[`${portal}-${stage}`] = {
      name: `${portals[portal].name} ${stage}`,
      level,
      enemies,
      xp: level * STAGE_EXP_PER_LEVEL,
      gold: STAGE_GOLD_BASE + level * STAGE_GOLD_PER_LEVEL,
      ...(portal === 'human' && humanBossRewards[stage]
        ? { reward: humanBossRewards[stage] }
        : {}),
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
    (Object.keys(portals) as PortalId[]).some(
      (portal) => stageRosters[portal]?.length !== portals[portal].count,
    )
  )
    throw new Error('Invalid portal roster');
}
validateWorld();
