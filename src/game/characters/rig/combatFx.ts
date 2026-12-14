import { angleDelta, rise, type Point } from '../kinematics';
import {
  durationOf,
  GUARD_LEAD,
  type Motion,
  type RigPose,
} from '../poses/stances';
import { HIP_HEIGHT } from '../poses/gaits';
import type { returnFlight } from '../stage/interception';
import { contactTimes, isStrike, projectileSpeed } from '../strikes/timing';
import { end, INK, pair, PAPER, type InkPen } from './pen';
import type { ReachSnapshot } from './skeleton';

/** Smear sampling window and thresholds. */
export const SMEAR_SECONDS = 0.075;
export const SMEAR_STEPS = 9;
export const SMEAR_MIN = 16;
export const SMEAR_FULL = 70;
const SMEAR_ROOT = 0.3;

const BURST_SECONDS = 0.16;
const STRUCK_AT = { x: 34, y: HIP_HEIGHT - 46 };
const BLOCKED_AT = { x: 44, y: HIP_HEIGHT - 72 };
const SPIKES: [angle: number, length: number][] = [
  [8, 40],
  [52, 25],
  [98, 34],
  [141, 21],
  [183, 40],
  [229, 24],
  [272, 32],
  [318, 26],
];

/** Faint ghost copies of the lunging body during a fast strike. */
export function drawBodyMultiples(
  g: InkPen,
  before: ReachSnapshot[],
  hips: Point,
  fast: number,
  body: number,
  black: number,
) {
  if (fast <= 0 || !before.length) return;
  const oldest = before[before.length - 1];
  if (Math.hypot(oldest.hips.x - hips.x, oldest.hips.y - hips.y) <= 9) return;
  for (const [j, alpha] of [
    [8, 0.07],
    [4, 0.14],
  ] as const) {
    const q = before[j];
    g.lineStyle(20, body, alpha * fast)
      .lineBetween(q.hips.x, q.hips.y, q.chest.x, q.chest.y)
      .lineBetween(q.chest.x, q.chest.y, q.shoulder.x, q.shoulder.y);
    g.fillStyle(black, alpha * fast).fillCircle(q.head.x, q.head.y, 21);
  }
}

/** Faint ghost copies of the striking arm, oldest first. */
export function drawArmMultiples(
  g: InkPen,
  before: ReachSnapshot[],
  fast: number,
  black: number,
) {
  if (fast <= 0 || !before.length) return;
  for (const [j, alpha] of [
    [8, 0.1],
    [5, 0.2],
    [2, 0.32],
  ] as const) {
    const q = before[j];
    g.lineStyle(14, black, alpha * fast)
      .lineBetween(q.origin.x, q.origin.y, q.elbow.x, q.elbow.y)
      .lineBetween(q.elbow.x, q.elbow.y, q.hand.x, q.hand.y);
    g.fillStyle(black, alpha * fast).fillCircle(q.hand.x, q.hand.y, 8.2);
  }
}

/**
 * Weapon smear crescent/lance drawn as direct triangle pairs instead of
 * per-quad Graphics paths.
 */
export function drawWeaponSmear(
  g: InkPen,
  path: ReachSnapshot[],
  reach: number,
  fast: number,
  slash: number,
  light: number,
) {
  if (!reach || fast <= 0 || path.length < 2) return;
  const live = fast * (0.35 + 0.65 * Math.min(1, slash * 1.5));
  const edge: { root: Point; tip: Point; age: number }[] = [];
  const pushEdge = (hand: Point, dir: number, age: number) =>
    edge.push({
      root: end(hand, dir, reach * SMEAR_ROOT),
      tip: end(hand, dir, reach),
      age,
    });
  for (let j = 0; j < path.length - 1; j++) {
    const a = path[j],
      b = path[j + 1],
      turn = angleDelta(a.dir, b.dir),
      parts = Math.max(1, Math.ceil(Math.abs(turn) / 7));
    for (let i = 0; i < parts; i++) {
      const u = i / parts;
      pushEdge(
        {
          x: a.hand.x + (b.hand.x - a.hand.x) * u,
          y: a.hand.y + (b.hand.y - a.hand.y) * u,
        },
        a.dir + turn * u,
        (j + u) / (path.length - 1),
      );
    }
  }
  const oldest = path[path.length - 1];
  pushEdge(oldest.hand, oldest.dir, 1);
  for (let j = 0; j < edge.length - 1; j++) {
    const a = edge[j],
      b = edge[j + 1],
      fade = (1 - a.age) ** 1.6;
    g.fillStyle(light, 0.46 * fade * live)
      .fillTriangle(a.root.x, a.root.y, a.tip.x, a.tip.y, b.tip.x, b.tip.y)
      .fillTriangle(a.root.x, a.root.y, b.tip.x, b.tip.y, b.root.x, b.root.y);
    g.lineStyle(1 + 9 * fade, light, 0.85 * fade * live).lineBetween(
      a.tip.x,
      a.tip.y,
      b.tip.x,
      b.tip.y,
    );
  }
}

/** The bright core of a weapon glint. */
const GLINT = 0xfff8dc;

/**
 * A four-point star at `at`: points `size` long, `thin` of that wide at the
 * middle, the first pointing along `angle`.
 */
function sparkle(
  g: InkPen,
  at: Point,
  size: number,
  thin: number,
  angle: number,
  color: number,
  alpha: number,
) {
  g.fillStyle(color, alpha);
  for (let k = 0; k < 4; k++) {
    const a = angle + k * 90,
      point = end(at, a, size),
      left = end(at, a + 90, size * thin),
      right = end(at, a - 90, size * thin);
    g.fillTriangle(point.x, point.y, left.x, left.y, right.x, right.y);
  }
}

/** Four-point wind-up glint star, qi gathering motes, impact marks and qi glow. */
export function drawPostRimEffects(
  g: InkPen,
  p: RigPose,
  hand: Point,
  backHand: Point,
  tip: Point | undefined,
  accent: number,
  light: number,
  motion: Motion,
  elapsed: number,
  age: number,
  still: boolean,
) {
  if (p.glint > 0.02) {
    // Bold enough to read against paper and sky alike: a big four-point star
    // in bright white over a faint ink shadow, with shorter rays between its
    // points, turning slowly and pulsing while it lasts.
    const at = tip ?? hand,
      pulse = still ? 1 : 1 + 0.12 * Math.sin(age * 24),
      size = 46 * p.glint * pulse,
      turn = still ? 0 : age * 60,
      alpha = Math.min(1, p.glint * 2);
    sparkle(g, at, size * 1.07, 0.2, turn, INK, alpha * 0.2);
    sparkle(g, at, size * 0.56, 0.2, turn + 45, INK, alpha * 0.2);
    sparkle(g, at, size, 0.15, turn, GLINT, alpha);
    sparkle(g, at, size * 0.52, 0.15, turn + 45, GLINT, alpha);
    g.fillStyle(0xffffff, alpha).fillCircle(at.x, at.y, size * 0.13);
  }
  if (p.charge > 0.02) {
    const strength = Math.min(1, p.charge * 1.5),
      motes = 7;
    for (let i = 0; i < motes; i++) {
      const f = (p.charge * 1.6 + i / motes + age * 0.9) % 1,
        angle = i * (360 / motes) + f * 50,
        mote = end(hand, angle, 70 * (1 - f) + 6);
      g.lineStyle(2, light, strength * (0.2 + 0.6 * f)).lineBetween(
        mote.x,
        mote.y,
        ...pair(end(mote, angle, 4 + 9 * (1 - f))),
      );
      g.fillStyle(light, strength * (0.3 + 0.7 * f)).fillCircle(
        mote.x,
        mote.y,
        2 + 3 * f,
      );
    }
    g.lineStyle(2, light, 0.4 * strength).strokeCircle(
      hand.x,
      hand.y,
      12 + 30 * (1 - p.charge),
    );
  }
  if (!still) {
    const hit = motion === 'hit' ? elapsed / BURST_SECONDS : 1,
      blocked =
        motion === 'guard'
          ? (elapsed - GUARD_LEAD * durationOf('guard')) / BURST_SECONDS
          : 1;
    if (hit < 1) {
      const out = rise(hit),
        fade = (1 - hit) ** 0.6;
      for (const [angle, length] of SPIKES) {
        const base = end(STRUCK_AT, angle, 5 + 24 * out),
          point = end(base, angle, length * (1 - out * 0.7)),
          half = 7.5 * (1 - hit);
        g.fillStyle(PAPER, fade).fillTriangle(
          ...pair(end(base, angle + 90, half)),
          ...pair(end(base, angle - 90, half)),
          point.x,
          point.y,
        );
        g.lineStyle(1.5, 0x101316, 0.45 * fade).lineBetween(
          base.x,
          base.y,
          point.x,
          point.y,
        );
      }
      g.fillStyle(PAPER, 0.9 * (1 - hit)).fillCircle(
        STRUCK_AT.x,
        STRUCK_AT.y,
        15 * (1 - out),
      );
    }
    if (blocked >= 0 && blocked < 1) {
      const out = rise(blocked);
      for (const [radius, reach] of [
        [12, 22],
        [22, 32],
      ]) {
        g.lineStyle(1 + 4 * (1 - blocked), PAPER, 1 - blocked)
          .beginPath()
          .arc(BLOCKED_AT.x - 8, BLOCKED_AT.y, radius + reach * out, -0.9, 0.9)
          .strokePath();
        g.lineStyle(1.2, 0x101316, 0.4 * (1 - blocked))
          .beginPath()
          .arc(
            BLOCKED_AT.x - 8,
            BLOCKED_AT.y,
            radius + reach * out + 3,
            -0.9,
            0.9,
          )
          .strokePath();
      }
    }
  }
  if (p.glow > 0) {
    g.lineStyle(3, light, p.glow);
    g.beginPath();
    g.moveTo(backHand.x, backHand.y);
    g.lineTo((hand.x + backHand.x) / 2, Math.min(hand.y, backHand.y) - 15);
    g.lineTo(hand.x, hand.y);
    g.strokePath();
    g.fillStyle(accent, p.glow * 0.3).fillCircle(hand.x, hand.y, 17);
  }
}

export const SHOT_SPIN = 28;

/** Return leg in scene units along the caster's facing axis. */
export type ShotReturn = {
  hold: number;
  flights: ReturnType<typeof returnFlight>[];
  to: number;
  palmHeight: number;
  sweep?: {
    origin: Point;
    release: [Point, Point];
  };
};

/** Blades, qi bolts, bullets and ground waves in flight toward their targets. */
export function drawShots(
  g: InkPen,
  motion: Motion,
  hits: number,
  elapsed: number,
  ranges: number[],
  scale: number,
  color: number,
  bounce?: ShotReturn,
) {
  if (!isStrike(motion) || !ranges.length) return;
  const speed = projectileSpeed[motion];
  if (!speed) return;
  const targets = motion === 'burst' ? [Math.max(...ranges)] : ranges;
  const launch =
    motion === 'burst'
      ? { x: 30, y: 0 }
      : motion === 'fire'
        ? { x: 120, y: HIP_HEIGHT + 53 - 72 }
        : { x: 48, y: HIP_HEIGHT - 50 };
  const contacts = contactTimes(motion, hits);
  for (let k = 0; k < contacts.length; k++) {
    const c = contacts[k];
    for (const r of targets) {
      const since = elapsed - c,
        caught = since - r / speed;
      if (
        since < 0 ||
        caught > (bounce ? bounce.hold + bounce.flights[k].duration : 0)
      )
        continue;
      const f = Math.min(1, since / (r / speed));
      let x = launch.x + (r / scale - launch.x) * f,
        y = launch.y,
        direction = 1;
      if (bounce) {
        const at = bounce.palmHeight / scale;
        const out = bounce.flights[k].progress(caught - bounce.hold);
        y += (at - y) * f;
        if (bounce.sweep && caught >= 0) {
          if (caught < bounce.hold) continue;
          const { origin, release } = bounce.sweep;
          const grip = release[k % 2];
          x = ((origin.x - grip.x) * (1 - out) + bounce.to * out) / scale;
          y = ((grip.y - origin.y) / scale) * (1 - out) + launch.y * out;
          direction = -1;
        } else if (caught >= 0) {
          // Draw the same shot throughout the catch and its outward flight.
          const pull = Math.min(1, caught / bounce.hold);
          const curl = Math.sin(Math.PI * pull);
          x +=
            40 * curl -
            52 * pull ** 4 * (1 - out) +
            ((bounce.to - r) * out) / scale;
          y += 30 * curl + (launch.y - at) * out - 22 * Math.sin(Math.PI * out);
          direction = out > 0 ? -1 : 0;
        }
      }
      drawProjectile(
        g,
        motion,
        color,
        x,
        y,
        direction,
        elapsed * SHOT_SPIN + k,
        !!bounce,
        f,
      );
    }
  }
}

export type CarriedShot = {
  motion: Motion;
  color: number;
  phase: number;
  scale: number;
};

/** The catching rig draws the projectile between contact and release so
 * the torso can actually pass in front of the hand on the far arc. */
export function drawCarriedShot(
  g: InkPen,
  shot: CarriedShot,
  hand: Point,
  sinceCatch: number,
  depth: number,
) {
  const rim = g.rimming;
  g.rimming = false;
  drawProjectile(
    g,
    shot.motion,
    shot.color,
    hand.x,
    hand.y,
    0,
    -shot.phase - sinceCatch * SHOT_SPIN,
    true,
    1,
    shot.scale * (1 + 0.1 * depth),
  );
  g.rimming = rim;
}

function drawProjectile(
  g: InkPen,
  motion: Motion,
  color: number,
  x: number,
  y: number,
  direction: number,
  spin: number,
  bounce: boolean,
  f: number,
  size = 1,
) {
  if (motion === 'throw') {
    g.lineStyle(4.5, 0xd8dde2, 1);
    for (let j = 0; j < 4; j++) {
      const a = spin + (j * Math.PI) / 2;
      g.lineBetween(
        x,
        y,
        x + Math.cos(a) * 20 * size,
        y + Math.sin(a) * 20 * size,
      );
    }
    g.fillStyle(0x101316, 1).fillCircle(x, y, 6 * size);
  } else if (motion === 'fire') {
    g.lineStyle(9, 0xffd88a, 0.35).lineBetween(x - 260 * direction, y, x, y);
    g.lineStyle(4, 0xfff3d6, 0.95).lineBetween(x - 180 * direction, y, x, y);
    g.fillStyle(0x2e3136, 1).fillCircle(x, y, 5 * size);
  } else if (motion === 'bolt') {
    g.lineStyle(6, color, 0.35).lineBetween(x - 48 * direction, y, x, y);
    g.fillStyle(color, 0.25).fillCircle(x, y, 24 * size);
    if (bounce) g.fillStyle(INK, 0.85).fillCircle(x, y, 19 * size);
    g.fillStyle(color, 1).fillCircle(x, y, 16 * size);
    if (bounce)
      g.fillStyle(PAPER, 1).fillCircle(x, y, (direction < 0 ? 11 : 7) * size);
  } else {
    const angle = direction < 0 ? Math.PI : 0;
    g.lineStyle(8, color, 1 - f * 0.6);
    g.beginPath();
    g.arc(x - 51 * direction, y - 45, 66, angle - 0.9, angle + 0.9);
    g.strokePath();
    g.lineStyle(4, color, 0.4 * (1 - f)).lineBetween(
      x - 90 * direction,
      y - 2,
      x,
      y - 2,
    );
  }
}
