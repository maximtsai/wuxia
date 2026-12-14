import { smooth, solveLeg, type Point } from '../kinematics';
import { FOOT, HIP_HEIGHT, shoulderOffset, type Foot } from '../poses/gaits';
import {
  type LegAngles,
  type Limb,
  type Motion,
  type RigPose,
} from '../poses/stances';
import { end, FOREARM, UPPER_ARM, type InkPen } from './pen';

/** Arms for poses held facing the viewer, where side-on poses would not read. */
const FRONT_ARMS: Partial<Record<Motion, { near: Limb; far: Limb }>> = {
  pivot: { near: { upper: -75, lower: 22 }, far: { upper: 68, lower: -16 } },
  sentry: { near: { upper: -20, lower: -100 }, far: { upper: 9, lower: -6 } },
  serve: { near: { upper: -10, lower: 140 }, far: { upper: 9, lower: -6 } },
};

/** Half-widths of the hips, shoulders and feet when facing the viewer. */
export const FRONT_HIPS = 8;
export const FRONT_SHOULDERS = 17;
const FRONT_FEET = 9;

export type ReachSnapshot = {
  hips: Point;
  chest: Point;
  shoulder: Point;
  head: Point;
  origin: Point;
  elbow: Point;
  hand: Point;
  dir: number;
};

/** Keep the horizontal reach, blending the height of the flatter sweep
 * with the circular path of a vertical arm swing, joint by joint. */
function turnArm(origin: Point, elbow: Point, hand: Point, angle: number) {
  const side = Math.cos(angle);
  const depth = Math.sin(angle);
  // At full extension, keep the authored pitch of the straight arm.
  const extended = smooth(-side);
  const arcHeight = (joint: Point, lift: number) => {
    const horizontal = joint.y + lift;
    const vertical =
      origin.y + (joint.x - origin.x) * depth + (joint.y - origin.y) * side;
    const sweep = 0.7 * horizontal + 0.3 * vertical;
    return sweep + Math.min(0, joint.y - sweep) * extended;
  };
  elbow.y = arcHeight(elbow, 0);
  hand.y = arcHeight(hand, 13 * depth * depth + 5 * depth);
  elbow.x = origin.x + (elbow.x - origin.x) * side - 6 * depth;
  hand.x = origin.x + (hand.x - origin.x) * side + 9 * depth;
}

/** Torso and near-arm joints of a pose, for drawing its earlier positions. */
export function reachOf(p: RigPose, angle = 0): ReachSnapshot {
  const hips = { x: p.x, y: HIP_HEIGHT + p.y };
  const chest = end(hips, 180 + p.lean, 26 * (1 + p.squash));
  const shoulder = end(
    chest,
    180 + p.lean + p.spine,
    (28 + p.breath) * (1 + p.squash),
  );
  const head = end(shoulder, 180 + p.lean + p.spine + p.head, 34);
  const origin = {
    x: shoulder.x + shoulderOffset(p.twist, true),
    y: shoulder.y,
  };
  const elbow = end(
    origin,
    p.arms.near.upper + p.lean,
    UPPER_ARM * (1 + p.stretch),
  );
  const fore = p.arms.near.upper + p.arms.near.lower;
  const hand = end(elbow, fore + p.lean, FOREARM * (1 + p.stretch));
  if (angle) turnArm(origin, elbow, hand, angle);
  return {
    hips,
    chest,
    shoulder,
    head,
    origin,
    elbow,
    hand,
    dir: p.wrist + fore,
  };
}

/**
 * The pose turned toward the viewer by `f`: no lean or twist, arms hanging
 * at the sides, feet planted under the hips.
 */
export function faceViewer(
  p: RigPose,
  f: number,
  motion: Motion,
  spearRaise: number,
): RigPose {
  const keep = 1 - f,
    level = Math.max(p.feet.near.y, p.feet.far.y);
  const foot = (q: Foot, side: number): Foot => ({
    x: q.x * keep + side * FRONT_FEET * f,
    y: q.y * keep + level * f,
    toe: q.toe * keep,
  });
  const held = FRONT_ARMS[motion],
    raise = motion === 'sentry' ? spearRaise : 0;
  return {
    ...p,
    x: p.x * keep,
    y: motion === 'pivot' ? p.y : p.y * keep,
    lean: p.lean * keep,
    spine: p.spine * keep,
    head: p.head * keep,
    twist: p.twist * keep,
    cloth: p.cloth * keep,
    arms: {
      near: {
        upper:
          p.arms.near.upper * keep + ((held?.near.upper ?? -9) - 6 * raise) * f,
        lower:
          p.arms.near.lower * keep +
          ((held?.near.lower ?? 6) - 4.2 * raise) * f,
      },
      far: {
        upper: p.arms.far.upper * keep + (held?.far.upper ?? 9) * f,
        lower: p.arms.far.lower * keep + (held?.far.lower ?? -6) * f,
      },
    },
    feet: { near: foot(p.feet.near, 1), far: foot(p.feet.far, -1) },
  };
}

export function drawLeg(
  legs: InkPen,
  hip: Point,
  foot: Foot,
  width: number,
  color: number,
  front: number,
  fixed?: LegAngles,
  profile = 1,
) {
  const angles = fixed ?? solveLeg(foot.x - hip.x, foot.y - hip.y, 54, 54);
  const bent = end(hip, angles.thigh, 54);
  const ankle = end(bent, angles.thigh + angles.shin, 54);
  // Project the knee and toe through both profiles during a full turn.
  const straight = fixed ? 0 : 1 - (1 - front) * profile;
  const knee = {
    x: bent.x + ((hip.x + ankle.x) / 2 - bent.x) * straight,
    y: bent.y + ((hip.y + ankle.y) / 2 - bent.y) * straight,
  };
  legs.capsule(hip.x, hip.y, knee.x, knee.y, width, color);
  legs.capsule(knee.x, knee.y, ankle.x, ankle.y, width, color);
  const toe = (foot.toe * Math.PI) / 180;
  legs.capsule(
    ankle.x,
    ankle.y,
    ankle.x + Math.cos(toe) * FOOT * (1 - front) * profile,
    ankle.y + Math.sin(toe) * FOOT * (1 - front),
    width - 1,
    color,
  );
}

export function drawArm(
  g: InkPen,
  origin: Point,
  limb: Limb,
  lean: number,
  stretch: number,
  width: number,
  color: number,
  angle = 0,
): Point {
  const elbow = end(origin, limb.upper + lean, UPPER_ARM * (1 + stretch));
  const hand = end(
    elbow,
    limb.upper + limb.lower + lean,
    FOREARM * (1 + stretch),
  );
  if (angle) turnArm(origin, elbow, hand, angle);
  g.capsule(origin.x, origin.y, elbow.x, elbow.y, width, color);
  g.capsule(elbow.x, elbow.y, hand.x, hand.y, width, color);
  g.fillStyle(color, 1).fillCircle(hand.x, hand.y, width * 0.6);
  return hand;
}
