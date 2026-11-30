import type { LegAngles, RigPose } from './stances';

const lerp = (a: number, b: number, w: number) => a + (b - a) * w;

function blendLegs(
  from: { near: LegAngles; far: LegAngles } | null,
  to: { near: LegAngles; far: LegAngles } | null,
  w: number,
) {
  if (!to) return null;
  if (!from) return to;
  return {
    near: {
      thigh: lerp(from.near.thigh, to.near.thigh, w),
      shin: lerp(from.near.shin, to.near.shin, w),
    },
    far: {
      thigh: lerp(from.far.thigh, to.far.thigh, w),
      shin: lerp(from.far.shin, to.far.shin, w),
    },
  };
}

/** Blends two poses without recursive Object.entries traversal; fast-paths w >= 1. */
export function blendPose(from: RigPose, to: RigPose, weight: number): RigPose {
  if (weight >= 1) return to;
  if (weight <= 0) return from;
  return {
    x: lerp(from.x, to.x, weight),
    y: lerp(from.y, to.y, weight),
    lean: lerp(from.lean, to.lean, weight),
    spine: lerp(from.spine, to.spine, weight),
    breath: lerp(from.breath, to.breath, weight),
    head: lerp(from.head, to.head, weight),
    twist: lerp(from.twist, to.twist, weight),
    arms: {
      near: {
        upper: lerp(from.arms.near.upper, to.arms.near.upper, weight),
        lower: lerp(from.arms.near.lower, to.arms.near.lower, weight),
      },
      far: {
        upper: lerp(from.arms.far.upper, to.arms.far.upper, weight),
        lower: lerp(from.arms.far.lower, to.arms.far.lower, weight),
      },
    },
    feet: {
      near: {
        x: lerp(from.feet.near.x, to.feet.near.x, weight),
        y: lerp(from.feet.near.y, to.feet.near.y, weight),
        toe: lerp(from.feet.near.toe, to.feet.near.toe, weight),
      },
      far: {
        x: lerp(from.feet.far.x, to.feet.far.x, weight),
        y: lerp(from.feet.far.y, to.feet.far.y, weight),
        toe: lerp(from.feet.far.toe, to.feet.far.toe, weight),
      },
    },
    cloth: lerp(from.cloth, to.cloth, weight),
    wrist: lerp(from.wrist, to.wrist, weight),
    slash: lerp(from.slash, to.slash, weight),
    glow: lerp(from.glow, to.glow, weight),
    stretch: lerp(from.stretch, to.stretch, weight),
    squash: lerp(from.squash, to.squash, weight),
    charge: lerp(from.charge, to.charge, weight),
    glint: lerp(from.glint, to.glint, weight),
    bottle: to.bottle,
    palm: to.palm,
    alpha: lerp(from.alpha, to.alpha, weight),
    legs: blendLegs(from.legs, to.legs, weight),
  };
}
