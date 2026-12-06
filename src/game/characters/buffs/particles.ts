import type Phaser from 'phaser';
import { disc } from '../inkShapes';
import { smooth } from '../kinematics';
import { rand, type Anchors } from './types';

export type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Downward pull, in pixels per second squared. */
  gravity: number;
  age: number;
  life: number;
  size: number;
  /** Swells (or shrinks) by this factor over its life. */
  grow: number;
  color: number;
  alpha: number;
  shape: 'dot' | 'petal' | 'puff' | 'spark';
  /** Circling a point instead of flying straight. */
  orbit?: {
    cx: number;
    cy: number;
    r: number;
    angle: number;
    spin: number;
    rate: number;
    rise: number;
  };
};

/** Particle emitter, delayed-beat scheduler, and triangle-batch renderer for buff FX. */
export class ParticleSystem {
  private particles: Particle[] = [];
  private pending: { at: number; run: () => void }[] = [];
  /** Seconds until each lingering aura next sheds a particle, by key. */
  private shed = new Map<string, number>();

  get active() {
    return this.particles.length > 0 || this.pending.length > 0;
  }

  clear() {
    this.particles.length = 0;
    this.pending.length = 0;
    this.shed.clear();
  }

  clearMotion() {
    this.particles.length = 0;
    this.pending.length = 0;
  }

  add(p: Partial<Particle> & Pick<Particle, 'x' | 'y' | 'color'>) {
    this.particles.push({
      vx: 0,
      vy: 0,
      gravity: 0,
      age: 0,
      life: 1,
      size: 4,
      grow: 1,
      alpha: 0.9,
      shape: 'dot',
      ...p,
    });
  }

  /** Runs `run` at `time + delay`, for a burst's second beat. */
  later(now: number, delay: number, run: () => void) {
    this.pending.push({ at: now + delay, run });
  }

  /** Spawns an orbiting ring of particles around `(cx, cy)`. */
  ring(
    cx: number,
    cy: number,
    scale: number,
    n: number,
    color: number,
    opts: {
      shape?: Particle['shape'];
      size?: number;
      grow?: number;
      r?: number;
      spin?: number;
      radialRate?: number;
      rise?: number;
    } = {},
  ) {
    for (let i = 0; i < n; i++)
      this.add({
        x: cx,
        y: cy,
        color,
        life: rand(0.8, 1.3),
        size: opts.size ?? rand(3, 5) * scale,
        shape: opts.shape ?? 'dot',
        grow: opts.grow ?? 1,
        orbit: {
          cx,
          cy,
          r: (opts.r ?? 60) * scale * rand(0.8, 1.2),
          angle: (i / n) * Math.PI * 2,
          spin: opts.spin ?? 4,
          rate: opts.radialRate ?? 0,
          rise: (opts.rise ?? 0) * scale,
        },
      });
  }

  /** A puff of dust kicked out at the feet. */
  dust(at: Anchors, color: number, n: number) {
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1;
      this.add({
        x: at.feet.x + side * rand(5, 25) * at.scale,
        y: at.feet.y - rand(0, 6) * at.scale,
        vx: side * rand(40, 120) * at.scale,
        vy: -rand(10, 40) * at.scale,
        color,
        shape: 'puff',
        size: rand(6, 10) * at.scale,
        grow: 1.8,
        alpha: 0.45,
        life: rand(0.5, 0.8),
      });
    }
  }

  /** Motes rising off a fighter. */
  motes(
    at: Anchors,
    color: number,
    n: number,
    speed: number,
    shape: Particle['shape'] = 'dot',
  ) {
    for (let i = 0; i < n; i++)
      this.add({
        x: at.chest.x + rand(-30, 30) * at.scale,
        y: at.chest.y + rand(-30, 60) * at.scale,
        vx: rand(-15, 15) * at.scale,
        vy: speed * rand(0.6, 1.2) * at.scale,
        color,
        shape,
        size: rand(2.5, 4.5) * at.scale,
        life: rand(0.8, 1.3),
      });
  }

  /** A lingering aura shedding the odd mote, every `every` seconds or so. */
  wisps(
    id: string,
    at: Anchors,
    color: number,
    every: number,
    dt: number,
    shape: Particle['shape'] = 'dot',
  ) {
    const key = `${id}:${color}`,
      left = (this.shed.get(key) ?? 0) - dt;
    if (left > 0) {
      this.shed.set(key, left);
      return;
    }
    this.shed.set(key, every * rand(0.6, 1.4));
    this.motes(at, color, 1, -60, shape);
  }

  /** A spark rising off the hand or blade now and then. */
  handSparks(id: string, at: Anchors, color: number, dt: number) {
    const key = `${id}:hand:${color}`,
      left = (this.shed.get(key) ?? 0) - dt;
    if (left > 0) {
      this.shed.set(key, left);
      return;
    }
    this.shed.set(key, rand(0.12, 0.25));
    const from = at.tip ?? at.hand,
      u = at.tip ? Math.random() : 0;
    this.add({
      x: at.hand.x + (from.x - at.hand.x) * u + rand(-5, 5) * at.scale,
      y: at.hand.y + (from.y - at.hand.y) * u,
      vx: rand(-15, 15) * at.scale,
      vy: -rand(40, 80) * at.scale,
      color,
      shape: 'spark',
      size: rand(2, 3.2) * at.scale,
      life: rand(0.4, 0.7),
    });
  }

  /** Red steam venting from the shoulders now and then. */
  /** Red steam off the shoulders; more of it, and bigger, the angrier it is. */
  steam(id: string, at: Anchors, dt: number, stacks = 1) {
    const key = `${id}:steam`,
      left = (this.shed.get(key) ?? 0) - dt;
    if (left > 0) {
      this.shed.set(key, left);
      return;
    }
    const heat = Math.min(1, stacks / 6);
    this.shed.set(key, rand(0.25, 0.5) * (1 - 0.7 * heat));
    const side = Math.random() < 0.5 ? -1 : 1;
    this.add({
      x: at.shoulder.x + side * 14 * at.scale,
      y: at.shoulder.y,
      vx: side * rand(10, 30) * at.scale,
      vy: -rand(40, 70) * at.scale,
      color: 0xd8472f,
      shape: 'puff',
      size: rand(6, 9) * (1 + heat * 0.6) * at.scale,
      grow: 2,
      alpha: 0.3 + heat * 0.25,
      life: rand(0.7, 1.0),
    });
  }

  step(now: number, dt: number) {
    if (this.pending.length) {
      const due: (() => void)[] = [];
      let write = 0;
      for (let i = 0; i < this.pending.length; i++) {
        const item = this.pending[i];
        if (item.at <= now) due.push(item.run);
        else this.pending[write++] = item;
      }
      this.pending.length = write;
      for (const run of due) run();
    }
    if (!this.particles.length) return;
    let write = 0;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) continue;
      if (p.orbit) {
        const o = p.orbit;
        o.angle += o.spin * dt;
        o.r = Math.max(0, o.r + o.rate * dt);
        o.cy += o.rise * dt;
        p.x = o.cx + Math.cos(o.angle) * o.r;
        p.y = o.cy + Math.sin(o.angle) * o.r * 0.45;
      } else {
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      this.particles[write++] = p;
    }
    this.particles.length = write;
  }

  draw(back: Phaser.GameObjects.Graphics, front: Phaser.GameObjects.Graphics) {
    for (const p of this.particles) {
      const u = p.age / p.life,
        a = p.alpha * (1 - smooth((u - 0.6) / 0.4)) * smooth(u / 0.1),
        size = p.size * (1 + (p.grow - 1) * u),
        g = p.orbit && Math.sin(p.orbit.angle) < 0 ? back : front;
      if (p.shape === 'petal') {
        g.fillStyle(p.color, a);
        disc(g, p.x, p.y, size, size * 0.5);
      } else if (p.shape === 'puff') {
        g.fillStyle(p.color, a * 0.6);
        disc(g, p.x, p.y, size);
        g.fillStyle(p.color, a);
        disc(g, p.x, p.y, size * 0.6);
      } else if (p.shape === 'spark') {
        g.fillStyle(p.color, a);
        disc(g, p.x, p.y, size);
        g.fillStyle(0xffffff, a * 0.8);
        disc(g, p.x, p.y, size * 0.45);
      } else {
        g.fillStyle(p.color, a);
        disc(g, p.x, p.y, size);
      }
    }
  }
}
