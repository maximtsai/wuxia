import type Phaser from 'phaser';
import { drawAura, shedAura } from './buffs/auras';
import { drawBurst, spawnBurst } from './buffs/bursts';
import { ParticleSystem } from './buffs/particles';
import {
  BURST_LEAD,
  BURST_TIME,
  type AnchorLookup,
  type Anchors,
  type Aura,
  type Burst,
  type BurstKind,
} from './buffs/types';

export { BURST_LEAD, type Aura, type BurstKind };

/**
 * The look of self-buffs, guards and support moves: a burst when one takes
 * hold, and a faint aura on whoever carries it until it runs out. Drawn in
 * screen space over and behind the fighters; presentation only.
 */
export class BuffEffects {
  private back: Phaser.GameObjects.Graphics;
  private front: Phaser.GameObjects.Graphics;
  private bursts: Burst[] = [];
  private particles = new ParticleSystem();
  private time = 0;
  private drawn = false;
  private anchorCache = new Map<string, Anchors | null>();

  constructor(
    scene: Phaser.Scene,
    private where: AnchorLookup,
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
    this.bursts.length = 0;
    this.particles.clear();
    if (this.drawn) {
      this.back.clear();
      this.front.clear();
      this.drawn = false;
    }
  }

  destroy() {
    this.clear();
    this.back.destroy();
    this.front.destroy();
  }

  /** Advances and optionally draws every burst, particle and aura. */
  tick(dt: number, auras: Map<string, Aura[]>, still: boolean, render = true) {
    this.time += dt;
    if (still) {
      // Reduced motion: no bursts, pending beats, or particles; auras drawn still.
      this.bursts.length = 0;
      this.particles.clearMotion();
    }
    const hasWork =
      this.bursts.length > 0 || this.particles.active || auras.size > 0;
    if (!hasWork) {
      if (render && this.drawn) {
        this.back.clear();
        this.front.clear();
        this.drawn = false;
      }
      return;
    }

    // Cache `where(id)` once per fighter per tick so anchors() is not recomputed per aura/burst.
    this.anchorCache.clear();
    const lookup: AnchorLookup = (id) => {
      let cached = this.anchorCache.get(id);
      if (cached === undefined) {
        cached = this.where(id);
        this.anchorCache.set(id, cached);
      }
      return cached;
    };

    if (render) {
      this.back.clear();
      this.front.clear();
      this.drawn = true;
    }

    let write = 0;
    for (let i = 0; i < this.bursts.length; i++) {
      const b = this.bursts[i];
      if (this.time < b.start) {
        this.bursts[write++] = b;
        continue;
      }
      b.age = this.time - b.start;
      const at = lookup(b.actor);
      if (at) {
        if (!b.spawned) {
          b.spawned = true;
          spawnBurst(b, at, this.time, lookup, this.particles);
        }
        if (render)
          drawBurst(
            b,
            at,
            Math.min(1, b.age / BURST_TIME[b.kind]),
            this.back,
            this.front,
            lookup,
          );
      }
      if (b.age < BURST_TIME[b.kind]) this.bursts[write++] = b;
    }
    this.bursts.length = write;

    for (const [id, list] of auras) {
      const at = lookup(id);
      if (!at) continue;
      for (const aura of list) {
        shedAura(id, aura, at, dt, still, this.particles);
        if (render)
          drawAura(aura, at, this.time, still, this.back, this.front, lookup);
      }
    }

    this.particles.step(this.time, dt);
    if (render && this.particles.active)
      this.particles.draw(this.back, this.front);
  }
}
