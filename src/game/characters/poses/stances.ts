import type { ClassId } from '../../../content/phase2';
import { clamp01, rise, smooth } from '../kinematics';
import { applyKeys } from '../strikes/evaluator';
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
