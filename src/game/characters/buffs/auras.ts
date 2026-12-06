import type Phaser from 'phaser';
import { disc } from '../inkShapes';
import type { ParticleSystem } from './particles';
import { drawBand, drawHex, drawWeaponGlow } from './shapes';
import type { AnchorLookup, Anchors, Aura } from './types';

const RETICLE_DIRS: readonly [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/** Steps any aura particle shedding (safe to run even on non-drawn substeps). */
export function shedAura(
  id: string,
  aura: Aura,
  at: Anchors,
  dt: number,
  still: boolean,
  particles: ParticleSystem,
) {
  if (still) return;
  switch (aura.kind) {
    case 'blessing':
      particles.wisps(
        id,
        at,
        0xb48cff,
        0.35 / Math.max(0.2, aura.strength),
        dt,
      );
      break;
    case 'enrage':
      particles.steam(id, at, dt, aura.stacks);
      break;
    case 'secondWind':
      particles.wisps(
        id,
        at,
        0xffd36e,
        0.28 / Math.max(0.2, aura.strength),
        dt,
        'spark',
      );
      break;
    case 'focus':
      particles.handSparks(id, at, 0xffe7a0, dt);
      break;
    case 'vicious':
      particles.handSparks(id, at, 0xff7a52, dt);
      break;
  }
}

/** Draws persistent vector aura graphics for one aura on one fighter. */
export function drawAura(
  aura: Aura,
  at: Anchors,
  time: number,
  still: boolean,
  back: Phaser.GameObjects.Graphics,
  front: Phaser.GameObjects.Graphics,
  where: AnchorLookup,
) {
  const f = front,
    k = back,
    s = at.scale,
    t = still ? 0 : time;
  switch (aura.kind) {
    case 'ironShirt':
      for (let i = 0; i < Math.min(4, aura.stacks); i++)
        drawBand(
          f,
          at,
          (i + 0.5) / 4,
          0x8995a3,
          0.28 + 0.12 * Math.max(0, Math.sin(t * 2 - i)),
          1,
        );
      break;
    case 'dance':
      for (let i = 0; i < aura.stacks; i++) {
        const a =
            t * (1.6 + 0.35 * aura.stacks) + (i / aura.stacks) * Math.PI * 2,
          x = at.chest.x + Math.cos(a) * 52 * s,
          y = at.hips.y + Math.sin(a) * 16 * s - 20 * s,
          layer = Math.sin(a) < 0 ? k : f;
        layer.fillStyle(0x9a3a55, 0.9);
        disc(layer, x, y, 10 * s, 5 * s);
        layer.fillStyle(0xffb3c6, 0.95);
        disc(layer, x, y, 8 * s, 3.5 * s);
      }
      break;
    case 'blessing':
      if (still) {
        f.fillStyle(0xb48cff, 0.15);
        disc(f, at.chest.x, at.chest.y, 40 * s);
      }
      break;
    case 'enrage': {
      // Anger smoulders under it, redder and wider with every stack.
      const heat = Math.min(1, aura.stacks / 6),
        flicker = still ? 1 : 0.85 + Math.sin(t * 9) * 0.15;
      k.fillStyle(0xd8472f, (0.08 + 0.22 * heat) * flicker);
      k.fillEllipse(
        at.feet.x,
        at.feet.y,
        (70 + 60 * heat) * s,
        (16 + 10 * heat) * s,
      );
      if (still)
        k.lineStyle(3 * s, 0xd8472f, 0.25).strokeEllipse(
          at.feet.x,
          at.feet.y,
          90 * s,
          22 * s,
        );
      break;
    }
    case 'secondWind':
      if (still) {
        f.fillStyle(0xffd36e, 0.14);
        disc(f, at.chest.x, at.chest.y, 40 * s);
      }
      break;
    case 'reticle': {
      const c = at.tip ?? at.hand,
        r = (11 + Math.sin(t * 3) * 1.5) * s;
      f.lineStyle(2 * s, 0xffd27a, 0.85).strokeCircle(c.x, c.y - 26 * s, r);
      for (const [dx, dy] of RETICLE_DIRS)
        f.lineBetween(
          c.x + dx * r * 0.5,
          c.y - 26 * s + dy * r * 0.5,
          c.x + dx * r * 1.5,
          c.y - 26 * s + dy * r * 1.5,
        );
      break;
    }
    case 'aimLine': {
      const to = where(aura.at);
      const from = at.tip ?? at.hand;
      if (!to) break;
      const dx = to.chest.x - from.x,
        dy = to.chest.y - from.y,
        len = Math.hypot(dx, dy),
        dash = 14 * s,
        gap = 10 * s,
        off = still ? 0 : (t * 60 * s) % (dash + gap);
      f.lineStyle(2 * s, 0xff6a4d, 0.4);
      for (let d = off; d < len; d += dash + gap) {
        const a = d / len,
          b = Math.min(1, (d + dash) / len);
        f.lineBetween(
          from.x + dx * a,
          from.y + dy * a,
          from.x + dx * b,
          from.y + dy * b,
        );
      }
      break;
    }
    case 'focus':
      drawWeaponGlow(f, at, 0xffd27a, 0.5 + 0.15 * Math.sin(t * 4), 1);
      break;
    case 'vicious':
      drawWeaponGlow(f, at, 0xe2453a, 0.5 + 0.15 * Math.sin(t * 5), 1);
      break;
    case 'ward':
      for (let i = 0; i < aura.count; i++) {
        const y = at.chest.y + (i - (aura.count - 1) / 2) * 26 * s;
        drawHex(f, at.chest.x + at.facing * 30 * s, y, 11 * s, 0xf2d58a, 0.45);
      }
      break;
  }
}
