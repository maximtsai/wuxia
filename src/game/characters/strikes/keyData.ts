import motions from '../../../content/data/motions.json' with { type: 'json' };
import type {
  GestureMotion,
  MotionData,
  StrikeMotion,
  TravelMotion,
} from './timing';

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
 * A key pose as authored in `motions.json`, written as it should look on
 * screen rather than as offsets. Angles are measured from straight down: -90
 * points at the target, 180 up, 90 behind. `near` and `far` give each arm's
 * upper-arm and forearm directions, and `near[2]` the direction a held weapon
 * points. Every other channel is an offset from the ready stance.
 */
export type PoseData = Omit<Delta, 'aNU' | 'aNL' | 'aFU' | 'aFL' | 'wrist'> & {
  near: number[];
  far?: number[];
};

/** One strike in `motions.json`: its beats, its three poses and its rules. */
export type StrikeData = {
  note?: string;
  timing: {
    wind: number;
    snap: number;
    stop: number;
    follow: number;
    interval: number;
    recover: number;
  };
  projectileSpeed?: number;
  wind: PoseData;
  hit: PoseData;
  follow: PoseData;
  /** Every second blow, wound up from where the one before finished. */
  second?: { hit: PoseData; follow: PoseData };
  /** Changes to the wind-up of every blow after the first. */
  laterWind?: Delta;
};

/** A travel or gesture key: raw offsets at a fraction of the motion. */
export type KeyData = Delta & { at: number; ease?: string };

/** A pose from `motions.json` as offsets from the ready stance. */
export function pose({ near, far, ...body }: PoseData): Delta {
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
  return delta;
}

/** The three poses of one blow. Angle channels blend the short way round. */
export type Blow = { wind: Delta; hit: Delta; follow: Delta };

/** Each strike's blows: the first, and any variants after it. */
const blows = {} as Record<
  StrikeMotion,
  { first: Blow; second?: Omit<Blow, 'wind'>; later?: Blow }
>;

/** Blow `k` of a strike; `previous` is where the blow before it finished. */
export function blow(motion: StrikeMotion, k: number, previous?: Blow): Blow {
  const { first, second, later } = blows[motion];
  // Blows can alternate, the second rising from where the first finished.
  if (second && k % 2 && previous)
    return { ...second, wind: { ...previous.follow, slash: 0 } };
  return (k && later) || first;
}

/**
 * A hurried shuffle of `count` short steps, `way` 1 going forward and -1
 * backing off: the feet patter under the body, which bobs a little and tips
 * the way it is going. Laid over the fighter's own stance, not the ready one.
 */
const shuffle = (count: number, way: 1 | -1): Key[] => {
  const keys: Key[] = [[0, {}]],
    from = 0.05,
    each = (0.95 - from) / count,
    tip = { lean: way > 0 ? 6 : -3, spine: way > 0 ? 2 : -1, head: 3 };
  for (let k = 0; k < count; k++) {
    const lifted = { x: 7 * way, y: -8, toe: 7 * way },
      planted = { x: -6 * way, y: 0, toe: 0 },
      [near, far] = k % 2 ? [planted, lifted] : [lifted, planted];
    keys.push(
      [
        from + each * (k + 0.5),
        {
          ...tip,
          y: -2,
          aNU: -3,
          aNL: -8,
          cloth: -3 * way,
          fNX: near.x,
          fNY: near.y,
          toeN: near.toe,
          fFX: far.x,
          fFY: far.y,
          toeF: far.toe,
        },
      ],
      // The footfall: both feet down, the body dipping onto the front one.
      [
        from + each * (k + 1),
        k === count - 1
          ? { y: 1 }
          : {
              ...tip,
              y: 1.5,
              cloth: -2 * way,
              fNX: (k % 2 ? -4 : 5) * way,
              fFX: (k % 2 ? 5 : -4) * way,
            },
      ],
    );
  }
  keys.push([1, {}]);
  return keys;
};

const keys = (list: KeyData[]): Key[] =>
  list.map(({ at, ease, ...delta }) =>
    ease ? [at, delta, ease as Ease] : [at, delta],
  );

/** Travel and gesture keys, as fractions of the motion's duration. */
export const fractionKeys = {} as Record<TravelMotion | GestureMotion, Key[]>;

/**
 * Builds the blows and keys above from `data`, in place. Runs once on load;
 * the motion editor runs it again with its edits.
 */
export function loadKeys(data: MotionData) {
  for (const [motion, strike] of Object.entries(data.strikes) as [
    StrikeMotion,
    StrikeData,
  ][]) {
    const first: Blow = {
      wind: pose(strike.wind),
      hit: pose(strike.hit),
      follow: pose(strike.follow),
    };
    blows[motion] = {
      first,
      second: strike.second && {
        hit: pose(strike.second.hit),
        follow: pose(strike.second.follow),
      },
      later: strike.laterWind && {
        ...first,
        wind: { ...first.wind, ...strike.laterWind },
      },
    };
  }
  for (const [motion, keyed] of Object.entries({
    ...data.travel,
    ...data.gestures,
  }))
    fractionKeys[motion as TravelMotion | GestureMotion] =
      'shuffle' in keyed
        ? shuffle(
            keyed.shuffle.steps,
            'backward' in keyed.shuffle && keyed.shuffle.backward ? -1 : 1,
          )
        : keys(keyed.keys as KeyData[]);
}
loadKeys(motions);
