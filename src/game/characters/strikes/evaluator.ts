import { angleDelta, clamp01, rise, smooth } from '../kinematics';
import {
  blow,
  fractionKeys,
  loadKeys,
  type Blow,
  type Channels,
  type Delta,
  type Ease,
  type Key,
} from './keyData';
import {
  contactTimes,
  firstWindup,
  fixedDuration,
  isStrike,
  loadTiming,
  strikeTiming,
  type GestureMotion,
  type KeyedMotion,
  type MotionData,
  type StrikeMotion,
  type TravelMotion,
} from './timing';

const eases: Record<Ease, (u: number) => number> = {
  inout: smooth,
  in: (u) => u ** 3,
  out: rise,
};

const BODY: (keyof Channels)[] = ['x', 'y', 'lean', 'spine', 'twist'];

/** Pushes a pose slightly further from the ready stance so holds stay alive. */
function deepen(delta: Delta, amount: number): Delta {
  const out = { ...delta };
  for (const key of BODY)
    if (out[key] !== undefined) out[key] = out[key]! * (1 + amount);
  return out;
}

const strikeKeyCache = new Map<string, readonly Key[]>();

function strikeKeys(motion: StrikeMotion, hits: number): readonly Key[] {
  const count = Math.max(1, hits);
  const cacheKey = `${motion}:${count}`;
  const cached = strikeKeyCache.get(cacheKey);
  if (cached) return cached;

  const { snap, stop, follow, recover } = strikeTiming[motion];
  const contacts = contactTimes(motion, count);
  const keys: Key[] = [[0, {}]];
  const gathers =
      motion === 'bolt' || motion === 'burst' || motion === 'shatter',
    heavy = motion === 'chop' || motion === 'uppercut',
    tell: Delta = heavy || motion === 'fire' ? { glint: 1 } : {},
    hold = motion === 'shatter' ? 0.35 : heavy ? 0.3 : 0.18;
  let previous: Blow | undefined;
  contacts.forEach((c, k) => {
    const b = blow(motion, k, previous);
    const from = k ? contacts[k - 1] + stop + follow : 0,
      coiled = k ? from + (c - snap - from) * 0.7 : firstWindup(motion);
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
    keys.push([
      c + stop + follow,
      b.follow,
      motion === 'speedStrike' ? 'inout' : 'out',
    ]);
    previous = b;
  });
  const last = contacts[contacts.length - 1],
    settled = last + stop + follow;
  keys.push(
    [
      settled + (last + recover - settled) * 0.42,
      { ...deepen(previous!.follow, 0.08), slash: 0 },
    ],
    [last + recover, {}],
  );
  strikeKeyCache.set(cacheKey, keys);
  return keys;
}

/** Travel and gesture keys in seconds. */
const scaledFractionKeys = {} as Record<
  TravelMotion | GestureMotion,
  readonly Key[]
>;

/**
 * Rebuilds every keyed motion from `data` without a reload: the motion
 * editor calls it with its edits, and figures pick them up on their next tick.
 */
export function loadMotions(data: MotionData) {
  loadTiming(data);
  loadKeys(data);
  strikeKeyCache.clear();
  scaleKeys();
}

function scaleKeys() {
  for (const [motion, list] of Object.entries(fractionKeys) as [
    TravelMotion | GestureMotion,
    Key[],
  ][])
    scaledFractionKeys[motion] = list.map(([t, d, e]): Key => [
      t * fixedDuration[motion],
      d,
      e,
    ]);
}
scaleKeys();

export type PoseLike = {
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

const lerpLinear = (
  base: number,
  da: number | undefined,
  db: number | undefined,
  w: number,
) => {
  const from = base + (da ?? 0);
  const to = base + (db ?? 0);
  return from + (to - from) * w;
};

const lerpAngle = (
  base: number,
  da: number | undefined,
  db: number | undefined,
  w: number,
) => {
  const from = base + (da ?? 0);
  const to = base + (db ?? 0);
  return from + angleDelta(from, to) * w;
};

/** Poses `p` (already in its ready stance) at `time` seconds into `motion`. */
export function applyKeys(
  p: PoseLike,
  motion: KeyedMotion,
  time: number,
  hits = 1,
) {
  const keys = isStrike(motion)
    ? strikeKeys(motion, hits)
    : scaledFractionKeys[motion];
  applyPoseKeys(p, keys, time);
}

export function applyPoseKeys(p: PoseLike, keys: readonly Key[], time: number) {
  let i = 0;
  while (i < keys.length - 2 && time >= keys[i + 1][0]) i++;
  const [t0, a] = keys[i],
    [t1, b, ease = 'inout'] = keys[i + 1];
  const u = clamp01((time - t0) / Math.max(1e-6, t1 - t0));
  const w = eases[ease](u);

  p.x = lerpLinear(p.x, a.x, b.x, w);
  p.y = lerpLinear(p.y, a.y, b.y, w);
  p.lean = lerpLinear(p.lean, a.lean, b.lean, w);
  p.spine = lerpLinear(p.spine, a.spine, b.spine, w);
  p.head = lerpLinear(p.head, a.head, b.head, w);
  p.twist = lerpLinear(p.twist, a.twist, b.twist, w);
  p.wrist = lerpAngle(p.wrist, a.wrist, b.wrist, w);
  p.slash = lerpLinear(p.slash, a.slash, b.slash, w);
  p.glow = lerpLinear(p.glow, a.glow, b.glow, w);
  p.cloth = lerpLinear(p.cloth, a.cloth, b.cloth, w);
  p.stretch = lerpLinear(p.stretch, a.stretch, b.stretch, w);
  p.squash = lerpLinear(p.squash, a.squash, b.squash, w);
  p.charge = lerpLinear(p.charge, a.charge, b.charge, w);
  p.glint = lerpLinear(p.glint, a.glint, b.glint, w);

  p.arms.near.upper = lerpAngle(p.arms.near.upper, a.aNU, b.aNU, w);
  p.arms.near.lower = lerpAngle(p.arms.near.lower, a.aNL, b.aNL, w);
  p.arms.far.upper = lerpAngle(p.arms.far.upper, a.aFU, b.aFU, w);
  p.arms.far.lower = lerpAngle(p.arms.far.lower, a.aFL, b.aFL, w);

  p.feet.near.x = lerpLinear(p.feet.near.x, a.fNX, b.fNX, w);
  p.feet.near.y = lerpLinear(p.feet.near.y, a.fNY, b.fNY, w);
  p.feet.near.toe = lerpLinear(p.feet.near.toe, a.toeN, b.toeN, w);
  p.feet.far.x = lerpLinear(p.feet.far.x, a.fFX, b.fFX, w);
  p.feet.far.y = lerpLinear(p.feet.far.y, a.fFY, b.fFY, w);
  p.feet.far.toe = lerpLinear(p.feet.far.toe, a.toeF, b.toeF, w);
}
