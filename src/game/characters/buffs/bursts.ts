import type Phaser from 'phaser';
import { disc } from '../inkShapes';
import { rise, smooth } from '../kinematics';
import type { ParticleSystem } from './particles';
import {
  drawArc,
  drawBand,
  drawFlare,
  drawFloorRing,
  drawGlint,
  drawHex,
  drawWeaponGlow,
} from './shapes';
import {
  bell,
  rand,
  type AnchorLookup,
  type Anchors,
  type Burst,
} from './types';

/** Spawns the burst-start particles and delayed second beats for `b`. */
export function spawnBurst(
  b: Burst,
  at: Anchors,
  now: number,
  where: AnchorLookup,
  particles: ParticleSystem,
) {
  const s = at.scale;
  switch (b.kind) {
    case 'ironShirt':
      particles.dust(at, 0x9a8f80, 10);
      break;
    case 'dance':
      particles.ring(at.chest.x, at.chest.y, s, 18, 0xffb3c6, {
        shape: 'petal',
        size: 7 * s,
        r: 30,
        spin: 7,
        radialRate: 70 * s,
        rise: -10,
        grow: 1.4,
      });
      break;
    case 'blessing':
      for (const id of [b.actor, ...b.targets]) {
        const t = where(id);
        if (t) particles.motes(t, 0xb48cff, 10, -70);
      }
      break;
    case 'enrage':
      for (const side of [-1, 1])
        for (let i = 0; i < 9; i++)
          particles.add({
            x: at.shoulder.x + side * 14 * s,
            y: at.shoulder.y,
            vx: side * rand(20, 60) * s,
            vy: -rand(50, 110) * s,
            color: i % 3 ? 0xd8472f : 0xf28a4a,
            shape: 'puff',
            size: rand(8, 13) * s,
            grow: 2.2,
            alpha: 0.55,
            life: rand(0.7, 1.1),
          });
      break;
    case 'secondWind':
      particles.later(now, 0.6, () => {
        const t = where(b.actor);
        if (t) particles.motes(t, 0xffd36e, 18, -140, 'spark');
      });
      break;
    case 'steady':
      particles.later(now, 0.55, () => {
        const t = where(b.actor);
        if (t)
          particles.add({
            x: t.head.x + t.facing * 12 * s,
            y: t.head.y + 6 * s,
            vx: t.facing * 30 * s,
            vy: -12 * s,
            color: 0xe8eef2,
            shape: 'puff',
            size: 7 * s,
            grow: 2.6,
            alpha: 0.45,
            life: 1.0,
          });
      });
      break;
    case 'mend':
    case 'heal':
      for (const id of b.kind === 'mend' && b.targets.length
        ? b.targets
        : [b.actor]) {
        const t = where(id);
        if (!t) continue;
        for (let i = 0; i < 16; i++)
          particles.add({
            x: t.feet.x,
            y: t.feet.y,
            color: i % 2 ? 0x9fe08a : b.kind === 'heal' ? 0xffe7a0 : 0xc8f0a8,
            shape: b.kind === 'mend' ? 'petal' : 'spark',
            size: rand(3, 5) * t.scale,
            life: rand(0.9, 1.3),
            orbit: {
              cx: t.feet.x,
              cy: t.feet.y,
              r: rand(24, 40) * t.scale,
              angle: rand(0, Math.PI * 2),
              spin: rand(3, 5),
              rate: 0,
              rise: -rand(160, 230) * t.scale,
            },
          });
      }
      break;
    case 'qiVortex':
      for (let i = 0; i < 22; i++)
        particles.add({
          x: at.chest.x,
          y: at.chest.y,
          color: i % 3 ? 0x88c8dc : 0xdff8ff,
          shape: 'dot',
          size: rand(2.5, 4.5) * s,
          life: rand(0.7, 1.0),
          orbit: {
            cx: (at.chest.x + at.hand.x) / 2,
            cy: (at.chest.y + at.hand.y) / 2,
            r: rand(90, 130) * s,
            angle: rand(0, Math.PI * 2),
            spin: rand(5, 8),
            rate: -rand(110, 150) * s,
            rise: 0,
          },
        });
      break;
    case 'shadowSplit':
      for (let i = 0; i < 16; i++)
        particles.add({
          x: at.chest.x + rand(-14, 14) * s,
          y: at.chest.y + rand(-20, 40) * s,
          vx: rand(90, 220) * s,
          vy: rand(-30, 10) * s,
          color: 0x1a1d22,
          shape: 'puff',
          size: rand(9, 15) * s,
          grow: 1.8,
          alpha: 0.55,
          life: rand(0.7, 1.2),
        });
      break;
    case 'vicious': {
      const tip = at.tip ?? at.hand;
      for (let i = 0; i < 14; i++) {
        const u = Math.random();
        particles.add({
          x: at.hand.x + (tip.x - at.hand.x) * u,
          y: at.hand.y + (tip.y - at.hand.y) * u,
          vx: rand(-30, 30) * s,
          vy: -rand(40, 110) * s,
          color: i % 2 ? 0xe2453a : 0xff9a62,
          shape: 'spark',
          size: rand(2.5, 4) * s,
          life: rand(0.5, 0.8),
        });
      }
      break;
    }
    case 'cleanse':
      for (let i = 0; i < 18; i++)
        particles.add({
          x: at.head.x + rand(-10, 10) * s,
          y: at.head.y - 20 * s,
          vx: rand(-110, 110) * s,
          vy: -rand(60, 180) * s,
          gravity: 620 * s,
          color: i % 3 ? 0xcfe6e2 : 0xffffff,
          shape: 'dot',
          size: rand(2.5, 4.5) * s,
          life: rand(0.6, 0.9),
        });
      break;
    default:
      break;
  }
}

/** Draws the vector burst shapes for `b` at normalized progress `u` (0..1). */
export function drawBurst(
  b: Burst,
  at: Anchors,
  u: number,
  back: Phaser.GameObjects.Graphics,
  front: Phaser.GameObjects.Graphics,
  where: AnchorLookup,
) {
  const f = front,
    k = back,
    s = at.scale;
  switch (b.kind) {
    case 'ironShirt': {
      for (let i = 0; i < 4; i++) {
        const show =
          smooth((u - i * 0.12) / 0.2) * (1 - smooth((u - 0.7) / 0.3));
        if (show <= 0) continue;
        drawBand(
          f,
          at,
          (i + 0.5) / 4,
          0x6b7684,
          0.85 * show,
          1 + 0.25 * (1 - show),
        );
      }
      drawFloorRing(k, at.feet, 40 + 90 * rise(u), 0x9fb0c2, 0.6 * (1 - u), s);
      break;
    }
    case 'dance':
      drawFloorRing(k, at.feet, 30 + 70 * rise(u), 0xf2a6b8, 0.5 * (1 - u), s);
      break;
    case 'blessing': {
      const from = at.chest;
      for (const id of b.targets) {
        const t = where(id);
        if (!t || id === b.actor) continue;
        const a = bell(u * 1.2);
        f.lineStyle(4 * s, 0xb48cff, 0.6 * a);
        drawArc(f, from, t.chest, -60 * s, a);
        f.lineStyle(1.5 * s, 0xf0e6ff, 0.9 * a);
        drawArc(f, from, t.chest, -60 * s, a);
        drawFlare(f, t.chest, 0xb48cff, smooth((u - 0.3) / 0.3), s);
      }
      drawFlare(f, at.chest, 0xb48cff, smooth(u / 0.3), s);
      break;
    }
    case 'enrage':
      drawFloorRing(k, at.feet, 40 + 140 * rise(u), 0xd8472f, 0.7 * (1 - u), s);
      break;
    case 'secondWind': {
      const lit = bell((u - 0.3) / 0.7);
      for (let i = 0; i < 4; i++)
        k.fillStyle(0xffd36e, 0.12 * lit).fillRect(
          at.feet.x - (20 + i * 12) * s,
          at.feet.y - 340 * s,
          (40 + i * 24) * s,
          340 * s,
        );
      f.fillStyle(0xfff3c4, 0.35 * lit).fillRect(
        at.feet.x - 8 * s,
        at.feet.y - 340 * s,
        16 * s,
        340 * s,
      );
      const wave = smooth((u - 0.4) / 0.6);
      if (wave > 0)
        drawFloorRing(
          k,
          at.feet,
          30 + 220 * wave,
          0xffd36e,
          0.8 * (1 - wave),
          s,
        );
      break;
    }
    case 'steady': {
      const r = (130 - 120 * rise(u)) * s;
      const fade = 1 - smooth((u - 0.8) / 0.2);
      f.lineStyle(3 * s, 0x15171b, 0.7 * fade);
      f.strokeCircle(at.chest.x, at.chest.y, r);
      f.lineStyle(1.5 * s, 0xffd27a, 0.8 * fade);
      f.strokeCircle(at.chest.x, at.chest.y, r + 3 * s);
      break;
    }
    case 'shield': {
      const target = where(b.targets[0] ?? b.actor) ?? at;
      if (b.targets[0] && b.targets[0] !== b.actor) {
        const a = 1 - smooth((u - 0.5) / 0.5);
        f.lineStyle(3 * s, 0xbfe3ff, 0.7 * a);
        drawArc(f, at.chest, target.chest, -70 * s, Math.min(1, u * 2.5));
      }
      const snap = rise(u / 0.3),
        fade = 1 - smooth((u - 0.6) / 0.4),
        cx = target.chest.x + target.facing * 34 * target.scale,
        cy = target.chest.y + 12 * target.scale;
      f.fillStyle(0xbfe3ff, 0.35 * snap * fade);
      disc(f, cx, cy, 11 * target.scale, 55 * target.scale * snap);
      f.lineStyle(3 * target.scale, 0xe8f6ff, 0.9 * snap * fade).strokeEllipse(
        cx,
        cy,
        22 * target.scale,
        110 * target.scale * snap,
      );
      f.lineStyle(2 * target.scale, 0xbfe3ff, 0.6 * (1 - u)).strokeEllipse(
        cx,
        cy,
        (22 + 50 * u) * target.scale,
        (110 + 60 * u) * target.scale,
      );
      break;
    }
    case 'stillWater':
      for (let i = 0; i < 3; i++) {
        const w = smooth((u - i * 0.2) / 0.6);
        if (w > 0 && w < 1)
          drawFloorRing(
            k,
            at.feet,
            30 + 150 * w,
            0xf2fbff,
            0.95 * (1 - w),
            s * 1.4,
          );
      }
      break;
    case 'mend':
    case 'heal': {
      const id = b.kind === 'mend' && b.targets.length ? b.targets[0] : b.actor,
        t = where(id) ?? at;
      drawFloorRing(
        k,
        t.feet,
        30 + 50 * rise(u),
        b.kind === 'heal' ? 0xffe7a0 : 0x9fe08a,
        0.5 * (1 - u),
        s,
      );
      break;
    }
    case 'qiVortex': {
      const done = smooth((u - 0.7) / 0.15) * (1 - smooth((u - 0.85) / 0.15));
      if (done > 0) {
        f.fillStyle(0xdff8ff, 0.5 * done);
        disc(f, at.hand.x, at.hand.y, 30 * s);
      }
      f.lineStyle(2 * s, 0x88c8dc, 0.6 * (1 - u)).strokeCircle(
        (at.chest.x + at.hand.x) / 2,
        (at.chest.y + at.hand.y) / 2,
        (130 - 110 * u) * s,
      );
      break;
    }
    case 'focus': {
      const tip = at.tip ?? at.hand;
      f.lineStyle(3 * s, 0xffd27a, 0.85 * (1 - smooth((u - 0.75) / 0.25)));
      f.strokeCircle(tip.x, tip.y, (100 - 92 * rise(u)) * s);
      drawGlint(
        f,
        tip,
        smooth((u - 0.65) / 0.15) * (1 - smooth((u - 0.85) / 0.15)),
        s,
      );
      break;
    }
    case 'shadowSplit':
      drawFloorRing(k, at.feet, 30 + 80 * rise(u), 0x30343b, 0.6 * (1 - u), s);
      break;
    case 'vicious': {
      drawFlare(f, at.chest, 0xe2453a, smooth(u / 0.6), s * 1.6);
      const tall = at.feet.y - at.head.y + 40 * s;
      f.lineStyle(4 * s, 0xe2453a, 0.7 * bell(u)).strokeEllipse(
        at.chest.x,
        (at.head.y + at.feet.y) / 2,
        (70 + 20 * u) * s,
        tall + 20 * u * s,
      );
      drawWeaponGlow(f, at, 0xe2453a, 0.9 * bell(u), 1.4);
      break;
    }
    case 'ward':
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2,
          r = (30 + 50 * rise(u)) * s;
        drawHex(
          f,
          at.chest.x + Math.cos(a) * r,
          at.chest.y + Math.sin(a) * r * 1.3,
          12 * s,
          0xf2d58a,
          0.8 * (1 - u),
        );
      }
      break;
    case 'cleanse':
      drawFloorRing(k, at.feet, 30 + 110 * rise(u), 0xcfe6e2, 0.7 * (1 - u), s);
      f.lineStyle(4 * s, 0xcfe6e2, 0.6 * (1 - u)).strokeCircle(
        at.chest.x,
        at.chest.y,
        (40 + 80 * u) * s,
      );
      break;
    case 'accelerate':
      for (let i = 0; i < 10; i++) {
        const y = at.head.y - 10 * s + i * 22 * s,
          len = (110 + 60 * Math.sin(i * 7)) * s * rise(u / 0.4),
          fade = 1 - smooth((u - 0.5) / 0.5),
          x0 = at.chest.x - at.facing * (24 + 14 * Math.sin(i * 3)) * s;
        f.lineStyle((3 + (i % 3)) * s, 0xf2f6ff, 0.85 * fade).lineBetween(
          x0,
          y,
          x0 - at.facing * len,
          y,
        );
      }
      drawFloorRing(k, at.feet, 30 + 120 * rise(u), 0xf2f6ff, 0.8 * (1 - u), s);
      break;
  }
}
