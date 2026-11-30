import type Phaser from 'phaser';
import type { HumanoidRig } from './HumanoidRig';

/**
 * The look of self-buffs, guards and support moves: a burst when one takes
 * hold, and a faint aura on whoever carries it until it runs out. Drawn in
 * screen space over and behind the fighters; presentation only. Auras stay
 * quiet, so the strong glows elsewhere still mean "act on this" (rule 16 of
 * gamedesign.md). With reduced motion only still shapes are drawn.
 */
export type BurstKind =
  | 'ironShirt'
  | 'dance'
  | 'blessing'
  | 'enrage'
  | 'secondWind'
  | 'steady'
  | 'shield'
  | 'stillWater'
  | 'mend'
  | 'qiVortex'
  | 'heal'
  | 'focus'
  | 'shadowSplit'
  | 'vicious'
  | 'ward'
  | 'cleanse'
  | 'accelerate';

/** What a fighter carries right now, read from the fight each frame. */
export type Aura =
  | { kind: 'ironShirt'; stacks: number }
  | { kind: 'dance'; stacks: number }
  | { kind: 'blessing'; strength: number }
  | { kind: 'enrage' }
  | { kind: 'secondWind'; strength: number }
  | { kind: 'reticle' }
  | { kind: 'aimLine'; at: string }
  | { kind: 'focus' }
  | { kind: 'vicious' }
  | { kind: 'ward'; count: number };

type Anchors = ReturnType<HumanoidRig['anchors']>;
type Burst = {
  kind: BurstKind;
  /** Whose effect it is, and whom it reaches (an ally shielded or blessed). */
  actor: string;
  targets: string[];
  start: number;
  age: number;
  spawned: boolean;
};
type Particle = {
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

const BURST_TIME: Record<BurstKind, number> = {
  ironShirt: 1.0,
  dance: 1.2,
  blessing: 1.1,
  enrage: 1.1,
  secondWind: 1.6,
  steady: 1.0,
  shield: 0.7,
  stillWater: 1.2,
  mend: 1.1,
  qiVortex: 1.1,
  heal: 1.2,
  focus: 0.9,
  shadowSplit: 1.2,
  vicious: 0.8,
  ward: 0.9,
  cleanse: 0.9,
  accelerate: 0.7,
};
/** When in its move each burst begins, so it peaks with the pose. */
export const BURST_LEAD: Partial<Record<BurstKind, number>> = {
  ironShirt: 0.2,
  dance: 0.1,
  enrage: 0.25,
  secondWind: 0.2,
  steady: 0.15,
  qiVortex: 0.1,
  heal: 0.2,
  focus: 0.2,
};

const ease = (u: number) => {
  const v = Math.min(1, Math.max(0, u));
  return v * v * (3 - 2 * v);
};
const rise = (u: number) => 1 - (1 - Math.min(1, Math.max(0, u))) ** 3;
const bell = (u: number) => Math.sin(Math.PI * Math.min(1, Math.max(0, u)));
const rand = (a: number, b: number) => a + Math.random() * (b - a);

export class BuffEffects {
  private back: Phaser.GameObjects.Graphics;
  private front: Phaser.GameObjects.Graphics;
  private bursts: Burst[] = [];
  private particles: Particle[] = [];
  private time = 0;
  /** Seconds until each lingering aura next sheds a particle, by fighter. */
  private shed = new Map<string, number>();

  constructor(
    scene: Phaser.Scene,
    private where: (id: string) => Anchors | null,
  ) {
    this.back = scene.add.graphics().setDepth(9.5);
    this.front = scene.add.graphics().setDepth(30);
  }

  /** Starts a burst for `actor`, `delay` seconds from now. */
  burst(kind: BurstKind, actor: string, targets: string[] = [], delay = 0) {
    this.bursts.push({
      kind,
      actor,
      targets,
      start: this.time + delay,
      age: 0,
      spawned: false,
    });
  }

  clear() {
    this.bursts = [];
    this.particles = [];
    this.pending = [];
    this.shed.clear();
    this.back.clear();
    this.front.clear();
  }

  destroy() {
    this.back.destroy();
    this.front.destroy();
  }

  /** Advances and draws every burst, particle and aura. */
  tick(dt: number, auras: Map<string, Aura[]>, still: boolean) {
    this.time += dt;
    const back = this.back.clear(),
      front = this.front.clear();
    if (still) {
      // Reduced motion: no bursts or particles; auras drawn still.
      this.bursts = [];
      this.particles = [];
    }
    for (const b of this.bursts) {
      if (this.time < b.start) continue;
      b.age = this.time - b.start;
      const at = this.where(b.actor);
      if (!at) continue;
      if (!b.spawned) {
        b.spawned = true;
        this.spawn(b, at);
      }
      this.drawBurst(b, at, Math.min(1, b.age / BURST_TIME[b.kind]));
    }
    this.bursts = this.bursts.filter(
      (b) => this.time < b.start || b.age < BURST_TIME[b.kind],
    );
    for (const [id, list] of auras) {
      const at = this.where(id);
      if (at) for (const aura of list) this.drawAura(id, aura, at, dt, still);
    }
    this.moveParticles(dt);
    this.drawParticles(back, front);
  }

  // ---- Bursts --------------------------------------------------------------

  /** Particles a burst throws out at its start. */
  private spawn(b: Burst, at: Anchors) {
    const s = at.scale;
    const ring = (
      cx: number,
      cy: number,
      n: number,
      color: number,
      opts: Partial<Particle> & {
        r?: number;
        rate?: number;
        rise?: number;
      } = {},
    ) => {
      for (let i = 0; i < n; i++)
        this.add({
          x: cx,
          y: cy,
          color,
          life: rand(0.8, 1.3),
          size: rand(3, 5) * s,
          orbit: {
            cx,
            cy,
            r: (opts.r ?? 60) * s * rand(0.8, 1.2),
            angle: (i / n) * Math.PI * 2,
            spin: opts.rate ?? 4,
            rate: opts.orbit?.rate ?? 0,
            rise: (opts.rise ?? 0) * s,
          },
          ...opts,
        });
    };
    switch (b.kind) {
      case 'ironShirt':
        this.dust(at, 0x9a8f80, 10);
        break;
      case 'dance':
        ring(at.chest.x, at.chest.y, 18, 0xffb3c6, {
          shape: 'petal',
          size: 7 * s,
          r: 30,
          rate: 7,
          rise: -10,
          grow: 1.4,
          orbit: { cx: 0, cy: 0, r: 0, angle: 0, spin: 0, rate: 70, rise: 0 },
        });
        break;
      case 'blessing':
        for (const id of [b.actor, ...b.targets]) {
          const t = this.where(id);
          if (t) this.motes(t, 0xb48cff, 10, -70);
        }
        break;
      case 'enrage':
        for (const side of [-1, 1])
          for (let i = 0; i < 9; i++)
            this.add({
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
        this.later(0.6, () => {
          const t = this.where(b.actor);
          if (t) this.motes(t, 0xffd36e, 18, -140, 'spark');
        });
        break;
      case 'steady':
        this.later(0.55, () => {
          const t = this.where(b.actor);
          if (t)
            this.add({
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
          const t = this.where(id);
          if (!t) continue;
          for (let i = 0; i < 16; i++)
            this.add({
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
          this.add({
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
          this.add({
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
          this.add({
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
          this.add({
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

  private drawBurst(b: Burst, at: Anchors, u: number) {
    const f = this.front,
      k = this.back,
      s = at.scale;
    switch (b.kind) {
      case 'ironShirt': {
        // Iron plates ripple down the torso, one band after another, and a
        // ring of force spreads across the floor.
        for (let i = 0; i < 4; i++) {
          const show = ease((u - i * 0.12) / 0.2) * (1 - ease((u - 0.7) / 0.3));
          if (show <= 0) continue;
          this.band(
            f,
            at,
            (i + 0.5) / 4,
            0x6b7684,
            0.85 * show,
            1 + 0.25 * (1 - show),
          );
        }
        this.floorRing(
          k,
          at.feet,
          40 + 90 * rise(u),
          0x9fb0c2,
          0.6 * (1 - u),
          s,
        );
        break;
      }
      case 'dance':
        this.floorRing(
          k,
          at.feet,
          30 + 70 * rise(u),
          0xf2a6b8,
          0.5 * (1 - u),
          s,
        );
        break;
      case 'blessing': {
        // Violet threads snap from the Oracle to each ally, who flares.
        const from = at.chest;
        for (const id of b.targets) {
          const t = this.where(id);
          if (!t || id === b.actor) continue;
          const a = bell(u * 1.2);
          f.lineStyle(4 * s, 0xb48cff, 0.6 * a);
          this.arc(f, from, t.chest, -60 * s, a);
          f.lineStyle(1.5 * s, 0xf0e6ff, 0.9 * a);
          this.arc(f, from, t.chest, -60 * s, a);
          this.flare(f, t.chest, 0xb48cff, ease((u - 0.3) / 0.3), s);
        }
        this.flare(f, at.chest, 0xb48cff, ease(u / 0.3), s);
        break;
      }
      case 'enrage':
        this.floorRing(
          k,
          at.feet,
          40 + 140 * rise(u),
          0xd8472f,
          0.7 * (1 - u),
          s,
        );
        break;
      case 'secondWind': {
        // A column of gold light as he rises, and a shockwave across the floor.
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
        const wave = ease((u - 0.4) / 0.6);
        if (wave > 0)
          this.floorRing(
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
        // An ink ring tightens around him to a single point: dead on.
        const r = (130 - 120 * rise(u)) * s;
        f.lineStyle(3 * s, 0x15171b, 0.7 * (1 - ease((u - 0.8) / 0.2)));
        f.strokeCircle(at.chest.x, at.chest.y, r);
        f.lineStyle(1.5 * s, 0xffd27a, 0.8 * (1 - ease((u - 0.8) / 0.2)));
        f.strokeCircle(at.chest.x, at.chest.y, r + 3 * s);
        break;
      }
      case 'shield': {
        // A disc of pale light snaps up in front of whoever is shielded; a
        // line of light carries it there when it is cast on an ally.
        const target = this.where(b.targets[0] ?? b.actor) ?? at;
        if (b.targets[0] && b.targets[0] !== b.actor) {
          const a = 1 - ease((u - 0.5) / 0.5);
          f.lineStyle(3 * s, 0xbfe3ff, 0.7 * a);
          this.arc(f, at.chest, target.chest, -70 * s, Math.min(1, u * 2.5));
        }
        const snap = rise(u / 0.3),
          fade = 1 - ease((u - 0.6) / 0.4),
          cx = target.chest.x + target.facing * 34 * target.scale,
          cy = target.chest.y + 12 * target.scale;
        f.fillStyle(0xbfe3ff, 0.35 * snap * fade).fillEllipse(
          cx,
          cy,
          22 * target.scale,
          110 * target.scale * snap,
        );
        f.lineStyle(
          3 * target.scale,
          0xe8f6ff,
          0.9 * snap * fade,
        ).strokeEllipse(cx, cy, 22 * target.scale, 110 * target.scale * snap);
        f.lineStyle(2 * target.scale, 0xbfe3ff, 0.6 * (1 - u)).strokeEllipse(
          cx,
          cy,
          (22 + 50 * u) * target.scale,
          (110 + 60 * u) * target.scale,
        );
        break;
      }
      case 'stillWater':
        // Calm rings spreading across the floor around his feet.
        for (let i = 0; i < 3; i++) {
          const w = ease((u - i * 0.2) / 0.6);
          if (w > 0 && w < 1)
            this.floorRing(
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
        const id =
            b.kind === 'mend' && b.targets.length ? b.targets[0] : b.actor,
          t = this.where(id) ?? at;
        this.floorRing(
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
        // Qi pours into the hands; the gather flashes as it completes.
        const done = ease((u - 0.7) / 0.15) * (1 - ease((u - 0.85) / 0.15));
        f.fillStyle(0xdff8ff, 0.5 * done).fillCircle(
          at.hand.x,
          at.hand.y,
          30 * s,
        );
        f.lineStyle(2 * s, 0x88c8dc, 0.6 * (1 - u)).strokeCircle(
          (at.chest.x + at.hand.x) / 2,
          (at.chest.y + at.hand.y) / 2,
          (130 - 110 * u) * s,
        );
        break;
      }
      case 'focus': {
        // A gold ring closes on the weapon, which glints as it shuts.
        const tip = at.tip ?? at.hand;
        f.lineStyle(3 * s, 0xffd27a, 0.85 * (1 - ease((u - 0.75) / 0.25)));
        f.strokeCircle(tip.x, tip.y, (100 - 92 * rise(u)) * s);
        this.glint(
          f,
          tip,
          ease((u - 0.65) / 0.15) * (1 - ease((u - 0.85) / 0.15)),
          s,
        );
        break;
      }
      case 'shadowSplit':
        this.floorRing(
          k,
          at.feet,
          30 + 80 * rise(u),
          0x30343b,
          0.6 * (1 - u),
          s,
        );
        break;
      case 'vicious': {
        // A red flare bursts out of him, and a red outline runs round the
        // whole body as the draught takes hold.
        this.flare(f, at.chest, 0xe2453a, ease(u / 0.6), s * 1.6);
        const tall = at.feet.y - at.head.y + 40 * s;
        f.lineStyle(4 * s, 0xe2453a, 0.7 * bell(u)).strokeEllipse(
          at.chest.x,
          (at.head.y + at.feet.y) / 2,
          (70 + 20 * u) * s,
          tall + 20 * u * s,
        );
        this.weaponGlow(f, at, 0xe2453a, 0.9 * bell(u), 1.4);
        break;
      }
      case 'ward':
        // Gold plates ripple out around the body, then settle into the aura.
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2,
            r = (30 + 50 * rise(u)) * s;
          this.hex(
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
        this.floorRing(
          k,
          at.feet,
          30 + 110 * rise(u),
          0xcfe6e2,
          0.7 * (1 - u),
          s,
        );
        f.lineStyle(4 * s, 0xcfe6e2, 0.6 * (1 - u)).strokeCircle(
          at.chest.x,
          at.chest.y,
          (40 + 80 * u) * s,
        );
        break;
      case 'accelerate':
        // Speed lines streaming off his back, and a gust round his feet.
        for (let i = 0; i < 10; i++) {
          const y = at.head.y - 10 * s + i * 22 * s,
            len = (110 + 60 * Math.sin(i * 7)) * s * rise(u / 0.4),
            fade = 1 - ease((u - 0.5) / 0.5),
            x0 = at.chest.x - at.facing * (24 + 14 * Math.sin(i * 3)) * s;
          f.lineStyle((3 + (i % 3)) * s, 0xf2f6ff, 0.85 * fade).lineBetween(
            x0,
            y,
            x0 - at.facing * len,
            y,
          );
        }
        this.floorRing(
          k,
          at.feet,
          30 + 120 * rise(u),
          0xf2f6ff,
          0.8 * (1 - u),
          s,
        );
        break;
    }
  }

  // ---- Auras ---------------------------------------------------------------

  private drawAura(
    id: string,
    aura: Aura,
    at: Anchors,
    dt: number,
    still: boolean,
  ) {
    const f = this.front,
      k = this.back,
      s = at.scale,
      t = still ? 0 : this.time;
    switch (aura.kind) {
      case 'ironShirt':
        // A steel sheen: one faint band per stack, with a slow glint passing.
        for (let i = 0; i < Math.min(4, aura.stacks); i++)
          this.band(
            f,
            at,
            (i + 0.5) / 4,
            0x8995a3,
            0.28 + 0.12 * Math.max(0, Math.sin(t * 2 - i)),
            1,
          );
        break;
      case 'dance':
        // Petals circling: one per stack, quicker with each.
        for (let i = 0; i < aura.stacks; i++) {
          const a =
              t * (1.6 + 0.35 * aura.stacks) + (i / aura.stacks) * Math.PI * 2,
            x = at.chest.x + Math.cos(a) * 52 * s,
            y = at.hips.y + Math.sin(a) * 16 * s - 20 * s,
            layer = Math.sin(a) < 0 ? k : f;
          layer.fillStyle(0x9a3a55, 0.9).fillEllipse(x, y, 20 * s, 10 * s);
          layer.fillStyle(0xffb3c6, 0.95).fillEllipse(x, y, 16 * s, 7 * s);
        }
        break;
      case 'blessing':
        if (!still)
          this.wisps(id, at, 0xb48cff, 0.35 / Math.max(0.2, aura.strength), dt);
        else
          f.fillStyle(0xb48cff, 0.15).fillCircle(
            at.chest.x,
            at.chest.y,
            40 * s,
          );
        break;
      case 'enrage':
        if (!still) this.steam(id, at, dt);
        else
          k.lineStyle(3 * s, 0xd8472f, 0.25).strokeEllipse(
            at.feet.x,
            at.feet.y,
            90 * s,
            22 * s,
          );
        break;
      case 'secondWind':
        if (!still)
          this.wisps(
            id,
            at,
            0xffd36e,
            0.28 / Math.max(0.2, aura.strength),
            dt,
            'spark',
          );
        else
          f.fillStyle(0xffd36e, 0.14).fillCircle(
            at.chest.x,
            at.chest.y,
            40 * s,
          );
        break;
      case 'reticle': {
        // A small sight hangs by the gun: his next shot is sure.
        const c = at.tip ?? at.hand,
          r = (11 + Math.sin(t * 3) * 1.5) * s;
        f.lineStyle(2 * s, 0xffd27a, 0.85).strokeCircle(c.x, c.y - 26 * s, r);
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ])
          f.lineBetween(
            c.x + dx * r * 0.5,
            c.y - 26 * s + dy * r * 0.5,
            c.x + dx * r * 1.5,
            c.y - 26 * s + dy * r * 1.5,
          );
        break;
      }
      case 'aimLine': {
        // A faint dashed line from the muzzle to whoever he is aiming at.
        const to = this.where(aura.at);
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
        this.weaponGlow(f, at, 0xffd27a, 0.5 + 0.15 * Math.sin(t * 4), 1);
        if (!still) this.handSparks(id, at, 0xffe7a0, dt);
        break;
      case 'vicious':
        this.weaponGlow(f, at, 0xe2453a, 0.5 + 0.15 * Math.sin(t * 5), 1);
        if (!still) this.handSparks(id, at, 0xff7a52, dt);
        break;
      case 'ward':
        // One gold plate in front of him per attack the ward still softens.
        for (let i = 0; i < aura.count; i++) {
          const y = at.chest.y + (i - (aura.count - 1) / 2) * 26 * s;
          this.hex(
            f,
            at.chest.x + at.facing * 30 * s,
            y,
            11 * s,
            0xf2d58a,
            0.45,
          );
        }
        break;
    }
  }

  // ---- Particles -----------------------------------------------------------

  private add(p: Partial<Particle> & Pick<Particle, 'x' | 'y' | 'color'>) {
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
  /** Runs `run` after `delay` seconds, for a burst's second beat. */
  private later(delay: number, run: () => void) {
    this.pending.push({ at: this.time + delay, run });
  }
  /** Second beats waiting to happen (see `later`). */
  private pending: { at: number; run: () => void }[] = [];

  private moveParticles(dt: number) {
    const due = this.pending.filter((p) => p.at <= this.time);
    this.pending = this.pending.filter((p) => p.at > this.time);
    due.forEach((p) => p.run());
    for (const p of this.particles) {
      p.age += dt;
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
    }
    this.particles = this.particles.filter((p) => p.age < p.life);
  }
  private drawParticles(
    back: Phaser.GameObjects.Graphics,
    front: Phaser.GameObjects.Graphics,
  ) {
    for (const p of this.particles) {
      const u = p.age / p.life,
        a = p.alpha * (1 - ease((u - 0.6) / 0.4)) * ease(u / 0.1),
        size = p.size * (1 + (p.grow - 1) * u),
        g = p.orbit && Math.sin(p.orbit.angle) < 0 ? back : front;
      if (p.shape === 'petal')
        g.fillStyle(p.color, a).fillEllipse(p.x, p.y, size * 2, size);
      else if (p.shape === 'puff') {
        g.fillStyle(p.color, a * 0.6).fillCircle(p.x, p.y, size);
        g.fillStyle(p.color, a).fillCircle(p.x, p.y, size * 0.6);
      } else if (p.shape === 'spark') {
        g.fillStyle(p.color, a).fillCircle(p.x, p.y, size);
        g.fillStyle(0xffffff, a * 0.8).fillCircle(p.x, p.y, size * 0.45);
      } else g.fillStyle(p.color, a).fillCircle(p.x, p.y, size);
    }
  }
  /** A puff of dust kicked out at the feet. */
  private dust(at: Anchors, color: number, n: number) {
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
  private motes(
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
  private wisps(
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
  private handSparks(id: string, at: Anchors, color: number, dt: number) {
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
  private steam(id: string, at: Anchors, dt: number) {
    const key = `${id}:steam`,
      left = (this.shed.get(key) ?? 0) - dt;
    if (left > 0) {
      this.shed.set(key, left);
      return;
    }
    this.shed.set(key, rand(0.25, 0.5));
    const side = Math.random() < 0.5 ? -1 : 1;
    this.add({
      x: at.shoulder.x + side * 14 * at.scale,
      y: at.shoulder.y,
      vx: side * rand(10, 30) * at.scale,
      vy: -rand(40, 70) * at.scale,
      color: 0xd8472f,
      shape: 'puff',
      size: rand(6, 9) * at.scale,
      grow: 2,
      alpha: 0.35,
      life: rand(0.7, 1.0),
    });
  }

  // ---- Shapes --------------------------------------------------------------

  /** A band across the torso, `at` of the way from shoulders to hips. */
  private band(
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
    g.fillStyle(color, alpha).fillRoundedRect(
      x - w / 2,
      y - h / 2,
      w,
      h,
      3 * s,
    );
    g.fillStyle(0xdfe7ee, alpha * 0.8).fillRect(
      x - w / 2 + 3 * s,
      y - h / 2 + 1 * s,
      w - 6 * s,
      1.6 * s,
    );
  }
  /** A flat ring on the floor around `at`. */
  private floorRing(
    g: Phaser.GameObjects.Graphics,
    at: { x: number; y: number },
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
  private flare(
    g: Phaser.GameObjects.Graphics,
    at: { x: number; y: number },
    color: number,
    u: number,
    s: number,
  ) {
    if (u <= 0 || u >= 1) return;
    g.fillStyle(color, 0.45 * (1 - u)).fillCircle(
      at.x,
      at.y,
      (20 + 50 * u) * s,
    );
    g.lineStyle(3 * s, color, 0.8 * (1 - u)).strokeCircle(
      at.x,
      at.y,
      (20 + 70 * u) * s,
    );
  }
  /** A four-point star. */
  private glint(
    g: Phaser.GameObjects.Graphics,
    at: { x: number; y: number },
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
  /** A hexagon plate. */
  private hex(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    r: number,
    color: number,
    alpha: number,
  ) {
    if (alpha <= 0) return;
    const pts = Array.from({ length: 6 }, (_, i) => ({
      x: x + Math.cos((i / 6) * Math.PI * 2) * r,
      y: y + Math.sin((i / 6) * Math.PI * 2) * r,
    }));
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
  private weaponGlow(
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
      g.fillStyle(color, alpha * 0.35).fillCircle(
        at.hand.x,
        at.hand.y,
        24 * s * width,
      );
      g.fillStyle(color, alpha * 0.8).fillCircle(
        at.hand.x,
        at.hand.y,
        11 * s * width,
      );
      g.fillStyle(0xffffff, alpha * 0.5).fillCircle(
        at.hand.x,
        at.hand.y,
        5 * s * width,
      );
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
  private arc(
    g: Phaser.GameObjects.Graphics,
    a: { x: number; y: number },
    b: { x: number; y: number },
    bow: number,
    u: number,
  ) {
    const steps = 16,
      c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + bow };
    g.beginPath();
    g.moveTo(a.x, a.y);
    for (let i = 1; i <= steps * Math.min(1, u); i++) {
      const t = i / steps,
        m = 1 - t;
      g.lineTo(
        m * m * a.x + 2 * m * t * c.x + t * t * b.x,
        m * m * a.y + 2 * m * t * c.y + t * t * b.y,
      );
    }
    g.strokePath();
  }
}
