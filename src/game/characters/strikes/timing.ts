/**
 * Keyframed combat motion timing tables and impact queries.
 *
 * Each blow reads as four beats: a wind-up that is reached early and held, a
 * snap of a few frames into the contact pose, a short freeze on contact, and a
 * follow-through that overshoots and settles. Multi-hit skills repeat that on a
 * fixed rhythm, so the rig can tell the stage exactly when every blow lands.
 */
export type StrikeMotion =
  | 'attack'
  | 'thrust'
  | 'chop'
  | 'throw'
  | 'bolt'
  | 'burst'
  | 'shatter'
  | 'fire';
/** The leap in to a melee target and the hop back home. */
export type TravelMotion = 'dash' | 'retreat';
/** Poses that punctuate out-of-combat interactions. */
export type GestureMotion = 'salute' | 'purchase';
export type KeyedMotion = StrikeMotion | TravelMotion | GestureMotion;

/**
 * Seconds for each beat of a blow. `wind` runs from the start to the first
 * contact (or release) and ends with the `snap`, the only fast part. `stop`
 * freezes the contact pose, `follow` is the overshoot past it, `interval`
 * separates repeated contacts, and `recover` runs from the last contact back
 * to the ready stance.
 */
export const strikeTiming: Record<
  StrikeMotion,
  {
    wind: number;
    snap: number;
    stop: number;
    follow: number;
    interval: number;
    recover: number;
  }
> = {
  attack: {
    wind: 0.46,
    snap: 0.06,
    stop: 0.04,
    follow: 0.07,
    interval: 0.32,
    recover: 0.62,
  },
  thrust: {
    wind: 0.46,
    snap: 0.05,
    stop: 0.05,
    follow: 0.06,
    interval: 0.32,
    recover: 0.6,
  },
  // The heavy overhead blow (the Haymaker, Execution cut, Ground smash,
  // Falling mountain): a long, deep wind-up, a snap faster than any other,
  // a long freeze on contact and a slow recovery.
  chop: {
    wind: 1.05,
    snap: 0.06,
    stop: 0.1,
    follow: 0.14,
    interval: 0.5,
    recover: 1.05,
  },
  throw: {
    wind: 0.44,
    snap: 0.06,
    stop: 0,
    follow: 0.08,
    interval: 0.34,
    recover: 0.56,
  },
  bolt: {
    wind: 0.52,
    snap: 0.06,
    stop: 0.03,
    follow: 0.08,
    interval: 0.38,
    recover: 0.62,
  },
  burst: {
    wind: 0.66,
    snap: 0.07,
    stop: 0.05,
    follow: 0.09,
    interval: 0.52,
    recover: 0.8,
  },
  // The Monk's shield-breaking palm: the longest wind-up of any
  // blow, so the player sees it coming, and the longest freeze on contact.
  shatter: {
    wind: 1.2,
    snap: 0.05,
    stop: 0.14,
    follow: 0.1,
    interval: 0.6,
    recover: 1.0,
  },
  // A matchlock shot: already aimed, a long held breath while the match
  // cord flares, then the bang, a hard kick back and a slow settle.
  fire: {
    wind: 1.0,
    snap: 0.03,
    stop: 0.12,
    follow: 0.2,
    interval: 0.5,
    recover: 1.0,
  },
};

export const fixedDuration: Record<TravelMotion | GestureMotion, number> = {
  dash: 0.48,
  retreat: 0.38,
  salute: 1.1,
  purchase: 0.9,
};

/** When the root is airborne during a travel motion, as fractions of it. */
export const travelWindow: Record<
  TravelMotion,
  { start: number; end: number; arc: number }
> = {
  dash: { start: 0.26, end: 0.88, arc: 55 },
  retreat: { start: 0.15, end: 0.85, arc: 35 },
};

export const melee = new Set<string>(['attack', 'thrust', 'chop', 'shatter']);

/** Screen pixels per second; a ranged blow lands when its projectile arrives. */
export const projectileSpeed: Partial<Record<StrikeMotion, number>> = {
  // Projectiles are fast and violent; the time goes on the wind-up and the
  // aftermath instead (see rule 9 of gamedesign.md).
  throw: 3200,
  bolt: 2800,
  burst: 2000,
  // Near instant: the wind-up is long, the shot is not.
  fire: 7000,
};

export const isStrike = (m: string): m is StrikeMotion => m in strikeTiming;
export const isKeyed = (m: string): m is KeyedMotion =>
  isStrike(m) || m in fixedDuration;

const contactCache = new Map<string, readonly number[]>();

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
 * in, at its contact, plus the flight time to each ranged target. One list
 * per entry of `ranges`, or a single list for melee.
 */
export function impactTimes(
  motion: StrikeMotion,
  hits: number,
  { leap = false, ranges = [] }: { leap?: boolean; ranges?: number[] } = {},
) {
  const lead = leap ? fixedDuration.dash : 0,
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
