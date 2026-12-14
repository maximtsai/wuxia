import motions from '../../../content/data/motions.json' with { type: 'json' };

/**
 * Keyframed combat motion timing tables and impact queries. The numbers are
 * authored in `src/content/data/motions.json`.
 *
 * Each blow reads as four beats: a wind-up that is reached early and held, a
 * snap of a few frames into the contact pose, a short freeze on contact, and a
 * follow-through that overshoots and settles. Multi-hit skills repeat that on a
 * fixed rhythm, so the rig can tell the stage exactly when every blow lands.
 */
export type StrikeMotion =
  | 'basicCut'
  | 'basicRise'
  | 'attack'
  | 'thrust'
  | 'speedStrike'
  | 'jab'
  | 'smack'
  | 'slice'
  | 'chop'
  | 'uppercut'
  | 'throw'
  | 'bolt'
  | 'burst'
  | 'shatter'
  | 'fire';
/**
 * The leap in to a melee target and the hop back home, and the hurried walk
 * there and back of a fighter too timid to leap.
 */
export type TravelMotion = 'dash' | 'retreat' | 'approach' | 'withdraw';
/** Poses that punctuate out-of-combat interactions. */
export type GestureMotion = 'salute' | 'purchase';
export type KeyedMotion = StrikeMotion | TravelMotion | GestureMotion;

/** The whole of `motions.json`, as the motion editor edits it. */
export type MotionData = typeof motions;
export type StrikeTiming = MotionData['strikes'][StrikeMotion]['timing'];

/**
 * Seconds for each beat of a blow, from `motions.json`. `wind` runs from the
 * start to the first contact (or release) and ends with the `snap`, the only
 * fast part. `stop` freezes the contact pose, `follow` is the overshoot past
 * it, `interval` separates repeated contacts, and `recover` runs from the last
 * contact back to the ready stance.
 */
export const strikeTiming = {} as Record<StrikeMotion, StrikeTiming>;

/** The last part of Speed Strike's windup is completely still and silent. */
export const SPEED_STILL = 0.12;

export const fixedDuration = {} as Record<TravelMotion | GestureMotion, number>;

/**
 * When the root crosses the ground during a travel motion, as fractions of
 * it, and how high it rises on the way: a walk stays on the ground.
 */
export const travelWindow = {} as Record<
  TravelMotion,
  { start: number; end: number; arc: number }
>;

export const melee = new Set<string>([
  'basicCut',
  'basicRise',
  'attack',
  'thrust',
  'speedStrike',
  'jab',
  'smack',
  'slice',
  'chop',
  'uppercut',
  'shatter',
]);

/**
 * Screen pixels per second; a ranged blow lands when its projectile arrives.
 * Projectiles are fast and violent; the time goes on the wind-up and the
 * aftermath instead (see section 8 of GAMEDESIGN_README_LITE.md).
 */
export const projectileSpeed: Partial<Record<StrikeMotion, number>> = {};

export const isStrike = (m: string): m is StrikeMotion => m in strikeTiming;
export const isBasicSwing = (
  motion: string,
): motion is 'basicCut' | 'basicRise' =>
  motion === 'basicCut' || motion === 'basicRise';

/** The first windup key is already reached when a basic attack lands. */
export function firstWindup(motion: StrikeMotion) {
  const { wind, snap } = strikeTiming[motion];
  return (wind - snap) * 0.5;
}

export const isKeyed = (m: string): m is KeyedMotion =>
  isStrike(m) || m in fixedDuration;

const contactCache = new Map<string, readonly number[]>();

/**
 * Fills the tables above from `data`, in place so every reader sees the
 * change. Runs once on load; the motion editor runs it again with its edits.
 */
export function loadTiming(data: MotionData) {
  for (const [motion, strike] of Object.entries(data.strikes) as [
    StrikeMotion,
    MotionData['strikes'][StrikeMotion],
  ][]) {
    strikeTiming[motion] = strike.timing;
    if ('projectileSpeed' in strike)
      projectileSpeed[motion] = strike.projectileSpeed;
  }
  for (const [motion, travel] of Object.entries(data.travel))
    travelWindow[motion as TravelMotion] = travel.window;
  for (const [motion, keyed] of Object.entries({
    ...data.travel,
    ...data.gestures,
  }))
    fixedDuration[motion as TravelMotion | GestureMotion] = keyed.duration;
  contactCache.clear();
}
loadTiming(motions);

/** Seconds after the motion starts at which each blow lands or is released. */
export function contactTimes(motion: StrikeMotion, hits: number) {
  const count = Math.max(1, hits);
  const key = `${motion}:${count}`;
  let cached = contactCache.get(key);
  if (!cached) {
    const { wind, interval } = strikeTiming[motion];
    cached = Array.from({ length: count }, (_, k) => wind + k * interval);
    contactCache.set(key, cached);
  }
  return cached;
}

/**
 * When each blow lands, in seconds from the action starting: after any leap
 * in (or the walk in, when `by` says so), at its contact, plus the flight
 * time to each ranged target. One list per entry of `ranges`, or a single
 * list for melee.
 */
export function impactTimes(
  motion: StrikeMotion,
  hits: number,
  {
    leap = false,
    by = 'dash',
    ranges = [],
  }: { leap?: boolean; by?: TravelMotion; ranges?: number[] } = {},
) {
  // Speed Strike passes through during the snap. The impact comes a beat
  // later, while the attacker is holding the finishing pose.
  const lead =
      motion === 'speedStrike'
        ? Math.min(0.3, strikeTiming.speedStrike.stop)
        : leap
          ? fixedDuration[by] -
            (by === 'dash' && isBasicSwing(motion) ? firstWindup(motion) : 0)
          : 0,
    speed = projectileSpeed[motion],
    contacts = contactTimes(motion, hits);
  return (ranges.length ? ranges : [0]).map((r) =>
    contacts.map((c) => lead + c + (speed ? r / speed : 0)),
  );
}

export function keyedDuration(motion: KeyedMotion, hits = 1) {
  if (!isStrike(motion)) return fixedDuration[motion];
  const { wind, interval, recover } = strikeTiming[motion];
  return wind + (Math.max(1, hits) - 1) * interval + recover;
}
