import type { ShieldId } from '../../../content/catalog';
import type { Point } from '../kinematics';
import { end, INK, type InkPen } from './pen';

/**
 * Shields carried in a fight, drawn while their bearer has shield: the
 * player's equipped shield and an enemy type's (`EnemyLook.shield`). Each
 * item shield has its own shape (`Shape`) and the colours of its item art. Seen side-on, the face is squeezed to `SIDE_ON` of its width and
 * strapped across the forearm, turning with it. Cracks show what is left,
 * and at zero the shield bursts into pieces (`drawShards`).
 *
 * Shield given by a guard move to a fighter who carries none shows as a
 * faint ring of light instead (`drawWard`).
 */

/**
 * Round and oval faces, a board with its corners cut, eight- and six-sided
 * plates, a heater (flat top, straight sides, angular point), a kite (the
 * same with curved sides) and a tall tower.
 */
type Shape =
  'round' | 'oval' | 'board' | 'octagon' | 'hex' | 'heater' | 'kite' | 'tower';
/** A shield's art: shape, size (half its height), rim, face, then details. */
type Art = {
  shape: Shape;
  size: number;
  rim: number;
  face: number;
  mark: number;
  boss?: number;
  /** Plank lines, for the wooden ones. */
  planks?: boolean;
  /** An inner ring in the mark colour. */
  ring?: boolean;
  /** Studs at the corners, in the boss colour (or the rim's). */
  rivets?: boolean;
  /** A band across the top, in the mark colour. */
  band?: boolean;
};

const ART: Record<ShieldId, Art> = {
  woodenShield: {
    shape: 'board',
    size: 30,
    rim: 0x6b3f22,
    face: 0xa8673a,
    mark: 0x7f4a28,
    planks: true,
    rivets: true,
  },
  buckler: {
    shape: 'round',
    size: 21,
    rim: 0x4e555b,
    face: 0x7d858c,
    mark: 0x3a3f44,
    boss: 0xc8cdd1,
  },
  compositeShield: {
    shape: 'octagon',
    size: 30,
    rim: 0xb8662e,
    face: 0x8fa3b0,
    mark: 0xa9bcc8,
    ring: true,
    rivets: true,
  },
  spiritWard: {
    shape: 'hex',
    size: 31,
    rim: 0xb9c0c8,
    face: 0x3e4a6b,
    mark: 0xa8dcf0,
    ring: true,
  },
  towerShield: {
    shape: 'tower',
    size: 50,
    rim: 0x5d656c,
    face: 0xa8673a,
    mark: 0x7f4a28,
    boss: 0xc9973f,
    planks: true,
  },
  bronzeMirror: {
    shape: 'round',
    size: 29,
    rim: 0x8a5d2a,
    face: 0xc98d3f,
    mark: 0xe8c27a,
    ring: true,
  },
  silkVeil: {
    shape: 'oval',
    size: 32,
    rim: 0xf1edff,
    face: 0xb5a6e6,
    mark: 0xece6ff,
  },
  ironShield: {
    shape: 'heater',
    size: 31,
    rim: 0x4b5257,
    face: 0x6f777e,
    mark: 0x4b5257,
    boss: 0xb8bec3,
    band: true,
    rivets: true,
  },
  riftAegis: {
    shape: 'kite',
    size: 31,
    rim: 0x4c4a5a,
    face: 0x7e6aa8,
    mark: 0xb1a2d8,
    band: true,
  },
  jadeShield: {
    shape: 'round',
    size: 30,
    rim: 0xb88a3e,
    face: 0x7fae8f,
    mark: 0x9fc9ab,
    boss: 0xc9a35a,
    ring: true,
  },
};

/** How much of its width a shield shows seen from the side. */
const SIDE_ON = 0.55;

/** The colours a shield's pieces take when it bursts: face, then rim. */
export const shieldColours = (id: ShieldId): [number, number] => [
  ART[id].face,
  ART[id].rim,
];

/**
 * Lays a shield's local points (`x` across, `y` up, both in units of its
 * half-height) onto the figure: centred on `at`, its top turned to `up`.
 */
function frame(at: Point, up: number, size: number, sideOn = SIDE_ON) {
  const ux = -Math.sin((up * Math.PI) / 180),
    uy = Math.cos((up * Math.PI) / 180),
    across = size * sideOn;
  return (x: number, y: number): Point => ({
    x: at.x + ux * y * size - uy * x * across,
    y: at.y + uy * y * size + ux * x * across,
  });
}

const around = (n: number, turn: number, w: number, h: number) => {
  const points: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = ((turn + (i / n) * 360) * Math.PI) / 180;
    points.push([Math.cos(a) * w, Math.sin(a) * h]);
  }
  return points;
};

/** Each shape's outline, worked out once. */
const OUTLINES: Record<Shape, readonly [number, number][]> = {
  round: around(20, 0, 1, 1),
  oval: around(20, 0, 0.72, 1.06),
  board: [
    [-0.72, 0.94],
    [0.72, 0.94],
    [0.88, 0.78],
    [0.88, -0.78],
    [0.72, -0.94],
    [-0.72, -0.94],
    [-0.88, -0.78],
    [-0.88, 0.78],
  ],
  octagon: around(8, 22.5, 1.02, 1.02),
  hex: around(6, 90, 1.05, 1.05),
  heater: [
    [-0.92, 0.9],
    [0.92, 0.9],
    [0.92, 0.12],
    [0.5, -0.58],
    [0, -1.06],
    [-0.5, -0.58],
    [-0.92, 0.12],
  ],
  kite: [
    [-0.9, 0.86],
    [0, 0.98],
    [0.9, 0.86],
    [0.9, 0.05],
    [0.62, -0.55],
    [0, -1.05],
    [-0.62, -0.55],
    [-0.9, 0.05],
  ],
  tower: [
    [-0.38, 0.94],
    [0.38, 0.94],
    [0.4, -0.94],
    [-0.4, -0.94],
  ],
};

/** Whether a shape has corners to stud. */
const ANGULAR: Record<Shape, boolean> = {
  round: false,
  oval: false,
  board: true,
  octagon: true,
  hex: true,
  heater: true,
  kite: false,
  tower: true,
};

/**
 * Where a held shield's top points: only a third as far off straight up as
 * the forearm turns, so the face stays near level with the body. A big
 * shield (`scale` 1.5 and up) stays nearly upright.
 */
const upright = (forearm: number, scale: number) => {
  const off = ((((forearm + 90) % 360) + 540) % 360) - 180;
  return -180 + off * (scale >= 1.5 ? 0.08 : 0.35);
};

/**
 * Both painted and procedural shields turn with the off arm. A big shield
 * is gripped high, so its centre hangs below the hand.
 */
export function carriedShieldPose(
  id: ShieldId,
  hand: Point,
  forearm: number,
  scale: number,
) {
  const size = ART[id].size * scale;
  const top = upright(forearm, scale);
  const at = scale >= 1.5 ? end(hand, top + 180, size * 0.35) : hand;
  return { at, size, top };
}

export type CarriedShieldPose = ReturnType<typeof carriedShieldPose>;

/** The procedural art used by shields without a painted sprite. */
export function drawCarriedShield(
  g: InkPen,
  id: ShieldId,
  { at, size, top }: CarriedShieldPose,
  cracks: number,
) {
  const art = ART[id],
    on = frame(at, top, size),
    points = OUTLINES[art.shape],
    shape = (shrink: number) =>
      points.map(([x, y]) => on(x * (1 - shrink), y * (1 - shrink)));
  g.fillStyle(art.rim, 1).fillPoints(shape(0), true);
  g.fillStyle(art.face, 1).fillPoints(shape(0.16), true);
  if (art.ring) {
    g.fillStyle(art.mark, 1).fillPoints(shape(0.36), true);
    g.fillStyle(art.face, 1).fillPoints(shape(0.46), true);
  }
  const mark = (from: [number, number], to: [number, number], w: number) =>
    g.capsule(...pairOf(on(...from)), ...pairOf(on(...to)), w, art.mark);
  const tall = art.shape === 'tower' ? 0.84 : 0.72;
  if (art.planks)
    for (const x of [-0.36, 0, 0.36]) mark([x, tall], [x, -tall], 1.4);
  if (art.shape === 'tower') {
    mark([-0.38, 0.55], [0.38, 0.55], 2.5);
    mark([-0.38, -0.55], [0.38, -0.55], 2.5);
  } else if (art.band) mark([-0.7, 0.56], [0.7, 0.56], 3.2);
  else if (!art.planks && !art.boss && !art.ring)
    mark([-0.4, 0.4], [0.3, -0.35], 3);
  if (art.rivets && ANGULAR[art.shape])
    for (const [x, y] of points) {
      const r = on(x * 0.8, y * 0.8);
      g.fillStyle(art.boss ?? art.rim, 1).fillCircle(r.x, r.y, size * 0.07);
    }
  if (art.boss) {
    const c = on(0, art.shape === 'heater' || art.shape === 'kite' ? 0.1 : 0);
    g.fillStyle(art.boss, 1).fillCircle(c.x, c.y, size * 0.2);
  } else if (art.ring) {
    const c = on(0, 0);
    g.fillStyle(art.mark, 1).fillCircle(c.x, c.y, size * 0.12);
  }
  drawCracks(g, at, top, size, cracks);
}

/**
 * Cracks across a shield centred on `at` with its top turned to `up`:
 * `level` 1 one crack, 2 three.
 */
export function drawCracks(
  g: InkPen,
  at: Point,
  up: number,
  size: number,
  level: number,
  sideOn = SIDE_ON,
) {
  if (level <= 0) return;
  const on = frame(at, up, size, sideOn),
    crack = (points: [number, number][]) => {
      for (let i = 1; i < points.length; i++)
        g.capsule(
          ...pairOf(on(...points[i - 1])),
          ...pairOf(on(...points[i])),
          1.3,
          INK,
        );
    };
  crack([
    [-0.12, 0.7],
    [0.06, 0.3],
    [-0.18, -0.05],
    [0.12, -0.45],
  ]);
  if (level > 1) {
    crack([
      [0.5, 0.55],
      [0.22, 0.2],
      [0.42, -0.15],
    ]);
    crack([
      [-0.66, 0.1],
      [-0.32, -0.2],
      [-0.46, -0.55],
    ]);
  }
}

const pairOf = (q: Point): [number, number] => [q.x, q.y];

/** Where a bursting shield's pieces fly, as a direction and a spin. */
const SHARDS: readonly [angle: number, speed: number, spin: number][] = [
  [-150, 1, 300],
  [-110, 1.2, -260],
  [-70, 0.9, 340],
  [-30, 1.1, -300],
  [160, 0.8, 280],
  [120, 1, -320],
  [60, 0.7, 260],
];
/** Seconds a burst lasts. */
export const SHARD_SECONDS = 0.7;

/**
 * A shield bursting at `at`, `t` seconds ago: its pieces fly out and up,
 * tumble, fall and fade. Drawn with the rim off.
 */
export function drawShards(
  g: InkPen,
  at: Point,
  t: number,
  [face, rim]: [number, number],
) {
  const u = t / SHARD_SECONDS;
  if (u >= 1) return;
  const fade = 1 - u * u;
  SHARDS.forEach(([angle, speed, spin], i) => {
    const out = end(at, angle, 150 * speed * t),
      p = { x: out.x, y: out.y + 420 * t * t },
      a = spin * t + i * 50,
      s = 9 - i * 0.6,
      tip = end(p, a, s),
      left = end(p, a + 130, s * 0.8),
      right = end(p, a - 130, s * 0.8);
    g.fillStyle(i % 2 ? rim : face, fade).fillTriangle(
      tip.x,
      tip.y,
      left.x,
      left.y,
      right.x,
      right.y,
    );
  });
}

const WARD = 0xbfe3ff,
  WARD_EDGE = 0xe8f6ff;

/**
 * Shield from a guard move on a fighter who carries none: a faint ring of
 * light round the body, `shown` 0..1 as it comes and goes, `pop` > 0 for
 * the moment it is spent (the ring swells and fades).
 */
export function drawWard(
  g: InkPen,
  centre: Point,
  shown: number,
  pop: number,
  age: number,
) {
  if (shown > 0.01) {
    const shimmer = 0.85 + 0.15 * Math.sin(age * 3);
    g.fillStyle(WARD, 0.1 * shown).fillEllipse(centre.x, centre.y, 150, 230);
    g.ink
      .lineStyle(3, WARD_EDGE, 0.55 * shown * shimmer)
      .strokeEllipse(centre.x, centre.y, 150, 230);
  }
  if (pop > 0 && pop < 1)
    g.ink
      .lineStyle(3, WARD_EDGE, 0.6 * (1 - pop))
      .strokeEllipse(centre.x, centre.y, 150 + 90 * pop, 230 + 90 * pop);
}
