import type { EnemyLook } from '../../../content/enemies';
import { smooth, type Point } from '../kinematics';
import type { Motion, RigPose } from '../poses/stances';
import { contactTimes, isStrike } from '../strikes/timing';
import { end, pair, polygon, WEAPON_REACH, type InkPen } from './pen';

/** Dark iron for butt caps and sockets. */
const IRON = 0x4f5860;

/**
 * How much larger a held weapon draws right now: up to 30% while a blow is
 * being made, growing over its first moments and easing back as it recovers.
 */
function weaponGrowth(motion: Motion, elapsed: number, duration: number) {
  if (!isStrike(motion)) return 1;
  return (
    1 +
    0.3 *
      smooth(elapsed / 0.2) *
      (1 - smooth((elapsed - (duration - 0.35)) / 0.35))
  );
}

export interface WeaponDrawContext {
  g: InkPen;
  p: RigPose;
  hand: Point;
  backHand: Point;
  accent: number;
  light: number;
  look: EnemyLook | null;
  weapon: string;
  armed: boolean;
  motion: Motion;
  elapsed: number;
  duration: number;
  still: boolean;
  onMuzzleSmoke: (tip: Point) => void;
}

/** Draws a drinking bottle or held combat weapon; returns `{ tip, reach }` for smears & anchors. */
export function drawHeldWeapon(ctx: WeaponDrawContext): {
  tip?: Point;
  reach: number;
} {
  const { g, p, hand, accent, light, look, weapon, armed } = ctx;
  if (p.bottle) {
    g.fillStyle(accent).fillRoundedRect(hand.x - 6, hand.y - 10, 12, 18, 3);
    g.fillStyle(0xf5e7cc).fillRect(hand.x - 3, hand.y - 14, 6, 5);
    return { reach: 0 };
  }
  const kind = look?.weapon ?? (weapon === 'none' ? 'none' : 'blade');
  const held = look?.weapon ? true : armed;
  if (!held || kind === 'none' || p.palm) return { reach: 0 };

  const dir = p.wrist + p.arms.near.upper + p.arms.near.lower;
  const k = weaponGrowth(ctx.motion, ctx.elapsed, ctx.duration),
    w = 1 + (k - 1) * 0.6;
  const reach = WEAPON_REACH[kind] * k;
  const stroke = (a: Point, b: Point, width: number, color: number) =>
    g.capsule(a.x, a.y, b.x, b.y, width, color);

  let tip: Point;
  if (kind === 'blade') {
    tip = end(hand, dir, 65 * k);
    stroke(hand, tip, 5 * w, accent);
  } else if (kind === 'spear' && look?.shield) {
    // A shield-bearer's spear: a thick shaft carried well behind the hand to
    // balance it, shod with iron, and a broad head on an iron socket. Behind
    // a tall shield the point reaches exactly as far as a light spear's; a
    // captain's (an item shield) is a size larger all round.
    const big = look.shield === 'tower' ? 1 : 1.25,
      s = k * big,
      ws = w * (look.shield === 'tower' ? 1 : 1.3);
    tip = end(hand, dir, 103 * s);
    const butt = end(hand, dir + 180, 56 * s),
      point = end(hand, dir, 124 * s);
    stroke(butt, end(hand, dir, 100 * s), 6.5 * ws, 0x6b4a2b);
    g.fillStyle(IRON, 1).fillCircle(butt.x, butt.y, 4.5 * ws);
    stroke(end(hand, dir, 95 * s), end(hand, dir, 103 * s), 9 * ws, IRON);
    g.fillStyle(light, 1).fillPoints(
      polygon([
        point,
        end(end(hand, dir, 109 * s), dir + 90, 8 * ws),
        end(tip, dir + 90, 4 * ws),
        end(tip, dir - 90, 4 * ws),
        end(end(hand, dir, 109 * s), dir - 90, 8 * ws),
      ]),
      true,
    );
  } else if (kind === 'spear') {
    tip = end(hand, dir, 105 * k);
    stroke(end(hand, dir + 180, 30 * k), tip, 4 * w, 0x7b5b38);
    const point = end(hand, dir, 124 * k);
    g.fillStyle(light, 1).fillTriangle(
      point.x,
      point.y,
      ...pair(end(tip, dir + 90, 6 * w)),
      ...pair(end(tip, dir - 90, 6 * w)),
    );
  } else if (kind === 'staff') {
    tip = end(hand, dir, 78 * k);
    stroke(end(hand, dir + 180, 42 * k), tip, 6 * w, 0x6b4a2b);
    g.fillStyle(light, 1).fillCircle(tip.x, tip.y, 6 * w);
  } else if (kind === 'gun') {
    tip = end(hand, dir, 108 * k);
    stroke(
      end(hand, dir + 180, 28 * k),
      end(hand, dir, 10 * k),
      14 * w,
      0x4a3322,
    );
    const back = end(hand, dir + 180, 2);
    g.fillStyle(0x3b3631, 1).fillPoints(
      polygon([
        end(back, dir + 90, 5.5 * w),
        end(tip, dir + 90, 5.5 * w),
        end(tip, dir - 90, 5.5 * w),
        end(back, dir - 90, 5.5 * w),
      ]),
      true,
    );
    const fireAt = contactTimes('fire', 1)[0];
    const lit =
      ctx.motion === 'fire' && !ctx.still
        ? Math.min(1, ctx.elapsed / fireAt)
        : 0;
    const cord = end(hand, dir, 4);
    if (lit > 0 && lit < 1)
      g.fillStyle(0xffc46a, 0.35 * lit).fillCircle(
        cord.x,
        cord.y,
        6 + 10 * lit,
      );
    g.fillStyle(0xe0603a, 1).fillCircle(cord.x, cord.y, 3 + 2 * lit);
    if (ctx.motion === 'fire' && !ctx.still) {
      const since = ctx.elapsed - fireAt;
      if (since >= 0 && since < 0.12) {
        const size = 44 * (1 - since / 0.12) + 10;
        g.fillStyle(0xffe9a8, 1)
          .fillTriangle(
            ...pair(end(tip, dir, size * 1.6)),
            ...pair(end(tip, dir + 90, size * 0.45)),
            ...pair(end(tip, dir - 90, size * 0.45)),
          )
          .fillCircle(tip.x, tip.y, size * 0.5);
      }
      ctx.onMuzzleSmoke(tip);
    }
  } else if (kind === 'club') {
    // A knotted club: a thick haft swelling to a studded head.
    tip = end(hand, dir, 60 * k);
    stroke(end(hand, dir + 180, 9 * k), tip, 9 * w, 0x5b4029);
    const swell = end(hand, dir, 47 * k);
    g.fillStyle(0x6b4a2f, 1)
      .fillCircle(swell.x, swell.y, 10.5 * w)
      .fillCircle(tip.x, tip.y, 13.5 * w);
    g.fillStyle(light, 1);
    for (const [out, side] of [
      [64, 7],
      [55, -9],
      [69, -4],
    ]) {
      const stud = end(end(hand, dir, out * k), dir + 90, side * w);
      g.fillCircle(stud.x, stud.y, 2.6 * w);
    }
  } else if (kind === 'shortsword') {
    // A short, broad sword: a wrapped grip, a crossguard, and a blade that
    // narrows to a point.
    tip = end(hand, dir, 52 * k);
    const guard = end(hand, dir, 9 * k),
      shoulder = end(hand, dir, 41 * k),
      butt = end(hand, dir + 180, 9 * k),
      half = 4.4 * w;
    stroke(butt, guard, 5 * w, 0x5b4029);
    g.fillStyle(0xd9dde0, 1).fillPoints(
      polygon([
        end(guard, dir + 90, half),
        end(shoulder, dir + 90, half),
        tip,
        end(shoulder, dir - 90, half),
        end(guard, dir - 90, half),
      ]),
      true,
    );
    stroke(
      end(guard, dir + 90, 9 * w),
      end(guard, dir - 90, 9 * w),
      4 * w,
      light,
    );
    g.fillStyle(light, 1).fillCircle(butt.x, butt.y, 3.4 * w);
  } else if (kind === 'brush') {
    // A giant ink brush carried as a staff: a long handle, a bronze ferrule
    // and a head of bristles coming to a point that glows with ink fire.
    tip = end(hand, dir, 86 * k);
    const ferrule = end(hand, dir, 58 * k);
    stroke(end(hand, dir + 180, 116 * k), ferrule, 6 * w, 0x6b4a2b);
    stroke(ferrule, end(hand, dir, 62 * k), 9 * w, 0xc9973f);
    const root = end(hand, dir, 64 * k);
    g.fillStyle(0x1b1d2f, 1)
      .fillCircle(root.x, root.y, 8.5 * w)
      .fillTriangle(
        ...pair(end(root, dir + 90, 8.5 * w)),
        ...pair(end(root, dir - 90, 8.5 * w)),
        tip.x,
        tip.y,
      );
    g.fillStyle(light, 1).fillCircle(tip.x, tip.y, 4 * w);
  } else {
    // Knives: this one; the other is in the back hand (drawOffHandWeapon).
    tip = end(hand, dir, 30 * k);
    stroke(hand, tip, 4 * w, light);
  }
  return { tip, reach };
}

/**
 * The second of a pair of knives, in the back hand: drawn before the back
 * arm, so it sits under that arm and, with it, behind the body.
 */
export function drawOffHandWeapon(ctx: WeaponDrawContext) {
  const { g, p, backHand, look, light } = ctx;
  if (p.bottle || p.palm || look?.weapon !== 'knives') return;
  const k = weaponGrowth(ctx.motion, ctx.elapsed, ctx.duration),
    w = 1 + (k - 1) * 0.6,
    point = end(
      backHand,
      p.wrist + p.arms.far.upper + p.arms.far.lower,
      26 * k,
    );
  g.capsule(backHand.x, backHand.y, point.x, point.y, 4 * w, light);
}
