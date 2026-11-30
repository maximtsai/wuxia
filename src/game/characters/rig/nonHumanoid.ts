import { HIP_HEIGHT } from '../poses/gaits';
import { type RigPose } from '../poses/stances';
import type { InkPen } from './pen';

/** A floating paper lantern with a flame inside; sinks to the floor on defeat. */
export function drawWisp(
  g: InkPen,
  p: RigPose,
  age: number,
  dead: boolean,
  cloth: number,
  light: number,
) {
  const bob = dead ? 0 : Math.sin(age * 2.2) * 6;
  const x = p.x,
    y = HIP_HEIGHT - 25 + bob + p.y;
  const flicker = 0.85 + Math.sin(age * 9) * 0.15;
  g.fillStyle(light, 0.16 * flicker).fillCircle(x, y, 52);
  g.fillStyle(cloth, 0.9).fillEllipse(x, y, 54, 66);
  g.lineStyle(2, 0x3a2a18, 0.5);
  for (const dy of [-18, 0, 18]) g.lineBetween(x - 25, y + dy, x + 25, y + dy);
  g.fillStyle(light, flicker).fillTriangle(
    x - 10,
    y + 8,
    x + 10,
    y + 8,
    x + Math.sin(age * 6) * 4,
    y - 18,
  );
  g.fillStyle(light, flicker).fillCircle(x, y + 9, 10);
  g.fillStyle(0x101316, 1)
    .fillRect(x - 14, y - 37, 28, 6)
    .fillRect(x - 12, y + 31, 24, 5)
    .fillCircle(x + 8, y - 4, 3)
    .fillCircle(x + 16, y - 4, 3);
}

/** A low, segmented crawler: body, scuttling legs, head and fangs. */
export function drawCrawler(
  g: InkPen,
  p: RigPose,
  age: number,
  moving: boolean,
  cloth: number,
  light: number,
) {
  const black = 0x101316,
    pace = moving ? 1 : 0.25,
    k = 1.7,
    base = (-34 + Math.min(p.y, 44) * 0.3) * k * 0.6;
  for (let i = 0; i < 5; i++) {
    const arch = Math.sin(((i + 0.5) / 5) * Math.PI) * 10 * k,
      x = p.x + (36 - i * 22) * k,
      y = base - arch + Math.sin(age * 8 + i) * 2 * pace,
      r = (17 - i * 1.8) * k;
    for (const side of [-1, 1]) {
      const swing = Math.sin(age * 12 + i * 1.3 + side) * 6 * k * pace,
        knee = { x: x + side * 14 * k + swing * 0.5, y: y - 6 * k };
      g.lineStyle(3.5, black, 1)
        .lineBetween(x, y, knee.x, knee.y)
        .lineBetween(knee.x, knee.y, x + side * 9 * k + swing, -2);
    }
    g.fillStyle(black, 1).fillCircle(x, y, r);
    g.fillStyle(cloth, 1).fillEllipse(x, y - r * 0.4, r * 1.1, r * 0.7);
    g.fillStyle(light, 0.8).fillCircle(x, y - r * 0.55, r * 0.16);
  }
  const hx = p.x + 62 * k,
    hy = base - 6 * k;
  g.fillStyle(black, 1).fillCircle(hx, hy, 15 * k);
  g.lineStyle(4, light, 1)
    .lineBetween(hx + 10 * k, hy + 4 * k, hx + 22 * k, hy + 13 * k)
    .lineBetween(hx + 7 * k, hy + 8 * k, hx + 15 * k, hy + 19 * k);
  g.fillStyle(light, 1)
    .fillCircle(hx + 5 * k, hy - 4 * k, 3 * k)
    .fillCircle(hx + 11 * k, hy - 2 * k, 3 * k);
}
