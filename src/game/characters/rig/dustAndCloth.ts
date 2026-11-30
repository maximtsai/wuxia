import type Phaser from 'phaser';
import { disc } from '../inkShapes';
import type { Point } from '../kinematics';
import type { GroundCue, RigPose } from '../poses/stances';

/** Trailing cloth spring parameters. */
const CLOTH = { stiffness: 260, damping: 18 };

type ClothNode = Point & { vx: number; vy: number };

/** Damped spring simulation for trailing headband tails and waist sash. */
export class ClothSim {
  private nodes: ClothNode[] = [];

  /**
   * Simulates each free cloth end in room space so walking, leaps and lunges
   * drag them naturally while `anchors` limit stretch.
   */
  drag(
    rest: Point[],
    anchors: Point[],
    ox: number,
    oy: number,
    step: number,
    still: boolean,
  ): Point[] {
    const steps = Math.max(1, Math.ceil(step / 0.02)),
      h = step / steps;
    return rest.map((r, i) => {
      const hx = ox + r.x,
        hy = oy + r.y;
      let c = this.nodes[i];
      if (!c || still || Math.hypot(hx - c.x, hy - c.y) > 150)
        c = this.nodes[i] = { x: hx, y: hy, vx: 0, vy: 0 };
      for (let k = 0; k < steps && h > 0; k++) {
        c.vx += (CLOTH.stiffness * (hx - c.x) - CLOTH.damping * c.vx) * h;
        c.vy += (CLOTH.stiffness * (hy - c.y) - CLOTH.damping * c.vy) * h;
        c.x += c.vx * h;
        c.y += c.vy * h;
      }
      const ax = ox + anchors[i].x,
        ay = oy + anchors[i].y,
        length = Math.hypot(r.x - anchors[i].x, r.y - anchors[i].y),
        d = Math.hypot(c.x - ax, c.y - ay) || 1,
        held = Math.max(length * 0.6, Math.min(length * 1.35, d));
      c.x = ax + ((c.x - ax) / d) * held;
      c.y = ay + ((c.y - ay) / d) * held;
      return { x: c.x - ox, y: c.y - oy };
    });
  }
}

type DustPuff = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  age: number;
  life: number;
};

/** Screen-space dust and gun-smoke puff system owned by a rig. */
export class DustEmitter {
  private fx: Phaser.GameObjects.Graphics;
  private puffs: DustPuff[] = [];
  private drawn = false;

  constructor(scene: Phaser.Scene) {
    this.fx = scene.add.graphics();
  }

  clear() {
    this.puffs.length = 0;
    if (this.drawn) {
      this.fx.clear();
      this.drawn = false;
    }
  }

  kickUp(
    cue: GroundCue,
    p: RigPose,
    rootX: number,
    groundY: number,
    scale: number,
    facing: number,
    random: () => number,
  ) {
    const spots =
      cue.where === 'both'
        ? [p.feet.near.x, p.feet.far.x]
        : cue.where === 'near'
          ? [p.feet.near.x + 6]
          : cue.where === 'far'
            ? [p.feet.far.x]
            : cue.where === 'body'
              ? [p.x - 100, p.x - 45, p.x + 15]
              : [p.x + cue.where];
    for (const spot of spots) {
      const x = rootX + spot * facing * scale;
      for (let i = 0; i < Math.round(2 + 2.5 * cue.size); i++) {
        const side = random() < 0.5 ? -1 : 1;
        this.puffs.push({
          x: x + (random() - 0.5) * 14 * cue.size * scale,
          y: groundY - random() * 4 * scale,
          vx: side * (25 + 70 * random()) * cue.size * scale,
          vy: -(8 + 34 * random()) * cue.size * scale,
          r: (6 + 8 * random()) * cue.size * scale,
          age: 0,
          life: 0.3 + 0.25 * random(),
        });
      }
    }
  }

  spawnSmoke(
    x: number,
    y: number,
    scale: number,
    side: number,
    random: () => number,
  ) {
    for (let i = 0; i < 12; i++)
      this.puffs.push({
        x: x + (random() - 0.5) * 10 * scale,
        y: y + (random() - 0.5) * 10 * scale,
        vx: side * (20 + 60 * random()) * scale,
        vy: -(6 + 24 * random()) * scale,
        r: (9 + 9 * random()) * scale,
        age: 0,
        life: 0.9 + 0.5 * random(),
      });
  }

  step(dt: number, visible: boolean, depth: number, render: boolean) {
    if (!this.puffs.length) {
      if (render && this.drawn) {
        this.fx.clear();
        this.drawn = false;
      }
      return;
    }
    let write = 0;
    for (let i = 0; i < this.puffs.length; i++) {
      const q = this.puffs[i];
      q.age += dt;
      if (q.age < q.life) this.puffs[write++] = q;
    }
    this.puffs.length = write;
    if (!render) return;
    if (!this.puffs.length) {
      if (this.drawn) {
        this.fx.clear();
        this.drawn = false;
      }
      return;
    }
    const g = this.fx.clear().setVisible(visible).setDepth(depth);
    this.drawn = true;
    if (!visible) return;
    for (const q of this.puffs) {
      const u = q.age / q.life,
        out = (1 - (1 - u) ** 2) * q.life * 0.6,
        fade = (1 - u) ** 1.5,
        x = q.x + q.vx * out,
        y = q.y + q.vy * out,
        r = q.r * (0.5 + 0.9 * u);
      // Outer ink ring + inner pale body via cheap triangles (no Phaser circle tessellation).
      g.fillStyle(0x3a2f25, 0.3 * fade);
      disc(g, x, y, r + 0.75);
      g.fillStyle(0xe9dcc1, 0.55 * fade);
      disc(g, x, y, r);
    }
  }

  destroy() {
    this.puffs.length = 0;
    this.fx.destroy();
  }
}
