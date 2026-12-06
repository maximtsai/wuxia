import { READY_ARMS } from '../../game/characters/strikes/keyData';
import type {
  KeyedMotion,
  MotionData,
} from '../../game/characters/strikes/timing';

/** One editable object inside `motions.json`, loosely typed for editing. */
export type Holder = Record<string, unknown>;

export type Group = 'beats' | 'body' | 'arms' | 'feet' | 'fx';

/** One slider: where its number lives in a holder and what it means. */
export type Field = {
  id: string;
  label: string;
  title: string;
  group: Group;
  min: number;
  max: number;
  step: number;
  /** The stored number, or undefined when the file leaves it out. */
  get(o: Holder): number | undefined;
  /** What a left-out value amounts to. */
  implied(o: Holder): number;
  /** Stores `v`; `saved` is the same holder as last saved, if it exists. */
  set(o: Holder, v: number, saved?: Holder): void;
  /** Puts the saved value back (or leaves it out again). */
  reset(o: Holder, saved?: Holder): void;
};

const num = (v: unknown) => (typeof v === 'number' ? v : undefined);

/** A number stored under its own name; a zero the file never had stays out. */
const plain = (
  id: string,
  group: Group,
  [min, max, step]: [number, number, number],
  title: string,
  label = id,
): Field => ({
  id,
  label,
  title,
  group,
  min,
  max,
  step,
  get: (o) => num(o[id]),
  implied: () => 0,
  set(o, v, saved) {
    if (v === 0 && num(saved?.[id]) === undefined && group !== 'beats')
      delete o[id];
    else o[id] = v;
  },
  reset(o, saved) {
    const was = num(saved?.[id]);
    if (was === undefined) delete o[id];
    else o[id] = was;
  },
});

const ANGLE: [number, number, number] = [-180, 180, 1];
const SHIFT: [number, number, number] = [-80, 80, 0.5];
const TILT: [number, number, number] = [-90, 90, 1];
const UNIT: [number, number, number] = [0, 1, 0.01];
const SCALE: [number, number, number] = [-0.5, 0.5, 0.01];

const body = [
  plain('x', 'body', SHIFT, 'Body forward (+) or back'),
  plain('y', 'body', SHIFT, 'Body down (+) or up'),
  plain('lean', 'body', TILT, 'Lean toward the target (+)'),
  plain('spine', 'body', TILT, 'Spine curl'),
  plain('head', 'body', TILT, 'Head tilt'),
  plain('twist', 'body', TILT, 'Torso twist'),
  plain('squash', 'body', SCALE, 'Torso length: − squashes, + stretches'),
];
const feet = [
  plain('fNX', 'feet', SHIFT, 'Near foot forward (+)', 'near x'),
  plain('fNY', 'feet', SHIFT, 'Near foot down (+) or lifted', 'near y'),
  plain('toeN', 'feet', ANGLE, 'Near toe angle', 'near toe'),
  plain('fFX', 'feet', SHIFT, 'Far foot forward (+)', 'far x'),
  plain('fFY', 'feet', SHIFT, 'Far foot down (+) or lifted', 'far y'),
  plain('toeF', 'feet', ANGLE, 'Far toe angle', 'far toe'),
];
const fx = [
  plain('slash', 'fx', UNIT, 'Weapon trail'),
  plain('glow', 'fx', UNIT, 'Hand glow'),
  plain('cloth', 'fx', [-20, 20, 0.5], 'Cloth swing'),
  plain('charge', 'fx', UNIT, 'Qi drawn in toward the hands'),
  plain('glint', 'fx', UNIT, 'Glint on the weapon'),
];
const stretch = plain('stretch', 'arms', SCALE, 'Arm reach beyond normal');

/** An arm direction in a strike pose, as drawn: 0 down, -90 at the target. */
function implyArm(o: Holder, side: 'near' | 'far', i: number): number {
  const lean = num(o.lean) ?? 0,
    list = o[side] as number[] | undefined;
  if (side === 'near') return (list?.[1] ?? 0) - lean + READY_ARMS.wrist;
  const upper = list?.[0] ?? lean + READY_ARMS.far.upper;
  return i === 0 ? upper : upper + READY_ARMS.far.lower;
}

const arm = (
  side: 'near' | 'far',
  i: number,
  label: string,
  title: string,
): Field => ({
  id: `${side}${i}`,
  label,
  title,
  group: 'arms',
  min: -180,
  max: 180,
  step: 1,
  get: (o) => (o[side] as number[] | undefined)?.[i],
  implied: (o) => implyArm(o, side, i),
  set(o, v) {
    const list = [...((o[side] as number[] | undefined) ?? [])];
    // A far arm the file left out starts from where it was drawn.
    if (side === 'far' && !list.length)
      list.push(implyArm(o, 'far', 0), implyArm(o, 'far', 1));
    list[i] = v;
    o[side] = list;
  },
  reset(o, saved) {
    const was = saved?.[side] as number[] | undefined;
    const list = [...((o[side] as number[] | undefined) ?? [])];
    if (!was) {
      if (side === 'far') delete o.far;
      else if (i === 2) o.near = list.slice(0, 2);
      return;
    }
    if (i < was.length) list[i] = was[i];
    else list.length = Math.min(list.length, was.length);
    o[side] = list;
  },
});

const screenArms = [
  arm('near', 0, 'upper', 'Near upper arm: 0 down, −90 at the target, 180 up'),
  arm('near', 1, 'fore', 'Near forearm: 0 down, −90 at the target, 180 up'),
  arm('near', 2, 'weapon', 'Weapon direction: 0 down, −90 at the target'),
  arm('far', 0, 'far upper', 'Far upper arm: 0 down, −90 at the target'),
  arm('far', 1, 'far fore', 'Far forearm: 0 down, −90 at the target'),
  stretch,
];
const rawArms = [
  plain('aNU', 'arms', ANGLE, 'Near upper arm, from the ready guard', 'upper'),
  plain('aNL', 'arms', ANGLE, 'Near forearm, from the ready guard', 'fore'),
  plain('wrist', 'arms', ANGLE, 'Wrist, from the ready guard'),
  plain('aFU', 'arms', ANGLE, 'Far upper arm, from the ready guard', 'far up'),
  plain('aFL', 'arms', ANGLE, 'Far forearm, from the ready guard', 'far fore'),
  stretch,
];

/** Fields of a strike pose: arms as drawn on screen. */
export const poseFields = [...body, ...screenArms, ...feet, ...fx];
/** Fields of a raw key (travel, gesture, laterWind): offsets throughout. */
export const rawFields = [...body, ...rawArms, ...feet, ...fx];
export const atField = plain('at', 'beats', UNIT, 'When, as a fraction of it');

const beat = (
  id: string,
  range: [number, number, number],
  title: string,
  label?: string,
) => plain(id, 'beats', range, title, label);
export const strikeBeats = [
  beat('wind', [0.1, 2, 0.01], 'Seconds from the start to the first contact'),
  beat('snap', [0, 0.3, 0.01], 'Seconds of the snap into contact'),
  beat('stop', [0, 0.4, 0.01], 'Seconds frozen on contact'),
  beat('follow', [0, 0.5, 0.01], 'Seconds of the follow-through'),
  beat('interval', [0.1, 1.5, 0.01], 'Seconds between repeated blows'),
  beat('recover', [0.1, 2, 0.01], 'Seconds from the last contact to ready'),
];
export const speedField = beat(
  'projectileSpeed',
  [500, 10000, 50],
  'Projectile speed, screen pixels per second',
  'speed',
);
export const durationField = beat(
  'duration',
  [0.1, 3, 0.01],
  'Seconds the motion lasts',
);
export const windowFields = [
  beat('start', UNIT, 'When the body leaves the ground'),
  beat('end', UNIT, 'When it lands'),
  beat('arc', [0, 150, 1], 'How high it rises on the way'),
];
export const stepsField = beat('steps', [1, 16, 1], 'Steps in the shuffle');

export type Kind = 'strike' | 'travel' | 'gesture';
export const kindOf = (data: MotionData, m: string): Kind =>
  m in data.strikes ? 'strike' : m in data.travel ? 'travel' : 'gesture';

/** The motion's own object in `data`. */
export function motionOf(data: MotionData, m: KeyedMotion): Holder {
  const kind = kindOf(data, m);
  const table = (kind === 'strike'
    ? data.strikes
    : kind === 'travel'
      ? data.travel
      : data.gestures) as unknown as Record<string, Holder>;
  return table[m];
}

/** Keys a motion offers, as ids into it: `hit`, `second.hit`, `k2`. */
export function keyIds(data: MotionData, m: KeyedMotion): string[] {
  const o = motionOf(data, m);
  if (kindOf(data, m) === 'strike')
    return [
      'wind',
      'hit',
      'follow',
      ...(o.second ? ['second.hit', 'second.follow'] : []),
      ...(o.laterWind ? ['laterWind'] : []),
    ];
  return ((o.keys as Holder[] | undefined) ?? []).map((_, i) => `k${i}`);
}

/** The object a key id names inside the motion, if it is there. */
export function keyHolder(motion: Holder, id: string): Holder | undefined {
  if (id.startsWith('k'))
    return (motion.keys as Holder[] | undefined)?.[Number(id.slice(1))];
  return id
    .split('.')
    .reduce<Holder | undefined>((o, part) => o?.[part] as Holder, motion);
}

/** Sliders for a key: screen-drawn arms for strike poses, raw otherwise. */
export function keyFields(data: MotionData, m: KeyedMotion, id: string) {
  if (kindOf(data, m) !== 'strike') return [atField, ...rawFields];
  return id === 'laterWind' ? rawFields : poseFields;
}

/** The timing sliders of a motion, each with the holder it reads from. */
export function beatRows(
  motion: Holder,
  kind: Kind,
): { field: Field; path: string[] }[] {
  if (kind === 'strike')
    return [
      ...strikeBeats.map((field) => ({ field, path: ['timing'] })),
      ...('projectileSpeed' in motion ? [{ field: speedField, path: [] }] : []),
    ];
  return [
    { field: durationField, path: [] },
    ...(kind === 'travel'
      ? windowFields.map((field) => ({ field, path: ['window'] }))
      : []),
    ...('shuffle' in motion ? [{ field: stepsField, path: ['shuffle'] }] : []),
  ];
}

export const follow = (o: Holder | undefined, path: string[]) =>
  path.reduce<Holder | undefined>((h, p) => h?.[p] as Holder, o);
