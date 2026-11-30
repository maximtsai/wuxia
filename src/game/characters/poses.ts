import type { ClassId } from '../../content/phase2';
import { smooth } from './kinematics';
import {
  applyKeys,
  contactTimes,
  fixedDuration,
  isKeyed,
  isStrike,
  keyedDuration,
  READY_ARMS,
  strikeTiming,
  travelWindow,
  type KeyedMotion,
} from './strikes';

type PosedMotion =
  | 'idle'
  | 'ready'
  | 'walk'
  | 'run'
  | 'hit'
  | 'guard'
  | 'drink'
  | 'qi'
  | 'defeat'
  | 'meditate'
  | 'lounge'
  | 'watch'
  | 'read'
  | 'seated-write'
  | 'work'
  | 'instruct'
  | 'serve'
  | 'sentry'
  | 'attend'
  | 'aim'
  | 'brace'
  | 'roar'
  | 'spin'
  | 'rise';
export type Motion = PosedMotion | KeyedMotion;
const motionDuration: Record<PosedMotion, number> = {
  idle: Infinity,
  ready: Infinity,
  walk: Infinity,
  run: Infinity,
  hit: 0.55,
  guard: 1.0,
  drink: 1.4,
  qi: 1.25,
  defeat: 1.1,
  meditate: Infinity,
  lounge: Infinity,
  watch: Infinity,
  read: Infinity,
  'seated-write': Infinity,
  work: Infinity,
  instruct: Infinity,
  serve: Infinity,
  sentry: Infinity,
  attend: Infinity,
  // Held until the shot: the gun stays at the shoulder.
  aim: Infinity,
  // Self-buffs: each a pose of its own, long enough to read.
  brace: 1.1,
  roar: 1.2,
  spin: 1.1,
  rise: 1.5,
};
/** How long `motion` runs; keyed strikes lengthen with each extra blow. */
export const durationOf = (motion: Motion, hits = 1) =>
  isKeyed(motion) ? keyedDuration(motion, hits) : motionDuration[motion];
export const characterSkins: Record<
  ClassId,
  { cloth: number; accent: number; stance: number }
> = {
  warrior: { cloth: 0xc96359, accent: 0xf0a390, stance: 9 },
  caster: { cloth: 0xc3dfef, accent: 0xdff8ff, stance: -5 },
  shadow: { cloth: 0xe6c35d, accent: 0xffe898, stance: 17 },
  balanced: { cloth: 0x8db7a4, accent: 0xb8e5c7, stance: 3 },
};

/** Fraction of a walk cycle a foot stays planted; the remainder is its swing. */
const STANCE = 0.6;
/** Ankle height at contact, in rig-local units above the root. */
const GROUND = -7;
/** Ankle-to-toe length. Pivoting over the toe lifts the ankle by its sine. */
export const FOOT = 11;
/** Hip height above the root in the combat stance. Leg reach is 108, so this
 * crouches the knees to ~30 degrees; relaxed standing and the gaits ride higher. */
export const HIP_HEIGHT = -109;
/** Hip-to-ankle length of a walking stance leg (~10 degrees of knee) and of the
 * leading leg at heel strike, which straightens almost fully for that instant. */
const STANCE_LEG = 107.6,
  STRIKE_LEG = 107.7;
/** Shoulder counter-rotation in a walk, in units of forward shoulder travel. */
const WALK_TWIST = 6;
const MIN_RANGE = 18,
  MAX_RANGE = 40;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
/** Half the sweep of a planted foot, for a 0..1 stride scale. */
export const footRange = (stride: number) =>
  MIN_RANGE + (MAX_RANGE - MIN_RANGE) * clamp01(stride);
/**
 * Ground a walk cycle covers. Advancing the cycle by anything else — wall time,
 * or a distance divisor that does not match the pose — makes the feet skate.
 */
export const cycleDistance = (stride: number) =>
  (footRange(stride) * 2) / STANCE;

/** Where a foot lands and leaves relative to the hips, and how it returns. */
type Gait = {
  front: number;
  back: number;
  /** Fraction of the cycle the foot is planted. */
  duty: number;
  /** Peak ankle height in the swing, and where it falls: below 1 is early. */
  lift: number;
  skew: number;
  /**
   * How much of the ground's speed the foot has matched as it lands. At 1 it
   * reaches past the landing spot and pulls back; a fast gait that did so in
   * full would have to over-stretch the leg to get there.
   */
  land: number;
};
/**
 * A run plants each foot for well under half the cycle, so both are off the
 * ground twice per cycle; that flight is what separates it from a walk. The
 * foot lands a little ahead of the hips and leaves well behind them. A 0..1
 * stride goes from an easy jog to a sprint: longer reach, shorter contact.
 */
const runGait = (stride: number): Gait => {
  const s = clamp01(stride);
  return {
    front: 24 + 8 * s,
    back: 40 + 6 * s,
    duty: 0.4 - 0.08 * s,
    // A light jog: the knees come up only a little.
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
/** Shoulder counter-rotation, hip-to-ankle length at foot strike and half the
 * rise and fall of the hips in a run. */
const RUN_TWIST = 8,
  RUN_STRIKE_LEG = 105.5,
  RUN_BOUNCE = 3;
/** How far through the stance the hips are lowest. */
const RUN_LOW = 0.4;

/** Ankle rise that keeps the toe tip on the ground once the heel comes up. */
const heelLift = (toe: number) =>
  toe > 0 ? Math.sin((toe * Math.PI) / 180) * FOOT : 0;
/**
 * One foot of a gait at cycle position `t`, as a target under its own hip
 * (`near` or far). Planted, it travels backward at constant speed. Lifted, it
 * keeps that speed for an instant (the follow-through behind), so nothing
 * snaps as it leaves the ground, and its height peaks early: the heel comes
 * up behind first, then the foot skims forward to land.
 */
function gaitFoot(
  t: number,
  g: Gait,
  toeOf: (swing: boolean, u: number) => number,
  near: boolean,
): Foot {
  const span = g.front + g.back,
    swing = t >= g.duty,
    u = swing ? (t - g.duty) / (1 - g.duty) : t / g.duty;
  // Cubic Hermite from lift-off to landing, leaving at ground speed.
  const tangent = (-span * (1 - g.duty)) / g.duty;
  const toe = toeOf(swing, u);
  // Squared sine has zero vertical speed at both contacts.
  const lift = swing ? g.lift * Math.sin(Math.PI * u ** g.skew) ** 2 : 0;
  return {
    // Each foot is planted relative to its own hip, which sits a little in
    // front of or behind the root; that keeps the two legs' motion identical.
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

/**
 * Depth offsets that keep the near and far limbs off a single pin joint, which
 * is what made the hips read as a mermaid tail and hid the near arm.
 */
// In profile the hips sit close together: half the shoulders' spacing,
// and half as much push from the twist as they once had.
const HIP_DEPTH = 2,
  SHOULDER_DEPTH = 5,
  HIP_COUNTER = 0.3,
  /**
   * How far a twist carries the shoulders from their base, per unit of twist.
   * At the full amount a lunge's twist pulled the arms visibly off the torso;
   * the body still reads as turning at this share.
   */
  SHOULDER_TWIST = 0.5;
export const hipOffset = (twist: number, near: boolean) =>
  near ? HIP_DEPTH - twist * HIP_COUNTER : -HIP_DEPTH + twist * HIP_COUNTER;
export const shoulderOffset = (twist: number, near: boolean) =>
  near
    ? SHOULDER_DEPTH + twist * SHOULDER_TWIST
    : -SHOULDER_DEPTH - twist * SHOULDER_TWIST;

export type Limb = { upper: number; lower: number };
export type Foot = { x: number; y: number; toe: number };
/** Explicit hip/knee angles, for folded poses the two-bone solver cannot reach. */
export type LegAngles = { thigh: number; shin: number };

/**
 * Fraction of the guard at which the blow it answers lands. The stage starts
 * a block this long (0.12 s of the one-second motion) before the impact.
 */
export const GUARD_LEAD = 0.12;
/** Seconds a struck fighter is frozen on the contact before the recoil. */
export const HIT_STOP = 0.045;

/**
 * Moments a motion kicks up dust, in seconds from its start: `where` is the
 * foot that drove or landed, both, the whole body, or a distance ahead of the
 * root for a blow that reaches the ground; `size` scales the puff.
 */
export type GroundCue = {
  at: number;
  where: 'near' | 'far' | 'both' | 'body' | number;
  size: number;
};
export function groundCues(motion: Motion, hits = 1): GroundCue[] {
  if (isStrike(motion)) {
    const { stop, follow } = strikeTiming[motion];
    return contactTimes(motion, hits).map((c): GroundCue => {
      // The lead foot stamps as the blow lands; the heavy cut and the ground
      // slam also throw dust up where they come down.
      if (motion === 'chop')
        return { at: c + stop + follow * 0.6, where: 105, size: 1.2 };
      if (motion === 'burst') return { at: c, where: 78, size: 1.6 };
      if (motion === 'shatter') return { at: c, where: 'near', size: 1.6 };
      return { at: c, where: 'near', size: motion === 'thrust' ? 1 : 0.7 };
    });
  }
  if (motion === 'dash' || motion === 'retreat') {
    const { start, end } = travelWindow[motion],
      length = fixedDuration[motion],
      size = motion === 'dash' ? 1 : 0.7;
    return [
      { at: start * length, where: 'both', size: size * 0.9 },
      { at: end * length, where: 'both', size: size * 1.1 },
    ];
  }
  if (motion === 'hit') return [{ at: HIT_STOP, where: 'far', size: 0.7 }];
  if (motion === 'defeat')
    return [{ at: motionDuration.defeat * 0.64, where: 'body', size: 1.5 }];
  return [];
}
/** Arms hanging at the sides, as when standing about or mid-gesture. */
const RELAXED = {
  near: { upper: 8, lower: -10 },
  far: { upper: -10, lower: -10 },
};

export function samplePose(
  motion: Motion,
  elapsed: number,
  origin: ClassId,
  { stride, hits = 1 }: { stride?: number; hits?: number } = {},
) {
  const time = Math.max(0, elapsed),
    phase = Math.min(1, time / durationOf(motion, hits));
  const stance = characterSkins[origin].stance;
  const breathe = Math.sin(time * 1.8);
  // The ready stance every combat motion starts from and returns to: feet
  // apart with the rear heel raised, knees bent, lead fist chest-high and the
  // rear fist guarding the body, a held weapon angled up along the forearm.
  const rearHeel = 12;
  const p = {
    x: 0,
    y: breathe * 0.25,
    lean: stance * 0.09,
    /** Chest-to-shoulder angle, applied on top of `lean`. */
    spine: 0,
    /** Shoulder-segment stretch, so idle breathing lifts the chest, not the hips. */
    breath: 0,
    head: -stance * 0.06,
    /** Near shoulder pushed forward by this much; the near hip counter-rotates. */
    twist: 0,
    arms: {
      near: {
        upper: READY_ARMS.near.upper - stance * 0.4,
        lower: READY_ARMS.near.lower,
      } as Limb,
      far: { ...READY_ARMS.far } as Limb,
    },
    feet: {
      near: { x: 24 + stance * 0.2, y: GROUND, toe: 0 } as Foot,
      far: {
        x: -23 - stance * 0.15,
        y: GROUND - heelLift(rearHeel),
        toe: rearHeel,
      } as Foot,
    },
    cloth: Math.sin(time * 1.8 + 0.6) * 1.2,
    wrist: READY_ARMS.wrist,
    slash: 0,
    glow: 0,
    /** Squash and stretch: extra arm and torso length, as fractions. */
    stretch: 0,
    squash: 0,
    /** Wind-up tells: qi drawn toward the hands, and a glint on the weapon. */
    charge: 0,
    glint: 0,
    bottle: false,
    palm: false,
    alpha: 1,
    /** Overrides the foot-target IK when set; `feet[].toe` still angles the foot. */
    legs: null as null | { near: LegAngles; far: LegAngles },
  };
  /** Stand at ease instead: feet close, legs nearly straight, arms hanging. */
  const relax = () => {
    p.y = -4.5 + breathe * 0.25;
    p.lean = 1 + stance * 0.05;
    p.spine = 1;
    p.head = -1.5 - stance * 0.04;
    p.feet.near = { x: 10 + stance * 0.1, y: GROUND, toe: 0 };
    p.feet.far = { x: -10 - stance * 0.1, y: GROUND, toe: 0 };
    p.arms.near = { ...RELAXED.near };
    p.arms.far = { ...RELAXED.far };
    p.wrist = -30; // a held weapon points at the ground ahead
  };
  /** Moves both arms `weight` of the way to the given angles. */
  const reach = (near: Limb, far: Limb, weight: number) => {
    for (const [limb, to] of [
      [p.arms.near, near],
      [p.arms.far, far],
    ] as const) {
      limb.upper += (to.upper - limb.upper) * weight;
      limb.lower += (to.lower - limb.lower) * weight;
    }
  };
  const hold = smooth(phase / 0.2) * (1 - smooth((phase - 0.75) / 0.25));
  /**
   * Down on one knee to shoot: the lead foot planted with its thigh level,
   * the rear knee on the floor and its shin laid back along it, the hips
   * low (56 above the floor). Leg angles are set directly, as when seated.
   */
  const kneel = () => {
    p.y = 53;
    // Shin angles are from the thigh: the lead shin hangs straight down,
    // the rear one lies back along the floor.
    p.legs = {
      near: { thigh: -88, shin: 88 },
      far: { thigh: 6, shin: 90 },
    };
    p.feet.near.toe = 0;
    p.feet.far.toe = 55;
  };
  if (motion === 'idle') {
    relax();
    p.breath = breathe * 1.3;
    p.spine += breathe * 0.8;
  } else if (
    [
      'watch',
      'read',
      'seated-write',
      'work',
      'instruct',
      'serve',
      'sentry',
      'attend',
    ].includes(motion)
  ) {
    relax();
    p.breath = breathe * 0.65;
    p.cloth *= 0.5;
    if (motion === 'watch') {
      p.arms.near = { upper: 32, lower: 30 };
      p.arms.far = { upper: 20, lower: 45 };
      p.head = 0;
    } else if (motion === 'read') {
      p.head = 13;
      p.lean = 3;
      p.arms.near = { upper: -18, lower: -100 };
      p.arms.far = { upper: -12, lower: -96 };
    } else if (motion === 'seated-write') {
      const stroke = Math.sin(time * 2.4);
      p.y = 55;
      p.lean = 8;
      p.head = 17;
      p.arms.near = { upper: -68 - 5 * stroke, lower: -35 + 8 * stroke };
      p.arms.far = { upper: -40, lower: -39 };
      p.legs = {
        near: { thigh: -88, shin: 88 },
        far: { thigh: -82, shin: 70 },
      };
    } else if (motion === 'work') {
      p.head = 7;
      p.lean = 5;
      p.arms.near = { upper: -50, lower: -45 };
      // The other hand is held low toward the work, not out behind him.
      p.arms.far = { upper: -20, lower: -30 };
    } else if (motion === 'instruct') {
      p.arms.near = { upper: -38, lower: -65 };
      p.arms.far = { upper: 9, lower: -75 };
    } else if (motion === 'serve') {
      p.arms.near = { upper: -25, lower: -70 };
      p.arms.far = { upper: 3, lower: -48 };
    } else if (motion === 'sentry') {
      p.feet.near.x = 17;
      p.feet.far.x = -17;
      p.arms.near = { upper: -15, lower: -78 };
      p.head = -3;
    } else {
      p.arms.near = { upper: -25, lower: -115 };
      p.arms.far = { upper: 30, lower: -140 };
    }
  } else if (motion === 'ready') {
    // A fighter waiting their turn keeps the guard up and stays light on
    // their feet; the second harmonic keeps the loop seamless.
    const bob = Math.sin(time * 3.6);
    p.y = 1 + bob * 0.9;
    p.breath = breathe;
    p.arms.near.upper += bob * 1.5;
    p.arms.near.lower -= bob * 2;
    p.arms.far.lower += bob * 2;
  } else if (motion === 'walk') {
    const cycle = time % 1,
      s = clamp01(stride ?? 0.85);
    const range = footRange(s);
    // The foot lands closer to the hips than it leaves, by just enough that
    // the pelvis is midway between the feet at each heel strike. Both legs
    // are then the same length at the contact pose, so the trailing one
    // stays long and pushes off instead of buckling.
    const front = range / (2 * STANCE);
    const gait: Gait = {
      front,
      back: range * 2 - front,
      duty: STANCE,
      lift: 11 + 8 * s,
      skew: 0.7,
      land: 0.6,
    };
    // Heel strike lands toe-up, the foot flattens through mid-stance, then
    // rolls over the ball late, as the other foot lands; the swing carries
    // that push-off back round to the next landing.
    const toeOf = (swing: boolean, u: number) =>
      swing
        ? 38 * (1 - smooth(u / 0.35)) - 20 * smooth((u - 0.4) / 0.6)
        : u < 0.25
          ? -20 * (1 - u / 0.25)
          : 38 * smooth((u - 0.72) / 0.28);
    p.feet.near = gaitFoot(cycle, gait, toeOf, true);
    p.feet.far = gaitFoot((cycle + 0.5) % 1, gait, toeOf, false);
    p.lean = 2 + 2 * s;
    p.spine = 1;
    p.head = -(p.lean + p.spine) * 0.8; // gaze stays level through the lean
    // Near foot leads at cycle 0, so the near arm is furthest back there.
    const swing = Math.cos(cycle * Math.PI * 2);
    p.twist = -swing * WALK_TWIST; // shoulders counter-rotate against the pelvis
    // Pelvis rides the stance legs like an inverted pendulum: highest as it
    // vaults over mid-stance, lowest at heel strike, where it has dropped
    // just far enough that the leading leg lands nearly straight. The knee
    // then gives a little as the weight comes onto it.
    const strikeReach = front - HIP_COUNTER * WALK_TWIST;
    const strikeY =
        GROUND - HIP_HEIGHT - Math.sqrt(STRIKE_LEG ** 2 - strikeReach ** 2),
      topY = GROUND - HIP_HEIGHT - STANCE_LEG;
    p.y = topY + ((strikeY - topY) / 2) * (1 + Math.cos(Math.PI * 4 * cycle));
    // The arm swings from the shoulder; the elbow only folds a little on the
    // way forward and opens again behind the body.
    const sweep = 11 + 13 * s;
    p.arms.near = {
      upper: 2 + swing * sweep,
      lower: -13 - (1 - swing) * 10,
    };
    p.arms.far = {
      upper: 2 - swing * sweep,
      lower: -13 - (1 + swing) * 10,
    };
    p.wrist = -30;
    p.cloth = Math.sin(cycle * Math.PI * 2 - 0.5) * 4;
  } else if (motion === 'run') {
    const cycle = time % 1,
      s = clamp01(stride ?? 0.4),
      gait = runGait(s);
    // Lands on the midfoot, drives off the ball, and the toe stays pointed
    // through the heel kick before levelling out for the next landing.
    const toeOf = (swing: boolean, u: number) =>
      swing
        ? 50 - 30 * smooth(u / 0.35) - 28 * smooth((u - 0.5) / 0.5)
        : u < 0.2
          ? -8 * (1 - u / 0.2)
          : 50 * smooth((u - 0.45) / 0.55);
    p.feet.near = gaitFoot(cycle, gait, toeOf, true);
    p.feet.far = gaitFoot((cycle + 0.5) % 1, gait, toeOf, false);
    const swing = Math.cos(cycle * Math.PI * 2);
    p.twist = -swing * RUN_TWIST;
    // Unlike the walk, the body sinks after the foot lands, as the leg
    // compresses, and is highest in flight. The low point comes early in the
    // stance so the hips are already rising at push-off and the driving leg
    // can extend behind them. The height at foot strike is solved so the
    // leading leg lands with a soft knee instead of over-reaching.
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
    // Relaxed arms for a light jog: elbows loosely bent, a small swing from
    // the shoulder rather than a sprinter's pump.
    const pump = 13 + 5 * s;
    p.arms.near = { upper: -6 + swing * pump, lower: -72 + swing * 6 };
    p.arms.far = { upper: -6 - swing * pump, lower: -72 - swing * 6 };
    p.wrist = -30;
    p.cloth = Math.sin(cycle * Math.PI * 4 - 0.5) * 5 - 5;
  } else if (motion === 'hit') {
    // The blow freezes the fighter for `HIT_STOP`, the same few frames the
    // attacker holds its contact pose, then throws the body back within a
    // couple more: head and chest snap away, the arms fly open, the lead foot
    // comes off the floor and the rear foot catches. The recoil hangs before
    // the guard returns.
    const since = clamp01((time - HIT_STOP) / (motionDuration.hit - HIT_STOP));
    const recoil =
      (1 - (1 - clamp01(since / 0.12)) ** 3) *
      (1 - smooth((since - 0.42) / 0.58));
    p.x = -recoil * 16;
    p.y += recoil * 7;
    p.lean -= recoil * 21;
    p.spine = -recoil * 12;
    p.head -= recoil * 15;
    p.arms.near.upper -= recoil * 28;
    p.arms.near.lower += recoil * 46;
    p.arms.far.upper += recoil * 32;
    p.arms.far.lower += recoil * 52;
    p.feet.near.y -= recoil * 5;
    p.feet.near.toe = -recoil * 14;
    p.feet.far.x -= recoil * 9;
    p.cloth -= recoil * 6;
    p.squash = -recoil * 0.1;
    p.stretch = recoil * 0.08;
  } else if (motion === 'aim') {
    // Down on one knee with the matchlock at the shoulder: the trigger hand
    // at the cheek, the other far out under the barrel, head down along it.
    // The gun comes up quickly, then holds almost still with the breath.
    const up = smooth(time / 0.35);
    kneel();
    reach({ upper: -45, lower: -90 }, { upper: -78, lower: -22 }, up);
    p.wrist += (45 - p.wrist) * up;
    p.head += up * 7;
    p.lean = 4 * up;
    p.spine -= up * 2;
    p.y += breathe * 0.4;
  } else if (motion === 'brace') {
    // Iron shirt: feet set wide, fists pulled to the chest, a long breath in
    // that swells the chest, then held.
    reach({ upper: -10, lower: -150 }, { upper: 12, lower: -155 }, hold);
    p.y += hold * 9;
    p.spine -= hold * 4;
    p.head -= hold * 3;
    p.breath += hold * 4;
    p.feet.near.x += hold * 10;
    p.feet.far.x -= hold * 10;
  } else if (motion === 'roar') {
    // Enrage: head thrown back, chest out, arms flung wide behind.
    reach({ upper: 45, lower: -55 }, { upper: 65, lower: -45 }, hold);
    p.head -= hold * 16;
    p.spine -= hold * 10;
    p.lean -= hold * 7;
    p.breath += hold * 3;
    p.y += hold * 4 + Math.sin(time * 40) * 1.2 * hold;
  } else if (motion === 'spin') {
    // Quickening dance: up on the toes, arms out level, the body whirling
    // round twice.
    const whirl = Math.sin(phase * Math.PI * 4);
    reach({ upper: -95, lower: -5 }, { upper: 95, lower: 5 }, hold);
    p.twist = 26 * whirl * hold;
    p.lean += 6 * whirl * hold;
    p.x += 6 * whirl * hold;
    p.y -= hold * 4;
    p.feet.far.toe += hold * 25;
  } else if (motion === 'rise') {
    // Second wind: he sags low with the head down, then rises with both arms
    // raised and the chest open.
    const sag = smooth(phase / 0.22) * (1 - smooth((phase - 0.42) / 0.2)),
      lift =
        smooth((phase - 0.45) / 0.25) * (1 - smooth((phase - 0.85) / 0.15));
    p.y += sag * 38 - lift * 5;
    p.head += sag * 14 - lift * 12;
    p.lean += sag * 14 - lift * 4;
    p.spine += sag * 6 - lift * 8;
    reach({ upper: -40, lower: -20 }, { upper: -20, lower: -30 }, sag);
    reach({ upper: -165, lower: -15 }, { upper: -155, lower: -20 }, lift);
    p.breath += lift * 4;
  } else if (motion === 'guard') {
    // Snap up into a high block: lead forearm upright before the face, rear
    // forearm across the chest, chin tucked. The blow arrives `GUARD_LEAD`
    // in and jolts the whole stance back before it settles.
    const up =
      (1 - (1 - clamp01(phase / GUARD_LEAD)) ** 3) *
      (1 - smooth((phase - 0.75) / 0.25));
    const since = (phase - GUARD_LEAD) / 0.3,
      jolt = since >= 0 && since < 1 ? (1 - since) ** 2 : 0;
    reach({ upper: -72, lower: -98 }, { upper: -38, lower: -104 }, up);
    p.x = -jolt * 9;
    p.y += up * 6 + jolt * 4;
    p.lean -= up * 6 + jolt * 7;
    p.spine -= up * 2 + jolt * 3;
    p.head += up * 5 + jolt * 4;
    p.feet.far.x -= jolt * 5;
    p.squash = -jolt * 0.08;
    p.wrist += up * 18;
  } else if (motion === 'drink') {
    // Bottle to the lips, head tipped back.
    p.arms.near.upper += (-67 - p.arms.near.upper) * hold;
    p.arms.near.lower += (-138 - p.arms.near.lower) * hold;
    p.head -= hold * 9;
    p.spine -= hold * 3;
    p.bottle = true;
  } else if (motion === 'qi') {
    // Gathers qi between the hands at the belly, sinking and looking down,
    // then rises and lifts it: lead palm raised ahead, rear hand beneath it.
    const lift =
        smooth((phase - 0.3) / 0.22) * (1 - smooth((phase - 0.75) / 0.25)),
      gather = hold - lift;
    reach({ upper: -15, lower: -110 }, { upper: 5, lower: -95 }, hold);
    reach({ upper: -115, lower: -35 }, { upper: -60, lower: -60 }, lift);
    p.y += gather * 7 - lift * 2;
    p.lean += gather * 2 - lift * 3;
    p.spine += gather * 4 - lift * 4;
    p.head += gather * 7 - lift * 8;
    p.palm = hold > 0.5;
    p.glow = hold * (0.45 + 0.4 * lift);
    p.charge = Math.max(0, gather);
    p.cloth -= lift * 5;
  } else if (motion === 'meditate') {
    // Seated cross-legged: hips on the floor, thighs forward along it and
    // shins folded back under them. A foot beside the hip would make IK point
    // the knee straight up, so this pose sets the leg angles directly.
    p.y = 88; // hips 21 above the root, knees and ankles just off the floor
    p.lean = 0;
    p.spine = -2;
    p.head = 5 + breathe * 0.6; // eyes lowered
    p.breath = breathe * 1.6;
    p.legs = {
      near: { thigh: -78, shin: 163 },
      far: { thigh: -86, shin: 170 },
    };
    p.feet.near.toe = p.feet.far.toe = 20;
    // Hands rest on the thighs, just short of the knees.
    p.arms.near = { upper: -13, lower: -38 };
    p.arms.far = { upper: -2, lower: -56 };
    p.cloth = breathe * 0.8;
  } else if (motion === 'lounge') {
    // Sitting at ease: one leg folded under as in the seated pose, the other
    // stretched out along the floor in front, the body leaning back on one
    // arm. Leg angles are set directly, as for the seated pose.
    p.y = 88;
    p.lean = -11; // back, onto the arm behind
    p.spine = 3;
    p.head = 8 + breathe * 0.5; // level again, looking ahead
    p.breath = breathe * 1.6;
    p.legs = {
      near: { thigh: -84, shin: 4 },
      far: { thigh: -86, shin: 170 },
    };
    p.feet.near.toe = -70; // toes up
    p.feet.far.toe = 20;
    // One hand on the outstretched thigh; the other props him up behind.
    p.arms.near = { upper: -22, lower: -34 };
    p.arms.far = { upper: 34, lower: 6 };
    p.cloth = breathe * 0.8;
  } else if (motion === 'defeat') {
    // Staggers back off the blow, the knees give, and the body drops onto its
    // back: one knee up, one leg out, arms thrown wide, weapon on the ground.
    const stagger = smooth(phase / 0.22),
      f = clamp01((phase - 0.16) / 0.5),
      fall = f * f * (3 - 2 * f) * (0.4 + 0.6 * f); // gathers speed, lands hard
    const settle = Math.sin(clamp01((phase - 0.66) / 0.34) * Math.PI);
    const via = (from: number, mid: number, to: number) => {
      const a = from + (mid - from) * stagger;
      return a + (to - a) * fall;
    };
    p.x = via(0, -9, -44);
    p.y = via(p.y, 12, 96);
    p.lean = via(p.lean, -17, -84) + settle * 3;
    p.spine = via(0, -9, -2);
    p.head = via(p.head, -12, 8) - settle * 5;
    p.arms.near = {
      upper: via(p.arms.near.upper, -50, 3),
      lower: via(p.arms.near.lower, -40, 1),
    };
    p.arms.far = {
      upper: via(p.arms.far.upper, 40, 166),
      lower: via(p.arms.far.lower, -50, -1),
    };
    p.feet.near = {
      x: via(p.feet.near.x, p.feet.near.x, 42),
      y: GROUND,
      toe: via(0, 0, -60),
    };
    p.feet.far = {
      x: via(p.feet.far.x, p.feet.far.x - 8, 60),
      y: GROUND - heelLift(rearHeel) * (1 - fall),
      toe: via(rearHeel, rearHeel, -70),
    };
    // The blade direction ignores the lean, so lay it flat by hand.
    p.wrist = via(
      p.wrist,
      p.wrist,
      -90 - p.arms.near.upper - p.arms.near.lower,
    );
    p.cloth = via(p.cloth, -6, 0);
    p.alpha = 1 - fall * 0.2;
  } else if (isKeyed(motion)) {
    // Gestures happen out of combat, so they start from standing at ease
    // rather than the guard every strike begins from.
    if (motion === 'salute' || motion === 'purchase') relax();
    applyKeys(p, motion, time, hits);
    // The shot is fired from the knee he took to aim.
    if (motion === 'fire') {
      const { x, y } = p;
      kneel();
      p.x = x;
      p.y += y;
    }
  }
  return p;
}
export type RigPose = ReturnType<typeof samplePose>;

/** Blends every number in the pose tree; non-numbers snap to the target. */
function mix(from: unknown, to: unknown, weight: number): unknown {
  if (typeof to === 'number')
    return typeof from === 'number' ? from + (to - from) * weight : to;
  if (to && typeof to === 'object') {
    const source = (from ?? {}) as Record<string, unknown>;
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(to as Record<string, unknown>))
      result[key] = mix(source[key], value, weight);
    return result;
  }
  return to;
}
export function blendPose(from: RigPose, to: RigPose, weight: number): RigPose {
  return mix(from, to, weight) as RigPose;
}
