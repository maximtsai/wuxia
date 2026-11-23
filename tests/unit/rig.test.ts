import { describe, expect, it } from 'vitest';
import { bar, capsule, disc, sides } from '../../src/game/characters/inkShapes';
import { solveLeg } from '../../src/game/characters/kinematics';
import { npcPresentation } from '../../src/game/characters/npcPresentation';
import { ladleArm } from '../../src/game/characters/outfitMotion';

describe('cheap ink shapes', () => {
  const collect = () => {
    const triangles: number[][] = [];
    return {
      triangles,
      fillTriangle: (...t: number[]) => void triangles.push(t),
    };
  };
  const area = (t: number[]) =>
    Math.abs((t[2] - t[0]) * (t[5] - t[1]) - (t[4] - t[0]) * (t[3] - t[1])) / 2;
  it('draw a circle as a fan of triangles that fills it', () => {
    for (const radius of [3, 7, 9.6, 21, 40]) {
      const g = collect();
      disc(g, 10, -20, radius);
      const n = sides(radius);
      expect(g.triangles).toHaveLength(n - 2);
      // Every corner lies on the circle, and little of its area is lost.
      for (const t of g.triangles)
        for (let i = 0; i < 6; i += 2)
          expect(Math.hypot(t[i] - 10, t[i + 1] + 20)).toBeCloseTo(radius, 4);
      const filled = g.triangles.reduce((sum, t) => sum + area(t), 0);
      expect(filled / (Math.PI * radius * radius)).toBeGreaterThan(0.9);
      // The flat edges stay within a quarter pixel of the curve.
      expect(radius * (1 - Math.cos(Math.PI / n))).toBeLessThan(0.25);
    }
  });
  it('draw a limb as one round-ended shape, in far fewer triangles', () => {
    for (const width of [5, 14, 16, 21]) {
      const g = collect(),
        apart = collect();
      capsule(g, 10, 20, 70, -60, width);
      bar(apart, 10, 20, 70, -60, width);
      disc(apart, 10, 20, width / 2);
      disc(apart, 70, -60, width / 2);
      // At least three in ten fewer than a bar and two circles.
      expect(g.triangles.length).toBeLessThanOrEqual(
        apart.triangles.length * 0.7,
      );
      // It covers the bar and both half circles, and nothing beyond them.
      const r = width / 2,
        length = Math.hypot(60, 80),
        whole = length * width + Math.PI * r * r,
        filled = g.triangles.reduce((sum, t) => sum + area(t), 0);
      expect(filled / whole).toBeGreaterThan(0.97);
      expect(filled / whole).toBeLessThanOrEqual(1.0001);
      for (const t of g.triangles)
        for (let i = 0; i < 6; i += 2) {
          // Distance from the corner to the limb's centre line.
          const along = Math.max(
              0,
              Math.min(
                1,
                ((t[i] - 10) * 60 + (t[i + 1] - 20) * -80) / length ** 2,
              ),
            ),
            away = Math.hypot(
              t[i] - (10 + 60 * along),
              t[i + 1] - (20 - 80 * along),
            );
          expect(away).toBeCloseTo(r, 4);
        }
    }
  });
});

describe('how dressed characters move', () => {
  it('hangs the cook’s ladle at his side, then swings it up and out', () => {
    const down = ladleArm(0),
      up = ladleArm(1);
    // Down: the hand is below the elbow and the ladle below the hand.
    expect(down.hand.y).toBeGreaterThan(down.elbow.y);
    expect(down.bowl.y).toBeGreaterThan(down.hand.y + 30);
    // Up: the hand is back at shoulder height with the ladle above it.
    expect(Math.abs(up.hand.y)).toBeLessThan(3);
    expect(up.bowl.y).toBeLessThan(up.hand.y - 30);
    // It swings round the outside, never across his body.
    for (let a = 0; a <= 1; a += 0.1) {
      const arm = ladleArm(a);
      expect(arm.hand.x, `hand at ${a}`).toBeGreaterThan(10);
      expect(arm.bowl.x, `ladle at ${a}`).toBeGreaterThan(10);
    }
  });
});

describe('outfits', () => {
  it('are worn only by characters who face the viewer', () => {
    const dressed = Object.entries(npcPresentation).filter(([, p]) => p.outfit);
    expect(dressed.length).toBeGreaterThan(0);
    for (const [id, p] of dressed) {
      // An outfit is drawn only facing the viewer, all but the smith's,
      // which is worn side-on at his anvil.
      expect(p.front ?? false, id).toBe(p.outfit!.kind !== 'smith');
    }
  });
});

describe('rig leg placement', () => {
  it('reaches supported foot targets without reversing the knee', () => {
    for (const [x, y] of [
      [20, 102],
      [-20, 102],
      [30, 70],
      [-10, 60],
    ]) {
      const { thigh, shin } = solveLeg(x, y, 54, 54);
      const a = (thigh * Math.PI) / 180,
        b = ((thigh + shin) * Math.PI) / 180;
      expect(-54 * Math.sin(a) - 54 * Math.sin(b)).toBeCloseTo(x);
      expect(54 * Math.cos(a) + 54 * Math.cos(b)).toBeCloseTo(y);
      expect(shin).toBeGreaterThanOrEqual(0);
    }
  });
  it('keeps unreachable and coincident targets finite', () => {
    for (const [x, y] of [
      [0, 0],
      [1000, 1000],
      [0, -1000],
    ]) {
      const angles = solveLeg(x, y, 54, 54);
      expect(Number.isFinite(angles.thigh)).toBe(true);
      expect(Number.isFinite(angles.shin)).toBe(true);
    }
  });
});
