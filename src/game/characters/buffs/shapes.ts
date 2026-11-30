import type Phaser from 'phaser';
import { disc } from '../inkShapes';
import type { Point } from '../kinematics';
import type { Anchors } from './types';

const UNIT_HEX = Array.from({ length: 6 }, (_, i) => ({
  x: Math.cos((i / 6) * Math.PI * 2),
  y: Math.sin((i / 6) * Math.PI * 2),
}));

/** A band across the torso, `along` of the way from shoulders to hips. */
export function drawBand(
  g: Phaser.GameObjects.Graphics,
  at: Anchors,
  along: number,
  color: number,
  alpha: number,
  wide: number,
) {
  const s = at.scale,
    x = at.shoulder.x + (at.hips.x - at.shoulder.x) * along,
    y = at.shoulder.y + (at.hips.y - at.shoulder.y) * along,
    w = 40 * s * wide,
    h = 9 * s;
  g.fillStyle(color, alpha).fillRoundedRect(x - w / 2, y - h / 2, w, h, 3 * s);
  g.fillStyle(0xdfe7ee, alpha * 0.8).fillRect(
    x - w / 2 + 3 * s,
    y - h / 2 + 1 * s,
    w - 6 * s,
    1.6 * s,
  );
}

/** A flat ring on the floor around `at`. */
export function drawFloorRing(
  g: Phaser.GameObjects.Graphics,
  at: Point,
  r: number,
  color: number,
  alpha: number,
  s: number,
) {
  if (alpha <= 0) return;
  g.lineStyle(4 * s, color, alpha).strokeEllipse(
    at.x,
    at.y,
    r * 2 * s,
    r * 0.5 * s,
  );
}

/** A bright swelling disc at a point. */
export function drawFlare(
  g: Phaser.GameObjects.Graphics,
  at: Point,
  color: number,
  u: number,
  s: number,
) {
  if (u <= 0 || u >= 1) return;
  g.fillStyle(color, 0.45 * (1 - u));
  disc(g, at.x, at.y, (20 + 50 * u) * s);
  g.lineStyle(3 * s, color, 0.8 * (1 - u)).strokeCircle(
    at.x,
    at.y,
    (20 + 70 * u) * s,
  );
}

/** A four-point star. */
export function drawGlint(
  g: Phaser.GameObjects.Graphics,
  at: Point,
  u: number,
  s: number,
) {
  if (u <= 0) return;
  const r = 18 * u * s;
  g.fillStyle(0xfff6d8, u)
    .fillTriangle(at.x - r, at.y, at.x + r, at.y, at.x, at.y - r * 0.18)
    .fillTriangle(at.x - r, at.y, at.x + r, at.y, at.x, at.y + r * 0.18)
    .fillTriangle(at.x, at.y - r, at.x, at.y + r, at.x - r * 0.18, at.y)
    .fillTriangle(at.x, at.y - r, at.x, at.y + r, at.x + r * 0.18, at.y);
}

/** A hexagon plate using precomputed unit vertices. */
export function drawHex(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  r: number,
  color: number,
  alpha: number,
) {
  if (alpha <= 0) return;
  const pts = [
    { x: x + UNIT_HEX[0].x * r, y: y + UNIT_HEX[0].y * r },
    { x: x + UNIT_HEX[1].x * r, y: y + UNIT_HEX[1].y * r },
    { x: x + UNIT_HEX[2].x * r, y: y + UNIT_HEX[2].y * r },
    { x: x + UNIT_HEX[3].x * r, y: y + UNIT_HEX[3].y * r },
    { x: x + UNIT_HEX[4].x * r, y: y + UNIT_HEX[4].y * r },
    { x: x + UNIT_HEX[5].x * r, y: y + UNIT_HEX[5].y * r },
  ];
  g.fillStyle(color, alpha * 0.5).fillPoints(
    pts as Phaser.Math.Vector2[],
    true,
  );
  g.lineStyle(1.5, 0xfff3c4, alpha).strokePoints(
    pts as Phaser.Math.Vector2[],
    true,
  );
}

/** A glow along the held weapon, or around the hand without one. */
export function drawWeaponGlow(
  g: Phaser.GameObjects.Graphics,
  at: Anchors,
  color: number,
  alpha: number,
  width: number,
) {
  const s = at.scale;
  if (alpha <= 0) return;
  if (!at.tip) {
    // No weapon in hand between blows: the fist itself burns.
    g.fillStyle(color, alpha * 0.35);
    disc(g, at.hand.x, at.hand.y, 24 * s * width);
    g.fillStyle(color, alpha * 0.8);
    disc(g, at.hand.x, at.hand.y, 11 * s * width);
    g.fillStyle(0xffffff, alpha * 0.5);
    disc(g, at.hand.x, at.hand.y, 5 * s * width);
    return;
  }
  g.lineStyle(12 * s * width, color, alpha * 0.35).lineBetween(
    at.hand.x,
    at.hand.y,
    at.tip.x,
    at.tip.y,
  );
  g.lineStyle(5 * s * width, color, alpha).lineBetween(
    at.hand.x,
    at.hand.y,
    at.tip.x,
    at.tip.y,
  );
}

/** A curved line from `a` to `b`, bowed by `bow`, drawn `u` of the way. */
export function drawArc(
  g: Phaser.GameObjects.Graphics,
  a: Point,
  b: Point,
  bow: number,
  u: number,
) {
  const steps = 16,
    cx = (a.x + b.x) / 2,
    cy = (a.y + b.y) / 2 + bow;
  g.beginPath();
  g.moveTo(a.x, a.y);
  const limit = steps * Math.min(1, u);
  for (let i = 1; i <= limit; i++) {
    const t = i / steps,
      m = 1 - t;
    g.lineTo(
      m * m * a.x + 2 * m * t * cx + t * t * b.x,
      m * m * a.y + 2 * m * t * cy + t * t * b.y,
    );
  }
  g.strokePath();
}
