import type { GestureMotion, StrikeMotion, TravelMotion } from './timing';

/** Everything a keyframe can move. Arm and wrist channels are angles. */
export type Channels = {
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
export type Delta = Partial<Channels>;

export type Ease = 'inout' | 'in' | 'out';
export type Key = [time: number, delta: Delta, ease?: Ease];

/** The guard every strike starts from and returns to; `poses` builds on it. */
export const READY_ARMS = {
  near: { upper: -32, lower: -88 },
  far: { upper: 2, lower: -105 },
  wrist: -8,
};

/**
 * A key pose, written as it should look on screen rather than as offsets.
 * Angles are measured from straight down: -90 points at the target, 180 up,
 * 90 behind. `near` and `far` give each arm's upper-arm and forearm
 * directions, and `near[2]` the direction a held weapon points.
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
export type Blow = { wind: Delta; hit: Delta; follow: Delta };

// Slash: blade drawn back over the rear shoulder, over the top, down ahead.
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

// Backhand rises from where forehand finished and ends high behind the head.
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
export function blow(motion: StrikeMotion, k: number, previous?: Blow): Blow {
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

/** Travel and gesture keys, as fractions of the motion's duration. */
export const fractionKeys: Record<TravelMotion | GestureMotion, Key[]> = {
  dash: [
    [0, {}],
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
  // Baoquan: the right fist pressed into the left palm before the chest.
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
