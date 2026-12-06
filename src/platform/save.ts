import {
  rooms,
  portals,
  newWorld,
  errandSteps,
  watchSteps,
  trackedErrands,
  type Watch,
  ERRAND_FROM_SEALS,
  SEAL_RECORD_FROM,
  type WorldState,
} from '../content/world';
import {
  newSession,
  copyPlayer,
  normalizePlayer,
  type Player,
  type Session,
} from '../core/session';
import {
  isItem,
  itemKind,
  itemStrength,
  potions,
  type ItemId,
  type ItemKind,
} from '../content/catalog';
import { classes, skills } from '../content/phase2';
import {
  dropTooHeavy,
  freeSkillPoints,
  LEVEL_CAP,
  worn,
  xpToNext,
} from '../core/progression';
import {
  copyTreeProgress,
  pruneTreeProgress,
  validateTreeProgress,
} from '../core/tree/allocation';
import { treeData } from '../content/tree';
import { contentHash } from '../content/schema';
import { t } from '../text';
export const SAVE_KEY = 'wandering-path.save';
/** One autosave slot, written after wins or collecting training EXP on exit. */
export const AUTOSAVE_KEY = 'wandering-path.autosave';
/** The only save format read; saves from other builds are replaced, not converted. */
export const SAVE_VERSION = 10;
/** `manual` is saved at the monk; `auto` is the single autosave slot. */
export type SaveSlot = 'manual' | 'auto';
const slotKey = (slot: SaveSlot) => (slot === 'auto' ? AUTOSAVE_KEY : SAVE_KEY);
/**
 * Identifies the skill and tree content a save was written against. When a
 * save's hash differs, content was edited since, so invalid tree
 * allocations are refunded and derived stats recomputed instead of rejected.
 */
export const CONTENT_HASH = contentHash(skills, treeData);
export interface StoragePort {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
export type LoadResult =
  { ok: true; session: Session } | { ok: false; message: string };
const integer = (v: unknown, max: number) =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max;
function validBottles(p: Player) {
  if (
    !Array.isArray(p.bottles) ||
    p.bottles.length > Object.keys(potions).length ||
    !Array.isArray(p.potionSlots) ||
    p.potionSlots.length !== 2
  )
    throw new Error('Invalid bottles');
  const ids = new Set<string>();
  for (const b of p.bottles) {
    if (
      !b ||
      !Object.hasOwn(potions, b.type) ||
      b.id !== `b-${b.type}` ||
      !integer(b.charges, potions[b.type].charges) ||
      ids.has(b.id)
    )
      throw new Error('Invalid bottle');
    ids.add(b.id);
  }
  if (
    p.potionSlots.some((id) => id !== null && !ids.has(id)) ||
    (p.potionSlots[0] !== null && p.potionSlots[0] === p.potionSlots[1])
  )
    throw new Error('Invalid slots');
}
export function decodeSave(raw: string): Session {
  const data = JSON.parse(raw) as {
    version: number;
    content?: string;
    world?: WorldState;
    player: Player;
  };
  if (!data || data.version !== SAVE_VERSION || !data.player)
    throw new Error('Unsupported save');
  const p = data.player;
  const drifted =
    typeof data.content === 'string' && data.content !== CONTENT_HASH;
  for (const [key, max] of Object.entries({
    life: 10000,
    mana: 10000,
    gold: 1e9,
    xp: 1e9,
    wins: 1e9,
    strength: 1000,
    speed: 1000,
  })) {
    if (!integer(p[key as keyof Player], max))
      throw new Error('Invalid resources');
  }
  if (
    typeof p.energy !== 'number' ||
    !Number.isFinite(p.energy) ||
    p.energy < 0 ||
    p.energy > 10000
  )
    throw new Error('Invalid Energy');
  // Each slot holds nothing or an item of its own kind; the bag holds any
  // item; nothing is owned twice.
  const slots: Record<ItemKind, unknown> = {
    weapon: p.weapon,
    armour: p.armour,
    shield: p.shield,
    head: p.head,
  };
  const wornIds = Object.entries(slots).filter(([, id]) => id !== null);
  if (
    wornIds.some(
      ([kind, id]) =>
        typeof id !== 'string' || !isItem(id) || itemKind(id) !== kind,
    ) ||
    !Array.isArray(p.bag) ||
    p.bag.length > 16 ||
    p.bag.some((id) => typeof id !== 'string' || !isItem(id))
  )
    throw new Error('Invalid equipment');
  const owned = [...wornIds.map(([, id]) => id as ItemId), ...p.bag];
  if (new Set(owned).size !== owned.length)
    throw new Error('Invalid equipment');
  if (
    (p.classId !== null && !Object.hasOwn(classes, p.classId)) ||
    !integer(p.level, LEVEL_CAP) ||
    p.level < 1
  )
    throw new Error('Invalid progression');
  // Tree nodes spend Skill Points, so settle the tree before checking points.
  if (!p.tree || p.tree.origin !== p.classId)
    throw new Error('Invalid tree origin');
  if (drifted) p.tree = pruneTreeProgress(p.tree);
  validateTreeProgress(p.tree);
  if (
    freeSkillPoints(p) < 0 ||
    p.xp > (p.level === LEVEL_CAP ? xpToNext(LEVEL_CAP) : xpToNext(p.level) - 1)
  )
    throw new Error('Invalid points');
  const computed = { ...p };
  normalizePlayer(computed);
  for (const key of [
    'maxLife',
    'maxMana',
    'maxEnergy',
    'strength',
    'speed',
    'life',
    'mana',
    'energy',
  ] as const)
    if (computed[key] !== p[key]) {
      if (!drifted) throw new Error('Invalid derived stats');
      p[key] = computed[key];
    }
  validBottles(p);
  if (worn(p).some((id) => itemStrength(id) > p.strength)) {
    if (!drifted) throw new Error('Invalid equipment requirement');
    dropTooHeavy(p);
  }
  if (p.gold > 1e9) throw new Error('Gold overflow');
  const clean: Player = {
    life: p.life,
    mana: p.mana,
    energy: p.energy,
    gold: p.gold,
    xp: p.xp,
    wins: p.wins,
    strength: p.strength,
    speed: p.speed,
    maxLife: p.maxLife,
    maxMana: p.maxMana,
    maxEnergy: p.maxEnergy,
    classId: p.classId,
    level: p.level,
    weapon: p.weapon,
    armour: p.armour,
    shield: p.shield,
    head: p.head,
    bag: [...p.bag],
    bottles: p.bottles.map((b) => ({
      id: b.id,
      type: b.type,
      charges: b.charges,
    })),
    potionSlots: [...p.potionSlots],
    tree: copyTreeProgress(p.tree),
  };
  const world = newWorld();
  const w = data.world;
  if (
    !w ||
    !Object.hasOwn(rooms, w.room) ||
    typeof w.delivery !== 'boolean' ||
    typeof w.endingSeen !== 'boolean' ||
    !integer(w.deliveries, 1e9) ||
    !w.cleared
  )
    throw new Error('Invalid world');
  const errand = w.errand;
  if (
    !errandSteps.includes(errand) ||
    (errand !== 'none' && !(w.cleared.human >= ERRAND_FROM_SEALS))
  )
    throw new Error('Invalid errand');
  for (const id of ['human', 'monster', 'rift'] as const) {
    if (!integer(w.cleared[id], portals[id].count))
      throw new Error('Invalid portal progress');
    world.cleared[id] = w.cleared[id];
  }
  if (
    (w.endingSeen ||
      w.room === 'ending' ||
      w.room === 'rift' ||
      w.cleared.rift > 0) &&
    w.cleared.human !== portals.human.count
  )
    throw new Error('Invalid unlock');
  world.room = w.room;
  world.delivery = w.delivery;
  world.deliveries = w.deliveries;
  world.errand = errand;
  // Absent from saves made before there was tea.
  world.tea = w.tea === true;
  // Absent from saves made before the swordsman gave his sword away.
  world.swordGiven = w.swordGiven === true;
  // Absent from saves made before the Temple Guards had a quest.
  world.watch = watchSteps.includes(w.watch as Watch)
    ? (w.watch as Watch)
    : 'none';
  world.endingSeen = w.endingSeen;
  if (
    world.cleared.human >= SEAL_RECORD_FROM &&
    (w.sealRecord === 'carrying' || w.sealRecord === 'filed')
  )
    world.sealRecord = w.sealRecord;
  const trackedErrand = trackedErrands.find((id) => id === w.trackedErrand);
  if (trackedErrand) world.trackedErrand = trackedErrand;
  return {
    ...newSession(),
    world,
    player: clean,
    log: ['Saved progress loaded.'],
  };
}
/** When a slot was last written (ms since epoch). */
export function savedAt(storage: StoragePort, slot: SaveSlot): number | null {
  try {
    const raw = storage.getItem(slotKey(slot));
    if (!raw) return null;
    const at = (JSON.parse(raw) as { savedAt?: unknown }).savedAt;
    return typeof at === 'number' && Number.isFinite(at) ? at : 0;
  } catch {
    return null;
  }
}
/** Slots that hold a save, newest first. */
export function saveSlots(storage: StoragePort): SaveSlot[] {
  return (['auto', 'manual'] as SaveSlot[])
    .map((slot) => ({ slot, at: savedAt(storage, slot) }))
    .filter((v): v is { slot: SaveSlot; at: number } => v.at !== null)
    .sort((a, b) => b.at - a.at)
    .map((v) => v.slot);
}
export function load(
  storage: StoragePort,
  slot: SaveSlot = 'manual',
): LoadResult {
  try {
    const raw = storage.getItem(slotKey(slot));
    return raw
      ? { ok: true, session: decodeSave(raw) }
      : { ok: false, message: 'No saved progress yet.' };
  } catch {
    return {
      ok: false,
      message:
        'Save unavailable or invalid. Existing saved data was left untouched.',
    };
  }
}
export function save(
  storage: StoragePort,
  s: Session,
  slot: SaveSlot = 'manual',
) {
  if (s.battle) return t('save.inBattle');
  try {
    const key = slotKey(slot);
    const raw = JSON.stringify({
      version: SAVE_VERSION,
      savedAt: Date.now(),
      content: CONTENT_HASH,
      player: copyPlayer(s.player),
      world: s.world,
    });
    decodeSave(raw);
    storage.setItem(key, raw);
    return slot === 'auto' ? t('save.auto') : t('save.manual');
  } catch {
    return t('save.failed');
  }
}
