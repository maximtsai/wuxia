import type { ClassId } from '../../../content/phase2';
import { clamp01, rise, smooth } from '../kinematics';
import { applyKeys, applyPoseKeys } from '../strikes/evaluator';
import {
  BRUSH,
  CATCH,
  PUSH,
  SHOT_REACH,
  SHOT_TURN,
  TURN,
  forcePoses,
  isForceMotion,
  shotTurn,
  turnWithShot,
  type ForceMotion,
} from './borrowedForce';
import {
  contactTimes,
  fixedDuration,
  isKeyed,
  isStrike,
  keyedDuration,
  strikeTiming,
  travelWindow,
  type KeyedMotion,
} from '../strikes/timing';
import { READY_ARMS } from '../strikes/keyData';
import { applyRun, applyWalk, GROUND, heelLift, type Foot } from './gaits';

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
  | 'parry'
  | 'brace'
  | 'roar'
  | 'spin'
  | 'rise';
export type Motion = PosedMotion | KeyedMotion | ForceMotion;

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
  // Held on guard until the parry is spent or its next turn comes.
  parry: Infinity,
  // Self-buffs: each a pose of its own, long enough to read.
  brace: 1.1,
  roar: 1.2,
  spin: 1.1,
  rise: 1.5,
};

/** How long `motion` runs; keyed strikes lengthen with each extra blow. */
export const durationOf = (motion: Motion, hits = 1) => {
  if (isForceMotion(motion))
    return motion === 'receive' ? Infinity : forcePoses[motion].at(-1)![0];
  return isKeyed(motion) ? keyedDuration(motion, hits) : motionDuration[motion];
};

export const characterSkins: Record<
  ClassId,
  { cloth: number; accent: number; stance: number }
> = {
  warrior: { cloth: 0xc96359, accent: 0xf0a390, stance: 9 },
  caster: { cloth: 0xc3dfef, accent: 0xdff8ff, stance: -5 },
  shadow: { cloth: 0xe6c35d, accent: 0xffe898, stance: 17 },
  balanced: { cloth: 0x8db7a4, accent: 0xb8e5c7, stance: 3 },
};

export type Limb = { upper: number; lower: number };
/** Explicit hip/knee angles, for folded poses the two-bone solver cannot reach. */
export type LegAngles = { thigh: number; shin: number };

/** Fraction of the guard at which the blow it answers lands. */
export const GUARD_LEAD = 0.12;
/** Seconds a struck fighter is frozen on the contact before the recoil. */
export const HIT_STOP = 0.045;

export type GroundCue = {
  at: number;
  where: 'near' | 'far' | 'both' | 'body' | number;
  size: number;
};

const EMPTY_CUES: readonly GroundCue[] = [];
const groundCueCache = new Map<string, readonly GroundCue[]>();

export function groundCues(motion: Motion, hits = 1): readonly GroundCue[] {
  const key = isStrike(motion) ? `${motion}:${Math.max(1, hits)}` : motion;
  const cached = groundCueCache.get(key);
  if (cached) return cached;

  let cues: readonly GroundCue[] = EMPTY_CUES;
  if (isStrike(motion)) {
    const { stop, follow } = strikeTiming[motion];
    cues = contactTimes(motion, hits).map((c): GroundCue => {
      if (motion === 'chop')
        return { at: c + stop + follow * 0.6, where: 105, size: 1.2 };
      if (motion === 'burst') return { at: c, where: 78, size: 1.6 };
      if (motion === 'shatter') return { at: c, where: 'near', size: 1.6 };
      // The front foot driven down as he rises into the cut.
      if (motion === 'uppercut') return { at: c, where: 'near', size: 1.3 };
      return { at: c, where: 'near', size: motion === 'thrust' ? 1 : 0.7 };
    });
  } else if (motion === 'dash' || motion === 'retreat') {
    const { start, end } = travelWindow[motion],
      length = fixedDuration[motion],
      size = motion === 'dash' ? 1 : 0.7;
    cues = [
      { at: start * length, where: 'both', size: size * 0.9 },
      { at: end * length, where: 'both', size: size * 1.1 },
    ];
  } else if (motion === 'approach' || motion === 'withdraw') {
    // A little dust under the pattering feet, at a few of the steps.
    const length = fixedDuration[motion];
    cues = [0.28, 0.5, 0.72, 0.94].map((at, i): GroundCue => ({
      at: at * length,
      where: i % 2 ? 'far' : 'near',
      size: 0.4,
    }));
  } else if (
    motion === 'guide' ||
    motion === 'returnPalm' ||
    motion === 'returnShot'
  ) {
    cues = [
      {
        at: motion === 'guide' ? CATCH + TURN : BRUSH + PUSH,
        where: 'near',
        size: 0.9,
      },
    ];
  } else if (motion === 'sweepHigh' || motion === 'sweepLow') {
    cues = [{ at: SHOT_REACH + SHOT_TURN, where: 'near', size: 0.9 }];
  } else if (motion === 'hit') {
    cues = [{ at: HIT_STOP, where: 'far', size: 0.7 }];
  } else if (motion === 'defeat') {
    cues = [{ at: motionDuration.defeat * 0.64, where: 'body', size: 1.5 }];
  }
  groundCueCache.set(key, cues);
  return cues;
}

const RELAXED = {
  near: { upper: 8, lower: -10 },
  far: { upper: -10, lower: -10 },
};

const NPC_STANCES = new Set<Motion>([
  'watch',
  'read',
  'seated-write',
  'work',
  'instruct',
  'serve',
  'sentry',
  'attend',
]);

function reachLimbs(
  arms: { near: Limb; far: Limb },
  near: Limb,
  far: Limb,
  weight: number,
) {
  arms.near.upper += (near.upper - arms.near.upper) * weight;
  arms.near.lower += (near.lower - arms.near.lower) * weight;
  arms.far.upper += (far.upper - arms.far.upper) * weight;
  arms.far.lower += (far.lower - arms.far.lower) * weight;
}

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
    stretch: 0,
    squash: 0,
    charge: 0,
    glint: 0,
    bottle: false,
    palm: false,
    alpha: 1,
    /** Overrides the foot-target IK when set; `feet[].toe` still angles the foot. */
    legs: null as null | { near: LegAngles; far: LegAngles },
  };
  const relax = () => {
    p.y = -4.5 + breathe * 0.25;
    p.lean = 1 + stance * 0.05;
    p.spine = 1;
    p.head = -1.5 - stance * 0.04;
    p.feet.near.x = 10 + stance * 0.1;
    p.feet.near.y = GROUND;
    p.feet.near.toe = 0;
    p.feet.far.x = -10 - stance * 0.1;
    p.feet.far.y = GROUND;
    p.feet.far.toe = 0;
    p.arms.near.upper = RELAXED.near.upper;
    p.arms.near.lower = RELAXED.near.lower;
    p.arms.far.upper = RELAXED.far.upper;
    p.arms.far.lower = RELAXED.far.lower;
    p.wrist = -30;
  };
  const kneel = () => {
    p.y = 53;
    p.legs = {
      near: { thigh: -88, shin: 88 },
      far: { thigh: 6, shin: 90 },
    };
    p.feet.near.toe = 0;
    p.feet.far.toe = 55;
  };
  const hold = smooth(phase / 0.2) * (1 - smooth((phase - 0.75) / 0.25));

  if (motion === 'idle') {
    relax();
    p.breath = breathe * 1.3;
    p.spine += breathe * 0.8;
  } else if (NPC_STANCES.has(motion)) {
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
    const bob = Math.sin(time * 3.6);
    p.y = 1 + bob * 0.9;
    p.breath = breathe;
    p.arms.near.upper += bob * 1.5;
    p.arms.near.lower -= bob * 2;
    p.arms.far.lower += bob * 2;
  } else if (motion === 'walk') {
    applyWalk(p, time, stride);
  } else if (motion === 'run') {
    applyRun(p, time, stride);
  } else if (motion === 'hit') {
    const since = clamp01((time - HIT_STOP) / (motionDuration.hit - HIT_STOP));
    const recoil = rise(since / 0.12) * (1 - smooth((since - 0.42) / 0.58));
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
    const up = smooth(time / 0.35);
    kneel();
    reachLimbs(
      p.arms,
      { upper: -45, lower: -90 },
      { upper: -78, lower: -22 },
      up,
    );
    p.wrist += (45 - p.wrist) * up;
    p.head += up * 7;
    p.lean = 4 * up;
    p.spine -= up * 2;
    p.y += breathe * 0.4;
  } else if (isForceMotion(motion)) {
    applyPoseKeys(p, forcePoses[motion], time);
    if (motion === 'sweepHigh' || motion === 'sweepLow')
      turnWithShot(p, time, shotTurn(motion, time));
    p.palm = motion !== 'pivot';
    if (motion === 'receive') p.breath += breathe * 1.5;
  } else if (motion === 'parry') {
    // En garde: side-on and low, the blade held out level and the free arm
    // curled up behind, weight sitting back ready to answer.
    const up = smooth(time / 0.3),
      sway = Math.sin(time * 2.2);
    reachLimbs(
      p.arms,
      { upper: -62 + sway * 2, lower: -30 },
      { upper: 105, lower: -95 },
      up,
    );
    p.wrist += (-20 - p.wrist) * up;
    p.y += up * (11 + breathe * 0.4);
    p.lean -= up * 5;
    p.spine -= up * 3;
    p.head -= up * 2;
    p.feet.near.x += up * 16;
    p.feet.far.x -= up * 15;
    p.feet.far.toe += up * 12;
  } else if (motion === 'brace') {
    reachLimbs(
      p.arms,
      { upper: -10, lower: -150 },
      { upper: 12, lower: -155 },
      hold,
    );
    p.y += hold * 9;
    p.spine -= hold * 4;
    p.head -= hold * 3;
    p.breath += hold * 4;
    p.feet.near.x += hold * 10;
    p.feet.far.x -= hold * 10;
  } else if (motion === 'roar') {
    reachLimbs(
      p.arms,
      { upper: 45, lower: -55 },
      { upper: 65, lower: -45 },
      hold,
    );
    p.head -= hold * 16;
    p.spine -= hold * 10;
    p.lean -= hold * 7;
    p.breath += hold * 3;
    p.y += hold * 4 + Math.sin(time * 40) * 1.2 * hold;
  } else if (motion === 'spin') {
    const whirl = Math.sin(phase * Math.PI * 4);
    reachLimbs(
      p.arms,
      { upper: -95, lower: -5 },
      { upper: 95, lower: 5 },
      hold,
    );
    p.twist = 26 * whirl * hold;
    p.lean += 6 * whirl * hold;
    p.x += 6 * whirl * hold;
    p.y -= hold * 4;
    p.feet.far.toe += hold * 25;
  } else if (motion === 'rise') {
    const sag = smooth(phase / 0.22) * (1 - smooth((phase - 0.42) / 0.2)),
      lift =
        smooth((phase - 0.45) / 0.25) * (1 - smooth((phase - 0.85) / 0.15));
    p.y += sag * 38 - lift * 5;
    p.head += sag * 14 - lift * 12;
    p.lean += sag * 14 - lift * 4;
    p.spine += sag * 6 - lift * 8;
    reachLimbs(
      p.arms,
      { upper: -40, lower: -20 },
      { upper: -20, lower: -30 },
      sag,
    );
    reachLimbs(
      p.arms,
      { upper: -165, lower: -15 },
      { upper: -155, lower: -20 },
      lift,
    );
    p.breath += lift * 4;
  } else if (motion === 'guard') {
    const up = rise(phase / GUARD_LEAD) * (1 - smooth((phase - 0.75) / 0.25));
    const since = (phase - GUARD_LEAD) / 0.3,
      jolt = since >= 0 && since < 1 ? (1 - since) ** 2 : 0;
    reachLimbs(
      p.arms,
      { upper: -72, lower: -98 },
      { upper: -38, lower: -104 },
      up,
    );
    p.x = -jolt * 9;
    p.y += up * 6 + jolt * 4;
    p.lean -= up * 6 + jolt * 7;
    p.spine -= up * 2 + jolt * 3;
    p.head += up * 5 + jolt * 4;
    p.feet.far.x -= jolt * 5;
    p.squash = -jolt * 0.08;
    p.wrist += up * 18;
  } else if (motion === 'drink') {
    p.arms.near.upper += (-67 - p.arms.near.upper) * hold;
    p.arms.near.lower += (-138 - p.arms.near.lower) * hold;
    p.head -= hold * 9;
    p.spine -= hold * 3;
    p.bottle = true;
  } else if (motion === 'qi') {
    const lift =
        smooth((phase - 0.3) / 0.22) * (1 - smooth((phase - 0.75) / 0.25)),
      gather = hold - lift;
    reachLimbs(
      p.arms,
      { upper: -15, lower: -110 },
      { upper: 5, lower: -95 },
      hold,
    );
    reachLimbs(
      p.arms,
      { upper: -115, lower: -35 },
      { upper: -60, lower: -60 },
      lift,
    );
    p.y += gather * 7 - lift * 2;
    p.lean += gather * 2 - lift * 3;
    p.spine += gather * 4 - lift * 4;
    p.head += gather * 7 - lift * 8;
    p.palm = hold > 0.5;
    p.glow = hold * (0.45 + 0.4 * lift);
    p.charge = Math.max(0, gather);
    p.cloth -= lift * 5;
  } else if (motion === 'meditate') {
    p.y = 88;
    p.lean = 0;
    p.spine = -2;
    p.head = 5 + breathe * 0.6;
    p.breath = breathe * 1.6;
    p.legs = {
      near: { thigh: -78, shin: 163 },
      far: { thigh: -86, shin: 170 },
    };
    p.feet.near.toe = p.feet.far.toe = 20;
    p.arms.near = { upper: -13, lower: -38 };
    p.arms.far = { upper: -2, lower: -56 };
    p.cloth = breathe * 0.8;
  } else if (motion === 'lounge') {
    p.y = 88;
    p.lean = -11;
    p.spine = 3;
    p.head = 8 + breathe * 0.5;
    p.breath = breathe * 1.6;
    p.legs = {
      near: { thigh: -84, shin: 4 },
      far: { thigh: -86, shin: 170 },
    };
    p.feet.near.toe = -70;
    p.feet.far.toe = 20;
    p.arms.near = { upper: -22, lower: -34 };
    p.arms.far = { upper: 34, lower: 6 };
    p.cloth = breathe * 0.8;
  } else if (motion === 'defeat') {
    const stagger = smooth(phase / 0.22),
      f = clamp01((phase - 0.16) / 0.5),
      fall = f * f * (3 - 2 * f) * (0.4 + 0.6 * f);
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
    p.wrist = via(
      p.wrist,
      p.wrist,
      -90 - p.arms.near.upper - p.arms.near.lower,
    );
    p.cloth = via(p.cloth, -6, 0);
    p.alpha = 1 - fall * 0.2;
  } else if (isKeyed(motion)) {
    if (motion === 'salute' || motion === 'purchase') relax();
    applyKeys(p, motion, time, hits);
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

/** The wrist of the `basic` stance: the blade upright, across the forearm. */
const SWORD_WRIST = -90;
/**
 * What to add to a blow's wrist angle for a fighter who waits in the `basic`
 * stance, `toContact` being how far the blow is from its start (0) to its
 * first contact (1). A blow's own poses carry the blade in line with the
 * forearm; started from an upright blade, that would swing the sword forward
 * in the hand while the arm is still drawing back. So the wrist stays cocked
 * as in the stance through the wind-up, the blade trailing behind the arm,
 * and is let go only over the last of the way, while the arm itself comes
 * down: the arm leads and the blade follows it over.
 */
export const swordCock = (toContact: number) =>
  (SWORD_WRIST - READY_ARMS.wrist) *
  (1 - smooth(clamp01((toContact - 0.86) / 0.14)));
/**
 * How much of a fighter's own stance shows, 0 to 1, `elapsed` seconds into
 * a `motion` that lasts `length`. Every blow, flinch and leap is posed on
 * the plain ready stance and would start and end in it: the fighter would
 * stand up out of a crouch, or raise the weapon for a moment, before going
 * on. So a blow or leap starts in the stance and leaves it on the way into
 * its wind-up, and everything goes back to it at the end: a blow over its
 * whole recovery, anything else over its last two fifths.
 */
export function stanceShare(
  motion: Motion,
  elapsed: number,
  length: number,
  hits = 1,
) {
  if (!Number.isFinite(length) || isForceMotion(motion)) return 0;
  let from = length * 0.6,
    leave = 0;
  if (isStrike(motion)) {
    const { snap, stop, follow } = strikeTiming[motion],
      contacts = contactTimes(motion, hits);
    from = contacts[contacts.length - 1] + stop + follow;
    // The first key of a blow is its coiled wind-up, halfway to the snap.
    leave = (contacts[0] - snap) * 0.5;
  } else if (motion === 'dash') leave = fixedDuration.dash * 0.24;
  const leaving = leave ? 1 - smooth(clamp01(elapsed / leave)) : 0;
  return Math.max(
    leaving,
    smooth(clamp01((elapsed - from) / Math.max(1e-6, length - from))),
  );
}
/** How an enemy type stands while it waits (`EnemyLook.stance`). */
export type Stance =
  'basic' | 'crouch' | 'upright' | 'guard' | 'nervous' | 'swordsman';
/**
 * Lays a waiting stance over the resting pose, so fighters differ in outline
 * before anyone moves. Arm angles are absolute, as in a key pose; `time`
 * gives each a little life of its own. Blows are still posed on the usual
 * ready stance: `stanceShare` says how much of the stance shows over them.
 * `shielded` is false once a shield the stance holds out has broken.
 */
export function applyStance(
  p: RigPose,
  stance: Stance,
  time: number,
  shielded = true,
) {
  const sway = Math.sin(time * 1.8),
    flat = (foot: Foot, x: number) => {
      foot.x = x;
      foot.y = GROUND;
      foot.toe = 0;
    };
  if (stance === 'swordsman') {
    // The player's guard: feet set wide with the knees a little bent, the
    // sword held low and close in front of the body, tipped about 10 degrees
    // toward the enemy, and the back arm out in front too, ready to carry a
    // shield. Balanced, and ready to go any way.
    p.y += 5 + sway * 0.5;
    p.lean = 4;
    p.spine = 2;
    p.head = -4;
    flat(p.feet.near, 29);
    flat(p.feet.far, -27);
    p.arms.near = { upper: 10 + sway * 1.2, lower: -90 - sway };
    p.arms.far = { upper: 4 + sway, lower: -92 - sway };
    p.wrist = -86;
  } else if (stance === 'basic') {
    // The plain ready stance with the sword arm lowered: the forearm about
    // level and the blade held upright in front of him.
    p.arms.near = { upper: -18 + sway * 1.5, lower: -58 - sway };
    p.wrist = SWORD_WRIST;
  } else if (stance === 'crouch') {
    // Coiled low and pitched forward, head up to watch: one knife low in
    // front, the other held back out of sight.
    p.y += 31 + sway * 1.5;
    p.lean = 31;
    p.spine = 8;
    p.head = -36;
    p.feet.near.x = 37;
    p.feet.far.x = -31;
    p.arms.near = { upper: -72 + sway * 2, lower: -38 };
    p.arms.far = { upper: 14, lower: 26 - sway * 3 };
    p.wrist = 14;
  } else if (stance === 'upright') {
    // A deep horse stance, chest pushed out and chin up: one open palm held
    // out in front, its bracer clear of the body, and the other fist drawn
    // back to the ribs. Side-on, that reads where fists on hips would not.
    p.y += 14 + sway * 0.6;
    p.lean = -7;
    p.spine = -8;
    p.head = -6;
    flat(p.feet.near, 30);
    flat(p.feet.far, -29);
    p.arms.near = { upper: -38 + sway, lower: -62 };
    p.arms.far = { upper: 62, lower: -150 + sway };
    p.breath += 3;
  } else if (stance === 'guard') {
    // Knees bent behind a shield held out in front, the spear levelled
    // past it from the hip. With the shield broken, that hand draws back
    // to the ribs.
    p.y += 12;
    p.lean = 9;
    p.spine = 3;
    p.head = -8;
    p.feet.near.x = 31;
    p.feet.far.x = -27;
    p.arms.far = shielded
      ? { upper: -60, lower: -44 + sway }
      : { upper: 40, lower: -140 + sway };
    p.arms.near = { upper: 18, lower: -78 + sway * 1.5 };
    p.wrist = -38;
  } else {
    // Nervous and awkward, no fighter: standing tall but hunched at the
    // shoulders with the chin poked out, knees knocked together and one heel
    // up, the staff hugged upright to his chest in both hands. He jitters,
    // shifts his weight from foot to foot and now and then glances back.
    const jitter = Math.sin(time * 11) * 0.6 + Math.sin(time * 17) * 0.4,
      shift = Math.sin(time * 2.6),
      glance = smooth(clamp01((Math.sin(time * 0.9) - 0.75) * 5)),
      heel = 9 + shift * 4;
    p.x -= 4 + shift * 1.5;
    p.y += 1 + Math.abs(shift) * 0.6;
    p.lean = 1 + jitter * 0.6;
    p.spine = 24;
    p.head = -26 + glance * 16;
    p.breath += Math.sin(time * 5) * 0.8;
    flat(p.feet.near, 6);
    p.feet.far.x = -8;
    p.feet.far.toe = heel;
    p.feet.far.y = GROUND - heelLift(heel);
    p.arms.near = { upper: -14 + jitter, lower: -128 + jitter * 2 };
    p.arms.far = { upper: -6, lower: -134 + jitter };
    p.wrist = -38 - jitter * 2;
  }
}
