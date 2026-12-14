import { smooth } from '../kinematics';
import { pose, type Key } from '../strikes/keyData';
import type { RigPose } from './stances';

// Seconds from the start of the hand movement. Both fighters and the
// projectile use the same catch and release beats.
export const CATCH = 0.15;
// The runner faces the viewer halfway through the turn after landing.
export const TURN_WINDUP = 0.158;
export const TURN = 0.32;
export const BRUSH = 0.11;
export const PALM_WINDUP = 0.07;
export const PUSH = 0.14;
// Leave room for the next catch even on the fastest volley (0.34s).
export const SHOT_REACH = 0.08;
export const SHOT_TURN = 0.26;
export const SHOT_WINDUP = SHOT_TURN * 0.5;
export const SHOT_HALF_WINDOW = 0.014;
const ELBOW_BEND = 34;
const bentArm = (pitch: number) => [
  pitch + ELBOW_BEND / 2,
  pitch - ELBOW_BEND / 2,
];
// Release on the forward tangent and let the arm finish the circle.
export const SHOT_RELEASE = SHOT_TURN * (5 / 6);

const base = { fNX: 21, fFX: -22, toeF: 4 };
const poised = pose({
  ...base,
  x: -9,
  y: 17,
  lean: -6,
  spine: 4,
  twist: 9,
  near: [-37, -132],
  far: [46, -56],
});
const catchHigh = pose({
  ...base,
  fNX: 32,
  x: 6,
  y: 13,
  lean: 7,
  twist: 13,
  head: -5,
  near: [-64, -126],
  far: [54, -28],
  glint: 0.54,
});
const evade = pose({
  ...base,
  fNX: 9,
  fFX: -29,
  x: -17,
  y: 22,
  lean: -15,
  spine: 4,
  head: 5,
  twist: 12,
  near: [-65, -121],
  far: [55, 12],
  glint: 0.62,
});
const yieldLow = pose({
  ...base,
  x: -18,
  y: 29,
  lean: -13,
  spine: 12,
  twist: -16,
  near: [14, -52],
  far: [-58, -103],
  cloth: 7,
});
const drive = pose({
  ...base,
  x: 27,
  y: 16,
  lean: 18,
  spine: 4,
  head: -12,
  twist: 15,
  near: [-81, -104],
  far: [66, 22],
  fNX: 35,
  toeF: 19,
  fFY: -4,
  stretch: 0.12,
  cloth: -10,
  glint: 0.82,
});
const follow = { ...drive, glint: 0, stretch: 0.03, cloth: -4 };
// Follow the dipping shoulder out of the pivot at the height of contact.
const guidePush = { ...drive, ...pose({ lean: drive.lean, near: [-61, -85] }) };
// Lift the leading foot as the hips turn. Step in to guide a runner,
// pull it back to let a swing pass in front of the body.
const shift = (into: boolean) =>
  pose({
    ...base,
    fNX: into ? 26 : 15,
    fNY: -10,
    toeN: into ? -10 : 18,
    x: -14,
    y: 23,
    lean: -8,
    twist: -5,
    near: [-19, -118],
    far: [36, -64],
  });
const palm = (catchPose: typeof evade): Key[] => [
  [0, poised],
  [BRUSH * 0.4, shift(catchPose === catchHigh)],
  [BRUSH, catchPose],
  [BRUSH + PALM_WINDUP, yieldLow],
  [BRUSH + PUSH, drive, 'in'],
  [BRUSH + PUSH + 0.055, drive],
  [0.42, follow],
  [0.68, poised],
];

const takeShot = pose({
  ...base,
  fNX: 32,
  x: 6,
  y: 13,
  lean: 7,
  twist: 13,
  head: -5,
  near: [-46, -115],
  far: [54, -28],
  glint: 0.28,
});

// Reach past the catch point, then give ground with the incoming shot.
// The next sweep circles the other way, using a slightly lower stance.
const sweep = (reverse: boolean): Key[] => [
  [0, poised],
  [SHOT_REACH - 0.03, takeShot],
  [SHOT_REACH, takeShot],
  [
    SHOT_REACH + SHOT_WINDUP,
    pose({
      x: -20,
      y: reverse ? 16 : 12,
      lean: reverse ? -12 : -9,
      spine: 4,
      head: 9,
      twist: -28,
      // Keep the elbow soft on both sides of the peak.
      near: bentArm(reverse ? -103 : -100),
      far: [-68, -30],
      stretch: 0.14,
      fNX: -82,
      fNY: reverse ? -14 : -19,
      fFX: 10,
      toeN: 20,
      cloth: 11,
    }),
  ],
  [
    SHOT_REACH + SHOT_RELEASE,
    pose({
      ...base,
      x: 13,
      y: 17,
      lean: 10,
      head: -6,
      twist: 13,
      near: [-62, -102],
      far: [55, 12],
      fNY: -7,
      toeF: 12,
      glint: 0.58,
    }),
  ],
  [SHOT_REACH + SHOT_TURN, drive],
  [SHOT_REACH + SHOT_TURN + 0.055, drive],
  [0.51, follow],
  [0.74, poised],
];

export function shotTurn(motion: string, time: number) {
  if (motion !== 'sweepHigh' && motion !== 'sweepLow') return 0;
  const t = time - SHOT_REACH;
  if (t <= 0 || t >= SHOT_TURN) return 0;
  // Ease into the straight-arm windup at half a revolution, then whip
  // through the release. The catch and release times stay fixed.
  let turn: number;
  if (t <= SHOT_WINDUP) {
    const u = t / SHOT_WINDUP;
    turn = 0.5 * (u + u * u * (1 - u));
  } else if (t < SHOT_RELEASE) {
    const u = (t - SHOT_WINDUP) / (SHOT_RELEASE - SHOT_WINDUP);
    turn = 0.5 + 0.38 * u * u * (1.75 - 0.75 * u);
  } else {
    turn = 1 - 0.12 * ((SHOT_TURN - t) / (SHOT_TURN - SHOT_RELEASE)) ** 2;
  }
  return (motion === 'sweepHigh' ? 1 : -1) * turn * 2 * Math.PI;
}

export function turnWithShot(p: RigPose, time: number, angle: number) {
  const t = time - SHOT_REACH;
  if (t < 0) {
    if (t > -0.06) p.x -= 10 * Math.sin((Math.PI * t) / 0.06);
    return;
  }
  if (!angle) return;
  // Unfold through the moving hold. Split the bend across both segments
  // so the hand keeps the same pitch as it reaches back and draws in.
  const reach = 1 - smooth(Math.abs(t - SHOT_WINDUP) / SHOT_HALF_WINDOW);
  p.arms.near.upper -= (ELBOW_BEND / 2) * reach;
  p.arms.near.lower += ELBOW_BEND * reach;
  p.stretch += 0.08 * reach;
  // Carry the inward movement through contact as the turn takes over.
  p.x -= 16 * (1 - Math.exp(-t / 0.014)) * (1 - t / SHOT_TURN) ** 2;
  const depth = Math.sin(angle);
  p.twist = p.twist * (1 - depth * depth) - 24 * depth;
  p.feet.near.y -= 12 * depth * depth;
  p.cloth += 10 * depth;
  if (depth < 0) p.glint *= 1 - depth * depth;
}

// These keys are shared between the standing catch, the repeated deflections
// and the release, so changing hands doesn't reset the feet between blows.
export const forcePoses: Record<
  | 'gatherForce'
  | 'receive'
  | 'guide'
  | 'pivot'
  | 'brushIn'
  | 'brushOut'
  | 'returnShot'
  | 'sweepHigh'
  | 'sweepLow'
  | 'returnPalm',
  Key[]
> = {
  gatherForce: [
    [0, {}],
    [
      0.18,
      pose({
        x: -6,
        y: 8,
        twist: -12,
        near: [15, -65],
        far: [-52, -140],
        fNY: -11,
      }),
    ],
    [
      0.41,
      pose({
        ...base,
        x: 6,
        y: 19,
        lean: 5,
        twist: 10,
        near: [-82, -128],
        far: [42, -54],
        glint: 0.44,
      }),
    ],
    [0.68, poised],
  ],
  receive: [
    [0, poised],
    [1, poised],
  ],
  guide: [
    [0, poised],
    [CATCH * 0.4, shift(true)],
    [CATCH, catchHigh],
    [
      CATCH + TURN_WINDUP,
      pose({
        ...base,
        x: 12,
        y: 27,
        lean: 7,
        spine: 5,
        twist: 10,
        near: [-58, -116],
        far: [68, 14],
        fNX: 32,
        cloth: 7,
      }),
    ],
    [CATCH + TURN, guidePush, 'in'],
    [CATCH + TURN + 0.08, { ...guidePush, glint: 0, stretch: 0.04, cloth: -4 }],
    [0.84, poised],
  ],
  // The oncoming runner is drawn down onto a planted foot and spun
  // through front view, then pitches forward into their own wind-up.
  pivot: [
    [0, pose({ x: 0, y: 14, lean: 8, near: [-28, -82, -112], far: [56, 8] })],
    [
      TURN * 0.6,
      pose({
        x: -6,
        y: 30,
        lean: 15,
        spine: 8,
        twist: -10,
        near: [44, 8, -42],
        far: [-70, -112],
        fFX: -40,
        fFY: -12,
        fNY: -21,
      }),
    ],
    [
      TURN,
      pose({
        x: 8,
        y: 17,
        lean: 37,
        spine: 9,
        head: -14,
        near: [76, 28, 72],
        far: [-70, -98],
        fNX: 6,
        fFX: -54,
        fFY: -26,
        toeF: 35,
        cloth: -10,
      }),
    ],
  ],
  brushIn: [
    [0, poised],
    [BRUSH * 0.4, shift(false)],
    [BRUSH, evade],
    [BRUSH + 0.045, { ...evade, glint: 0 }],
    [0.25, yieldLow],
  ],
  brushOut: [
    [0, yieldLow],
    [
      BRUSH,
      pose({
        ...base,
        x: -10,
        y: 26,
        lean: -9,
        twist: -22,
        near: [48, -48],
        far: [-74, -106],
      }),
    ],
    [0.25, poised],
  ],
  returnShot: palm(catchHigh),
  sweepHigh: sweep(false),
  sweepLow: sweep(true),
  returnPalm: palm(evade),
};
export type ForceMotion = keyof typeof forcePoses;
export const isForceMotion = (motion: string): motion is ForceMotion =>
  Object.hasOwn(forcePoses, motion);
