import { smooth } from './kinematics';

/**
 * Keyframed combat motions. Each blow reads as four beats: a wind-up that is
 * reached early and held, a snap of a few frames into the contact pose, a
 * short freeze on contact, and a follow-through that overshoots and settles.
 * Multi-hit skills repeat that on a fixed rhythm, so the rig can tell the
 * stage exactly when every blow lands.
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
 * to the ready stance. The wind-up and recovery are long so the pose on either
 * side of the blow can be read; the snap is three or four frames.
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

/** Seconds after the motion starts at which each blow lands or is released. */
export function contactTimes(motion: StrikeMotion, hits: number) {
  const { wind, interval } = strikeTiming[motion];
  return Array.from(
    { length: Math.max(1, hits) },
    (_, k) => wind + k * interval,
  );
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
    speed = projectileSpeed[motion];
  return (ranges.length ? ranges : [0]).map((r) =>
    contactTimes(motion, hits).map((c) => lead + c + (speed ? r / speed : 0)),
  );
}
export function keyedDuration(motion: KeyedMotion, hits = 1) {
  if (!isStrike(motion)) return fixedDuration[motion];
  const { wind, interval, recover } = strikeTiming[motion];
  return wind + (Math.max(1, hits) - 1) * interval + recover;
}

/** Everything a keyframe can move. Arm and wrist channels are angles. */
type Channels = {
  x: number;
  y: number;
  lean: number;
  spine: number;
  head: number;
  twist: number;
  aNU: number;
  aNL: number;
  aFU: number;
  aFL: number;
  wrist: number;
  fNX: number;
  fNY: number;
  fFX: number;
  fFY: number;
  toeN: number;
  toeF: number;
  slash: number;
  glow: number;
  cloth: number;
  /** Arm length beyond normal, as a fraction: positive stretches the reach. */
  stretch: number;
  /** Torso length beyond normal: negative squashes it, positive stretches. */
  squash: number;
  /** Qi being drawn in toward the hands, 0..1, through a wind-up. */
  charge: number;
  /** A glint on the weapon at the top of a heavy wind-up, 0..1. */
  glint: number;
};
/** Offsets from the ready stance, so class stances still show through. */
type Delta = Partial<Channels>;
const ANGLES = new Set<keyof Channels>(['aNU', 'aNL', 'aFU', 'aFL', 'wrist']);

/** The guard every strike starts from and returns to; `poses.ts` builds on it. */
export const READY_ARMS = {
  near: { upper: -32, lower: -88 },
  far: { upper: 2, lower: -105 },
  wrist: -8,
};

/**
 * A key pose, written as it should look on screen rather than as offsets.
 * Angles are measured from straight down: -90 points at the target, 180 up,
 * 90 behind. `near` and `far` give each arm's upper-arm and forearm
 * directions, and `near[2]` the direction a held weapon points. The rig hangs
 * the arms off the leaning torso and stores the forearm relative to the upper
 * arm, so this converts to those terms. `form` is the squash and stretch: how
 * much longer than normal the arms and the torso are drawn. A wind-up
 * compresses, the blow stretches into the target, the landing squashes; it is
 * kept slight and lasts only a few frames either side of the contact.
 */
function pose(
  body: Delta,
  near: [upper: number, fore: number, blade?: number],
  far?: [upper: number, fore: number],
  form?: [stretch: number, squash: number],
): Delta {
  const lean = body.lean ?? 0;
  const delta: Delta = {
    ...body,
    aNU: near[0] - lean - READY_ARMS.near.upper,
    aNL: near[1] - near[0] - READY_ARMS.near.lower,
  };
  if (near[2] !== undefined)
    delta.wrist = near[2] - (near[1] - lean) - READY_ARMS.wrist;
  if (far) {
    delta.aFU = far[0] - lean - READY_ARMS.far.upper;
    delta.aFL = far[1] - far[0] - READY_ARMS.far.lower;
  }
  if (form) [delta.stretch, delta.squash] = form;
  return delta;
}
/** Up on the toes, for the top of an overhead wind-up. */
const TIPTOE: Delta = { toeN: 35, fNY: -6.3, toeF: 23, fFY: -4 };

/** The three poses of one blow. Angle channels blend the short way round. */
type Blow = { wind: Delta; hit: Delta; follow: Delta };

// Slash: the blade is drawn back over the rear shoulder with the body coiled
// away from the target, comes over the top onto it, and carries on down until
// its point is at the ground ahead, the torso following it through.
const slash: Blow = {
  wind: pose(
    {
      x: -12,
      y: 3,
      lean: -14,
      spine: -8,
      head: 8,
      twist: -10,
      fNX: -5,
      fFX: -3,
    },
    [140, 95, 120],
    [-70, -92],
    [-0.06, -0.05],
  ),
  hit: pose(
    {
      x: 18,
      y: 6,
      lean: 16,
      spine: 7,
      head: -6,
      twist: 10,
      fNX: 14,
      fFX: -5,
      slash: 1,
    },
    [-75, -72, -78],
    [40, -45],
    [0.2, 0.06],
  ),
  follow: pose(
    {
      x: 23,
      y: 12,
      lean: 27,
      spine: 11,
      head: -16,
      twist: 14,
      fNX: 16,
      fFX: -6,
      slash: 0.5,
    },
    [-20, -12, 12],
    [65, 30],
    [0.06, -0.08],
  ),
};
// The backhand rises from where the forehand finished and ends high behind the
// head, which is where the next forehand winds up: alternate blows flow into
// each other instead of re-cocking every time.
const backhand: Omit<Blow, 'wind'> = {
  hit: pose(
    {
      x: 21,
      y: 4,
      lean: 2,
      spine: -2,
      twist: -4,
      fNX: 14,
      fFX: -5,
      slash: 1,
    },
    [-135, -140, -120],
    [30, -50],
    [0.2, 0.08],
  ),
  follow: pose(
    {
      x: 16,
      y: 2,
      lean: -8,
      spine: -6,
      head: 6,
      twist: -10,
      fNX: 12,
      fFX: -5,
      slash: 0.5,
    },
    [165, 150, 135],
    [-60, -85],
    [0.05, 0.05],
  ),
};
// Thrust: the hilt is drawn back to the ribs with the point already level at
// the target, the free hand sighting along it; the lunge drives the whole body
// behind the point and overshoots a little before it is pulled back.
const thrust: Blow = {
  wind: pose(
    {
      x: -14,
      y: 8,
      lean: -10,
      spine: -5,
      head: 6,
      twist: -12,
      fNX: -6,
      fFX: -4,
    },
    [55, -80, -88],
    [-80, -88],
    [-0.08, -0.06],
  ),
  hit: pose(
    {
      x: 34,
      y: 10,
      lean: 18,
      spine: 6,
      head: -8,
      twist: 12,
      fNX: 22,
      fFX: -4,
      slash: 1,
    },
    [-82, -84, -88],
    [50, 20],
    [0.24, 0.08],
  ),
  follow: pose(
    {
      x: 38,
      y: 13,
      lean: 22,
      spine: 7,
      head: -10,
      twist: 14,
      fNX: 24,
      fFX: -2,
      slash: 0.4,
    },
    [-86, -88, -90],
    [60, 28],
    [0.12, 0.04],
  ),
};
// Shatter: sinks low and draws the palm back past the hip, the free hand held
// out flat at the target, while qi gathers in the palm; then the whole body
// drives the palm straight through, arm locked, and leans on past it.
const shatter: Blow = {
  wind: pose(
    {
      x: -26,
      y: 22,
      lean: -14,
      spine: -8,
      head: 8,
      twist: -20,
      fNX: -10,
      fFX: -8,
    },
    [80, 10],
    [-92, -90],
    [-0.1, -0.14],
  ),
  hit: pose(
    {
      x: 46,
      y: 14,
      lean: 24,
      spine: 8,
      head: -10,
      twist: 18,
      fNX: 30,
      fFX: -6,
      slash: 1,
    },
    [-90, -90],
    [70, 40],
    [0.32, 0.1],
  ),
  follow: pose(
    {
      x: 50,
      y: 18,
      lean: 28,
      spine: 9,
      head: -12,
      twist: 20,
      fNX: 32,
      fFX: -4,
      slash: 0.4,
    },
    [-92, -94],
    [76, 46],
    [0.14, 0.04],
  ),
};
// Fire: the gun is already at the shoulder, level at the target; the shot
// kicks the muzzle up and the body back, and both settle slowly.
const fire: Blow = {
  wind: pose(
    { x: -2, y: 4, lean: 1, spine: -2, head: 7 },
    [-45, -135, -90],
    [-78, -100],
  ),
  hit: pose(
    { x: -20, y: 2, lean: -16, spine: -7, head: -2, fNX: -4 },
    [-34, -162, -114],
    [-66, -128],
    [0, -0.08],
  ),
  follow: pose(
    { x: -16, y: 4, lean: -10, spine: -5, head: 2 },
    [-40, -150, -104],
    [-72, -116],
  ),
};
// Chop: both hands lift the blade overhead until it hangs down the back, up on
// the toes; it comes down through the target and buries itself in the ground,
// the body folding over it.
const chop: Blow = {
  wind: pose(
    { x: -4, y: -6, lean: -12, spine: -9, head: 2, fNX: 2, ...TIPTOE },
    [165, 120, 100],
    [150, 110],
    [0.05, 0.1],
  ),
  hit: pose(
    {
      x: 20,
      y: 14,
      lean: 28,
      spine: 10,
      head: -12,
      fNX: 14,
      fFX: -6,
      slash: 1,
    },
    [-62, -58, -62],
    [-50, -48],
    [0.2, 0],
  ),
  follow: pose(
    {
      x: 24,
      y: 26,
      lean: 40,
      spine: 12,
      head: -22,
      fNX: 16,
      fFX: -6,
      slash: 0.5,
    },
    [-25, -20, -42],
    [-15, -12],
    [0.05, -0.14],
  ),
};
// Throw: the hand is cocked behind the head with the free arm pointing at the
// target, whips over the top, and carries on down across the body.
const throwing: Blow = {
  wind: pose(
    {
      x: -12,
      y: 4,
      lean: -16,
      spine: -8,
      head: 8,
      twist: -12,
      fNX: -6,
      fFX: -3,
    },
    [130, 60],
    [-78, -92],
    [-0.05, -0.04],
  ),
  hit: pose(
    { x: 14, y: 5, lean: 18, spine: 8, head: -8, twist: 12, fNX: 12, fFX: -5 },
    [-80, -86],
    [45, -30],
    [0.22, 0.06],
  ),
  follow: pose(
    {
      x: 18,
      y: 10,
      lean: 30,
      spine: 10,
      head: -18,
      twist: 16,
      fNX: 14,
      fFX: -5,
    },
    [-20, -10],
    [70, 40],
    [0.05, -0.06],
  ),
};
// Bolt: both hands chambered at the rear hip with the body coiled over them,
// then driven out level with the shoulders, where the bolt leaves; the palms
// kick up with the recoil.
const bolt: Blow = {
  wind: pose(
    {
      x: -10,
      y: 9,
      lean: -8,
      spine: -4,
      head: 4,
      twist: -10,
      fFX: -4,
      glow: 0.8,
    },
    [28, -70],
    [18, -88],
    [-0.1, -0.08],
  ),
  hit: pose(
    {
      x: 14,
      y: 6,
      lean: 10,
      spine: 4,
      head: -6,
      twist: 8,
      fNX: 12,
      fFX: -6,
      glow: 1,
    },
    [-90, -87],
    [-84, -80],
    [0.2, 0.05],
  ),
  follow: pose(
    {
      x: 18,
      y: 8,
      lean: 14,
      spine: 5,
      head: -8,
      twist: 10,
      fNX: 13,
      fFX: -6,
      glow: 0.7,
    },
    [-96, -104],
    [-88, -94],
    [0.08, 0],
  ),
};
// Burst: both arms reach overhead, up on the toes, then the whole body drops
// and the palm slams the ground.
const burst: Blow = {
  wind: pose(
    { y: -6, lean: -10, spine: -10, head: -8, glow: 1, ...TIPTOE },
    [178, 160],
    [165, 150],
    [0.08, 0.12],
  ),
  hit: pose(
    {
      x: 6,
      y: 52,
      lean: 40,
      spine: 12,
      head: -16,
      fNX: 12,
      fFX: -10,
      glow: 0.9,
    },
    [-15, -8],
    [-8, -2],
    [0.15, -0.15],
  ),
  follow: pose(
    {
      x: 8,
      y: 56,
      lean: 44,
      spine: 13,
      head: -20,
      fNX: 12,
      fFX: -10,
      glow: 0.5,
    },
    [-12, -5],
    [-5, 0],
    [0, -0.18],
  ),
};

/** Blow `k` of a strike; `previous` is where the blow before it finished. */
function blow(motion: StrikeMotion, k: number, previous?: Blow): Blow {
  switch (motion) {
    case 'attack':
      return k % 2 && previous
        ? { ...backhand, wind: { ...previous.follow, slash: 0 } }
        : slash;
    case 'thrust':
      // Later thrusts draw back without giving up the ground already taken.
      return k
        ? { ...thrust, wind: { ...thrust.wind, x: 8, fNX: 12 } }
        : thrust;
    case 'chop':
      return chop;
    case 'throw':
      return throwing;
    case 'bolt':
      return bolt;
    case 'burst':
      return burst;
    case 'shatter':
      return shatter;
    case 'fire':
      return fire;
  }
}

/**
 * How a key is approached. `out` arrives fast and settles, for reaching a
 * wind-up or overshooting past a contact; `in` starts slow and is fastest as it
 * arrives, for the snap into a blow; the default eases both ends.
 */
type Ease = 'inout' | 'in' | 'out';
const eases: Record<Ease, (u: number) => number> = {
  inout: smooth,
  in: (u) => u ** 3,
  out: (u) => 1 - (1 - u) ** 3,
};
type Key = [time: number, delta: Delta, ease?: Ease];

const BODY: (keyof Channels)[] = ['x', 'y', 'lean', 'spine', 'twist'];
/**
 * The same pose pushed a little further from the ready stance. A held pose
 * that keeps creeping this way stays alive, where a frozen one looks dead.
 */
function deepen(delta: Delta, amount: number): Delta {
  const out = { ...delta };
  for (const key of BODY)
    if (out[key] !== undefined) out[key] = out[key]! * (1 + amount);
  return out;
}

function strikeKeys(motion: StrikeMotion, hits: number): Key[] {
  const { snap, stop, follow, recover } = strikeTiming[motion];
  const contacts = contactTimes(motion, hits);
  const keys: Key[] = [[0, {}]];
  const gathers =
      motion === 'bolt' || motion === 'burst' || motion === 'shatter',
    // The heavy cut and the matchlock glint at the top of the wind-up.
    tell: Delta = motion === 'chop' || motion === 'fire' ? { glint: 1 } : {},
    // The shield-breaking palm sinks deepest into its held wind-up.
    hold = motion === 'shatter' ? 0.35 : motion === 'chop' ? 0.3 : 0.18;
  let previous: Blow | undefined;
  contacts.forEach((c, k) => {
    const b = blow(motion, k, previous);
    // The wind-up is reached well before the blow and held, sinking a little
    // deeper, so there is a pose to read before anything fast happens.
    const from = k ? contacts[k - 1] + stop + follow : 0,
      coiled = from + (c - snap - from) * (k ? 0.7 : 0.5);
    // The wind-up also announces the move: qi techniques visibly gather
    // until the instant of release, and the heavy cut glints at its top.
    keys.push(
      [coiled, { ...b.wind, ...(gathers && { charge: 0.5 }), ...tell }, 'out'],
      [
        c - snap,
        {
          ...deepen(b.wind, hold),
          ...(gathers && { charge: 1 }),
          ...(motion === 'shatter' && { glint: 1 }),
        },
      ],
      [c, b.hit, 'in'],
    );
    if (stop) keys.push([c + stop, b.hit]);
    keys.push([c + stop + follow, b.follow, 'out']);
    previous = b;
  });
  const last = contacts[contacts.length - 1],
    settled = last + stop + follow;
  keys.push(
    // The follow-through hangs, still drifting, before the guard comes back.
    [
      settled + (last + recover - settled) * 0.42,
      { ...deepen(previous!.follow, 0.08), slash: 0 },
    ],
    [last + recover, {}],
  );
  return keys;
}

/** Travel and gesture keys, as fractions of the motion's duration. */
const fractionKeys: Record<TravelMotion | GestureMotion, Key[]> = {
  dash: [
    [0, {}],
    // Sinks and loads the legs, arms swept back, before leaving the ground.
    [
      0.24,
      {
        y: 18,
        lean: 16,
        spine: 5,
        head: -8,
        aNU: 66,
        aNL: 48,
        aFU: 60,
        aFL: 70,
        fNX: 4,
        squash: -0.14,
      },
      'out',
    ],
    [
      0.56,
      {
        y: -4,
        lean: 26,
        spine: 6,
        head: -12,
        aNU: 96,
        aNL: 68,
        aFU: 70,
        aFL: 90,
        fNY: -42,
        fFX: 5,
        fFY: -32,
        toeN: 30,
        toeF: 30,
        cloth: -6,
        squash: 0.12,
        stretch: 0.05,
      },
    ],
    [
      0.88,
      { y: 16, lean: 12, spine: 3, fNX: 12, fFX: -7, aNU: 16, squash: -0.12 },
      'in',
    ],
    [1, { y: 10, lean: 8, fNX: 10, fFX: -6, squash: -0.05 }, 'out'],
  ],
  retreat: [
    [0, {}],
    [0.15, { y: 10, lean: -3, aNU: 26, squash: -0.1 }],
    [
      0.5,
      {
        y: -4,
        lean: -10,
        spine: -4,
        aNU: 46,
        aNL: 3,
        aFU: 50,
        aFL: 30,
        fNX: -10,
        fNY: -36,
        fFX: -3,
        fFY: -28,
        toeN: 25,
        toeF: 25,
        cloth: 5,
        squash: 0.08,
      },
    ],
    [0.85, { y: 8, squash: -0.08 }],
    [1, {}],
  ],
  // Baoquan: the right fist pressed into the left palm before the chest,
  // held through a shallow bow. Offsets are from the relaxed idle arms.
  salute: [
    [0, {}],
    [0.2, { aNU: -52, aNL: -152, aFU: -20, aFL: -106, head: 2 }],
    [0.35, { aNU: -52, aNL: -152, aFU: -20, aFL: -106, lean: 14, head: 10 }],
    [0.72, { aNU: -52, aNL: -152, aFU: -20, aFL: -106, lean: 14, head: 10 }],
    [0.88, { aNU: -52, aNL: -152, aFU: -20, aFL: -106, head: 2 }],
    [1, {}],
  ],
  // Hand out level to pay or take, a nod, hand back.
  purchase: [
    [0, {}],
    [0.3, { aNU: -78, aNL: -10, lean: 4, head: 4 }],
    [0.55, { aNU: -78, aNL: -10, lean: 4, head: 8 }],
    [0.8, { aNU: -28, aNL: -15, head: 2 }],
    [1, {}],
  ],
};

type PoseLike = {
  x: number;
  y: number;
  lean: number;
  spine: number;
  head: number;
  twist: number;
  wrist: number;
  slash: number;
  glow: number;
  cloth: number;
  stretch: number;
  squash: number;
  charge: number;
  glint: number;
  arms: {
    near: { upper: number; lower: number };
    far: { upper: number; lower: number };
  };
  feet: {
    near: { x: number; y: number; toe: number };
    far: { x: number; y: number; toe: number };
  };
};
const read = (p: PoseLike): Channels => ({
  x: p.x,
  y: p.y,
  lean: p.lean,
  spine: p.spine,
  head: p.head,
  twist: p.twist,
  aNU: p.arms.near.upper,
  aNL: p.arms.near.lower,
  aFU: p.arms.far.upper,
  aFL: p.arms.far.lower,
  wrist: p.wrist,
  fNX: p.feet.near.x,
  fNY: p.feet.near.y,
  fFX: p.feet.far.x,
  fFY: p.feet.far.y,
  toeN: p.feet.near.toe,
  toeF: p.feet.far.toe,
  slash: p.slash,
  glow: p.glow,
  cloth: p.cloth,
  stretch: p.stretch,
  squash: p.squash,
  charge: p.charge,
  glint: p.glint,
});

/** Poses `p` (already in its ready stance) at `time` seconds into `motion`. */
export function applyKeys(
  p: PoseLike,
  motion: KeyedMotion,
  time: number,
  hits = 1,
) {
  const ready = read(p);
  const keys = isStrike(motion)
    ? strikeKeys(motion, hits)
    : fractionKeys[motion].map(([t, d, e]): Key => [
        t * fixedDuration[motion],
        d,
        e,
      ]);
  let i = 0;
  while (i < keys.length - 2 && time >= keys[i + 1][0]) i++;
  const [t0, a] = keys[i],
    [t1, b, ease = 'inout'] = keys[i + 1];
  const u = Math.max(0, Math.min(1, (time - t0) / Math.max(1e-6, t1 - t0)));
  const w = eases[ease](u);
  const c = {} as Channels;
  for (const key of Object.keys(ready) as (keyof Channels)[]) {
    const from = ready[key] + (a[key] ?? 0),
      to = ready[key] + (b[key] ?? 0);
    const span = ANGLES.has(key)
      ? ((((to - from) % 360) + 540) % 360) - 180
      : to - from;
    c[key] = from + span * w;
  }
  Object.assign(p, {
    x: c.x,
    y: c.y,
    lean: c.lean,
    spine: c.spine,
    head: c.head,
    twist: c.twist,
    wrist: c.wrist,
    slash: c.slash,
    glow: c.glow,
    cloth: c.cloth,
    stretch: c.stretch,
    squash: c.squash,
    charge: c.charge,
    glint: c.glint,
  });
  p.arms.near = { upper: c.aNU, lower: c.aNL };
  p.arms.far = { upper: c.aFU, lower: c.aFL };
  p.feet.near = { x: c.fNX, y: c.fNY, toe: c.toeN };
  p.feet.far = { x: c.fFX, y: c.fFY, toe: c.toeF };
}
