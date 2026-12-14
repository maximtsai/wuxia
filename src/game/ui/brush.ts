/**
 * Ink brush engine for 2D canvases. A stroke is a bundle of bristles following
 * one centreline: wet where the brush is loaded, breaking into dry streaks as
 * the ink runs out. Everything is worked out once in `buildStroke`, so painting
 * a slice of a stroke allocates nothing and a stroke can be revealed a few
 * samples per frame.
 */

export type Point = readonly [number, number];
export type Rgb = readonly [number, number, number];

export interface StrokeDef {
  /** Control points the centreline passes through. */
  pts: readonly Point[];
  /** Full brush width, in the same units as the points. */
  width: number;
  /** Pressure along the stroke as [t, share of width] pairs, t rising 0 to 1. */
  profile: readonly Point[];
  seed: number;
  /** How dry the brush is by the end, 0 (wet throughout) to 1. */
  dry?: number;
  /** Share of the stroke at which the ink starts to run out. */
  dryFrom?: number;
  /** Ink specks flung off the end of the stroke. */
  flecks?: number;
  /** Seconds the brush takes, and the rest before the next stroke. */
  duration: number;
  pause?: number;
}

interface Bristle {
  x: Float32Array;
  y: Float32Array;
  /** 1 where this bristle leaves ink at a sample. */
  on: Uint8Array;
  /** Line width at each sample. */
  w: Float32Array;
  color: string;
}

export interface BrushStroke {
  /** Samples along the centreline. */
  n: number;
  bristles: Bristle[];
  head: { x: number; y: number; rx: number; ry: number; turn: number };
  /** Flat x, y, radius triples. */
  flecks: Float32Array;
  color: string;
  duration: number;
  pause: number;
}

/** Samples painted per call, so a stroke looks the same at any frame rate. */
const CHUNK = 3;

export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function lattice(seed: number, i: number) {
  let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(i, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x27d4eb2f);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/** Smooth noise in 0..1 along one axis. */
function noise(seed: number, x: number) {
  const i = Math.floor(x),
    f = x - i,
    u = f * f * (3 - 2 * f);
  return lattice(seed, i) * (1 - u) + lattice(seed, i + 1) * u;
}

const ramp = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** Catmull-Rom through the points, resampled at an even spacing. */
function centreline(pts: readonly Point[], spacing: number) {
  const at = (i: number) => pts[Math.min(pts.length - 1, Math.max(0, i))],
    fine: number[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = at(i - 1),
      b = at(i),
      c = at(i + 1),
      d = at(i + 2);
    for (let j = 0; j < 24; j++) {
      const t = j / 24,
        t2 = t * t,
        t3 = t2 * t;
      for (const k of [0, 1] as const)
        fine.push(
          0.5 *
            (2 * b[k] +
              (c[k] - a[k]) * t +
              (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 +
              (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3),
        );
    }
  }
  fine.push(...pts[pts.length - 1]);

  const even = [fine[0], fine[1]];
  let carried = 0;
  for (let i = 2; i < fine.length; i += 2) {
    const ax = fine[i - 2],
      ay = fine[i - 1],
      length = Math.hypot(fine[i] - ax, fine[i + 1] - ay);
    let along = spacing - carried;
    while (along <= length) {
      const k = along / length;
      even.push(ax + (fine[i] - ax) * k, ay + (fine[i + 1] - ay) * k);
      along += spacing;
    }
    carried = length - (along - spacing);
  }
  return even;
}

function pressure(profile: readonly Point[], t: number) {
  for (let i = 1; i < profile.length; i++)
    if (t <= profile[i][0]) {
      const [t0, w0] = profile[i - 1],
        [t1, w1] = profile[i];
      return w0 + ((w1 - w0) * (t - t0)) / (t1 - t0 || 1);
    }
  return profile[profile.length - 1][1];
}

/**
 * Works out every bristle of a stroke. `scale` is canvas pixels per unit: it
 * sets how many bristles the brush has, so a small mark stays crisp and a
 * large one gets fine streaks.
 */
export function buildStroke(def: StrokeDef, ink: Rgb, scale = 1): BrushStroke {
  const spacing = Math.max(0.35, 1.4 / scale),
    line = centreline(def.pts, spacing),
    n = line.length / 2,
    random = seeded(def.seed),
    dry = def.dry ?? 0.6,
    dryFrom = def.dryFrom ?? 0.55,
    count = Math.round(Math.min(72, Math.max(9, (def.width * scale) / 1.15)));

  const nx = new Float32Array(n),
    ny = new Float32Array(n),
    half = new Float32Array(n),
    dryness = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 2) * 2,
      b = Math.min(n - 1, i + 2) * 2,
      dx = line[b] - line[a],
      dy = line[b + 1] - line[a + 1],
      length = Math.hypot(dx, dy) || 1,
      t = i / (n - 1);
    nx[i] = -dy / length;
    ny[i] = dx / length;
    half[i] =
      (def.width / 2) *
      pressure(def.profile, t) *
      (0.93 + 0.14 * noise(def.seed + 5, (i * spacing) / 9));
    dryness[i] = dry * ramp(dryFrom, 1, t);
  }

  const bristles: Bristle[] = [];
  for (let k = 0; k < count; k++) {
    // -1..1 across the brush.
    const u = ((k + 0.5) / count) * 2 - 1 + (random() - 0.5) * (0.6 / count),
      edge = Math.abs(u),
      load = 0.65 + random() * 0.7,
      thick = 0.9 + random() * 0.5,
      shade = 1 - random() * 0.3 - edge * 0.06,
      grain = def.seed * 131 + k * 977,
      // The brush lands at a slant, one side first, and lifts off ragged with
      // the outer bristles leaving the paper soonest.
      first = Math.round(
        (((u + 1) / 2) * half[0] * 1.1 +
          edge * edge * half[0] * 0.3 +
          random() * 0.9) /
          spacing,
      ),
      last =
        n -
        1 -
        Math.round(
          (edge * edge * half[n - 1] * 1.4 + random() * 2.2) / spacing,
        ),
      x = new Float32Array(n),
      y = new Float32Array(n),
      on = new Uint8Array(n),
      w = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const d = dryness[i],
        wander = (noise(grain + 17, (i * spacing) / 14) - 0.5) * half[i] * 0.16,
        off = u * half[i] + wander;
      x[i] = line[i * 2] + nx[i] * off;
      y[i] = line[i * 2 + 1] + ny[i] * off;
      // Dry bristles skip in dashes, the outer and thinly loaded ones first.
      // Even a wet brush leaves the odd hairline of paper.
      const starve = (d + 0.08) * (0.45 + 0.6 * edge) * (1.75 - load);
      on[i] =
        i >= first && i <= last && noise(grain, (i * spacing) / 5) > starve
          ? 1
          : 0;
      w[i] = ((2 * half[i]) / count) * thick * (1.9 - 1.1 * d);
    }
    bristles.push({
      x,
      y,
      on,
      w,
      color: `rgb(${ink.map((c) => Math.round(c * shade)).join()})`,
    });
  }

  // Where the brush first presses down: a small blot, turned with the slant.
  const lead = Math.min(n - 1, Math.round((half[0] * 1.1) / spacing));
  const head = {
    x: line[lead * 2] - nx[lead] * half[lead] * 0.2,
    y: line[lead * 2 + 1] - ny[lead] * half[lead] * 0.2,
    rx: half[lead] * 0.78,
    ry: half[lead] * 0.5,
    turn: Math.atan2(ny[lead], nx[lead]) - 0.75,
  };

  const flecks = new Float32Array((def.flecks ?? 0) * 3),
    ex = line[n * 2 - 2],
    ey = line[n * 2 - 1],
    tx = ny[n - 1],
    ty = -nx[n - 1];
  for (let i = 0; i < flecks.length; i += 3) {
    const far = def.width * (0.5 + random() * random() * 3.2),
      side = (random() - 0.5) * def.width * 1.5;
    flecks[i] = ex + tx * far + nx[n - 1] * side;
    flecks[i + 1] = ey + ty * far + ny[n - 1] * side;
    flecks[i + 2] = def.width * (0.05 + random() * random() * 0.13);
  }

  return {
    n,
    bristles,
    head,
    flecks,
    color: `rgb(${ink.join()})`,
    duration: def.duration,
    pause: def.pause ?? 0.1,
  };
}

/**
 * Paints the stroke up to `share` (0..1) of its length, given `done` samples
 * are already on the canvas. Returns the new count to pass back next time.
 */
export function paintStroke(
  ctx: CanvasRenderingContext2D,
  s: BrushStroke,
  done: number,
  share: number,
) {
  const last = s.n - 1,
    to =
      share >= 1
        ? last
        : Math.min(last, Math.floor((share * last) / CHUNK) * CHUNK);
  if (to <= done) return done;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (done === 0) {
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.ellipse(
      s.head.x,
      s.head.y,
      s.head.rx,
      s.head.ry,
      s.head.turn,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  for (const b of s.bristles) {
    ctx.strokeStyle = b.color;
    for (let from = done; from < to; from += CHUNK) {
      const end = Math.min(to, from + CHUNK);
      let open = false,
        inked = false;
      ctx.beginPath();
      for (let i = from; i <= end; i++) {
        if (!b.on[i]) open = false;
        else if (open) {
          ctx.lineTo(b.x[i], b.y[i]);
          inked = true;
        } else {
          ctx.moveTo(b.x[i], b.y[i]);
          open = true;
        }
      }
      if (inked) {
        ctx.lineWidth = b.w[from];
        ctx.stroke();
      }
    }
  }
  if (to === last) {
    ctx.fillStyle = s.color;
    for (let i = 0; i < s.flecks.length; i += 3) {
      ctx.beginPath();
      ctx.arc(s.flecks[i], s.flecks[i + 1], s.flecks[i + 2], 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return to;
}

/** How far along a stroke the brush is at `t` (0..1): a press, a sweep, a lift. */
export const brushPace = (t: number) =>
  t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
