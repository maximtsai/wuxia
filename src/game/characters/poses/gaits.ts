import { clamp01, smooth } from '../kinematics';

/** Fraction of a walk cycle a foot stays planted; the remainder is its swing. */
const STANCE = 0.6;
/** Ankle height at contact, in rig-local units above the root. */
export const GROUND = -7;
/** Ankle-to-toe length. Pivoting over the toe lifts the ankle by its sine. */
export const FOOT = 11;
/** Hip height above the root in the combat stance. */
export const HIP_HEIGHT = -109;
/** Hip-to-ankle length of a walking stance leg and leading leg at heel strike. */
const STANCE_LEG = 107.6,
  STRIKE_LEG = 107.7;
const WALK_TWIST = 6;
const MIN_RANGE = 18,
  MAX_RANGE = 40;

export type Foot = { x: number; y: number; toe: number };

/** Half the sweep of a planted foot, for a 0..1 stride scale. */
export const footRange = (stride: number) =>
  MIN_RANGE + (MAX_RANGE - MIN_RANGE) * clamp01(stride);

/** Ground a walk cycle covers so feet never skate. */
export const cycleDistance = (stride: number) =>
  (footRange(stride) * 2) / STANCE;

/** Where a foot lands and leaves relative to the hips, and how it returns. */
type Gait = {
  front: number;
  back: number;
  duty: number;
  lift: number;
  skew: number;
  land: number;
};

const runGait = (stride: number): Gait => {
  const s = clamp01(stride);
  return {
    front: 24 + 8 * s,
    back: 40 + 6 * s,
    duty: 0.4 - 0.08 * s,
    lift: 23 + 10 * s,
    skew: 0.62,
    land: 0.4,
  };
};

/** Ground a run cycle covers at a stride scale; see `cycleDistance`. */
export const runCycleDistance = (stride: number) => {
  const g = runGait(stride);
  return (g.front + g.back) / g.duty;
};

const RUN_TWIST = 8,
  RUN_STRIKE_LEG = 105.5,
  RUN_BOUNCE = 3,
  RUN_LOW = 0.4;

const HIP_DEPTH = 2,
  SHOULDER_DEPTH = 5,
  HIP_COUNTER = 0.3,
  SHOULDER_TWIST = 0.5;

export const hipOffset = (twist: number, near: boolean) =>
  near ? HIP_DEPTH - twist * HIP_COUNTER : -HIP_DEPTH + twist * HIP_COUNTER;
export const shoulderOffset = (twist: number, near: boolean) =>
  near
    ? SHOULDER_DEPTH + twist * SHOULDER_TWIST
    : -SHOULDER_DEPTH - twist * SHOULDER_TWIST;

/** Ankle rise that keeps the toe tip on the ground once the heel comes up. */
export const heelLift = (toe: number) =>
  toe > 0 ? Math.sin((toe * Math.PI) / 180) * FOOT : 0;

function walkToe(swing: boolean, u: number) {
  return swing
    ? 38 * (1 - smooth(u / 0.35)) - 20 * smooth((u - 0.4) / 0.6)
    : u < 0.25
      ? -20 * (1 - u / 0.25)
      : 38 * smooth((u - 0.72) / 0.28);
}

function runToe(swing: boolean, u: number) {
  return swing
    ? 50 - 30 * smooth(u / 0.35) - 28 * smooth((u - 0.5) / 0.5)
    : u < 0.2
      ? -8 * (1 - u / 0.2)
      : 50 * smooth((u - 0.45) / 0.55);
}

function gaitFoot(
  t: number,
  g: Gait,
  toeOf: (swing: boolean, u: number) => number,
  near: boolean,
): Foot {
  const span = g.front + g.back,
    swing = t >= g.duty,
    u = swing ? (t - g.duty) / (1 - g.duty) : t / g.duty;
  const tangent = (-span * (1 - g.duty)) / g.duty;
  const toe = toeOf(swing, u);
  const lift = swing ? g.lift * Math.sin(Math.PI * u ** g.skew) ** 2 : 0;
  return {
    x:
      hipOffset(0, near) +
      (swing
        ? -g.back +
          span * smooth(u) +
          tangent * (u ** 3 - 2 * u ** 2 + u + g.land * (u ** 3 - u ** 2))
        : g.front - span * u),
    y: GROUND - lift - heelLift(toe),
    toe,
  };
}

export interface GaitTarget {
  y: number;
  lean: number;
  spine: number;
  head: number;
  twist: number;
  wrist: number;
  cloth: number;
  arms: {
    near: { upper: number; lower: number };
    far: { upper: number; lower: number };
  };
  feet: { near: Foot; far: Foot };
}

export function applyWalk(p: GaitTarget, time: number, stride?: number) {
  const cycle = time % 1,
    s = clamp01(stride ?? 0.85),
    range = footRange(s),
    front = range / (2 * STANCE);
  const gait: Gait = {
    front,
    back: range * 2 - front,
    duty: STANCE,
    lift: 11 + 8 * s,
    skew: 0.7,
    land: 0.6,
  };
  p.feet.near = gaitFoot(cycle, gait, walkToe, true);
  p.feet.far = gaitFoot((cycle + 0.5) % 1, gait, walkToe, false);
  p.lean = 2 + 2 * s;
  p.spine = 1;
  p.head = -(p.lean + p.spine) * 0.8;
  const swing = Math.cos(cycle * Math.PI * 2);
  p.twist = -swing * WALK_TWIST;
  const strikeReach = front - HIP_COUNTER * WALK_TWIST;
  const strikeY =
      GROUND - HIP_HEIGHT - Math.sqrt(STRIKE_LEG ** 2 - strikeReach ** 2),
    topY = GROUND - HIP_HEIGHT - STANCE_LEG;
  p.y = topY + ((strikeY - topY) / 2) * (1 + Math.cos(Math.PI * 4 * cycle));
  const sweep = 11 + 13 * s;
  p.arms.near.upper = 2 + swing * sweep;
  p.arms.near.lower = -13 - (1 - swing) * 10;
  p.arms.far.upper = 2 - swing * sweep;
  p.arms.far.lower = -13 - (1 + swing) * 10;
  p.wrist = -30;
  p.cloth = Math.sin(cycle * Math.PI * 2 - 0.5) * 4;
}

export function applyRun(p: GaitTarget, time: number, stride?: number) {
  const cycle = time % 1,
    s = clamp01(stride ?? 0.4),
    gait = runGait(s);
  p.feet.near = gaitFoot(cycle, gait, runToe, true);
  p.feet.far = gaitFoot((cycle + 0.5) % 1, gait, runToe, false);
  const swing = Math.cos(cycle * Math.PI * 2);
  p.twist = -swing * RUN_TWIST;
  const strikeReach = gait.front - HIP_COUNTER * RUN_TWIST;
  const strikeY =
    GROUND - HIP_HEIGHT - Math.sqrt(RUN_STRIKE_LEG ** 2 - strikeReach ** 2);
  const low = gait.duty * RUN_LOW;
  p.y =
    strikeY +
    RUN_BOUNCE *
      (Math.cos(Math.PI * 4 * (cycle - low)) - Math.cos(Math.PI * 4 * low));
  p.lean = 6 + 4 * s;
  p.spine = 2;
  p.head = -(p.lean + p.spine) * 0.7;
  const pump = 13 + 5 * s;
  p.arms.near.upper = -6 + swing * pump;
  p.arms.near.lower = -72 + swing * 6;
  p.arms.far.upper = -6 - swing * pump;
  p.arms.far.lower = -72 - swing * 6;
  p.wrist = -30;
  p.cloth = Math.sin(cycle * Math.PI * 4 - 0.5) * 5 - 5;
}
