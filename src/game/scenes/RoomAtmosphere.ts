import type Phaser from 'phaser';
import { roomArt } from '../../content/roomArt';
import type { RoomId } from '../../content/world';
import { frameSeconds } from '../../core/time';
import type { Session } from '../../core/types';
import { reducedMotion } from '../characters/HumanoidRig';
import { disc } from '../characters/inkShapes';

/** Dust motes hanging in a room's air. */
const MOTES = 28;
/** Seconds a footstep's dust puff lasts. */
const PUFF_LIFE = 0.5;
/** Golden-ratio spacing, so motes spread evenly without looking gridded. */
const spread = (i: number, k: number) => (i * k * 0.618034) % 1;

/**
 * Small local movements: lantern glow, flames, the rift's breathing, dust
 * motes drifting in the light and a puff of dust at each footstep. The
 * painted room stays intact.
 */
export class RoomAtmosphere {
  private time = 0;
  private lanterns: Phaser.GameObjects.Graphics;
  private fire: Phaser.GameObjects.Graphics;
  private dust: Phaser.GameObjects.Graphics;
  private puffs: { x: number; y: number; age: number }[] = [];
  private drawn = false;
  private lastFireDepth = -Infinity;

  constructor(
    scene: Phaser.Scene,
    private images: Partial<
      Record<RoomId, (Phaser.GameObjects.Image | undefined)[]>
    >,
  ) {
    this.lanterns = scene.add.graphics().setDepth(-0.5);
    this.fire = scene.add.graphics();
    this.dust = scene.add.graphics().setDepth(30);
  }

  /** A small puff of dust where a foot lands. */
  puff(x: number, y: number) {
    this.puffs.push({ x, y, age: 0 });
  }

  private clearAll() {
    if (!this.drawn) return;
    this.lanterns.clear();
    this.fire.clear();
    this.dust.clear();
    this.drawn = false;
  }

  update(s: Session, delta: number) {
    if (!s.player.classId || s.battle) {
      this.puffs.length = 0;
      this.clearAll();
      return;
    }
    const art = roomArt[s.world.room];
    if (!art) {
      this.clearAll();
      return;
    }
    const reduced = reducedMotion();
    if (reduced) {
      this.puffs.length = 0;
      this.clearAll();
      for (const [i, prop] of (art.props ?? []).entries()) {
        const image = this.images[s.world.room]?.[i + 1];
        if (prop.file === 'dark-rift' && image) {
          image.setDisplaySize(prop.width, prop.height).setAlpha(1);
        }
      }
      return;
    }

    const dt = frameSeconds(delta);
    this.time += dt;
    const t = this.time;
    this.lanterns.clear();
    this.fire.clear();
    this.dust.clear();
    this.drawn = true;

    this.drawDust(t, dt);
    for (const [i, light] of (art.lanterns ?? []).entries()) {
      const flicker = Math.sin(t * 2.4 + i * 2) * Math.sin(t * 0.9 + i);
      this.lanterns.fillStyle(0xffce80, 0.035 + (flicker + 1) * 0.025);
      this.lanterns.fillRoundedRect(light.x - 14, light.y - 20, 28, 40, 7);
    }
    for (const [i, prop] of (art.props ?? []).entries()) {
      const image = this.images[s.world.room]?.[i + 1];
      if (prop.file === 'dark-rift' && image) {
        const pulse = Math.sin(t * 0.85);
        image.setDisplaySize(
          prop.width * (1 + pulse * 0.006),
          prop.height * (1 + pulse * 0.012),
        );
        image.setAlpha(0.975 + pulse * 0.025);
      }
      if (prop.file === 'furnace' || prop.file === 'masterwork-forge') {
        const depth = prop.behind
          ? -0.9
          : 10 + (prop.sortY ?? prop.y + prop.height / 2) / 1000 + 0.001;
        if (depth !== this.lastFireDepth) {
          this.fire.setDepth(depth);
          this.lastFireDepth = depth;
        }
        const bottom = prop.y + prop.height * 0.364;
        for (let flame = -1; flame <= 1; flame++) {
          const x = prop.x + flame * prop.width * 0.077;
          const height =
            prop.height * (flame === 0 ? 0.07 : 0.046) +
            Math.sin(t * 3.1 + flame * 2) * 2;
          this.fire.fillStyle(0xffbc50, 0.5 + Math.sin(t * 2.7 + flame) * 0.07);
          this.fire.fillTriangle(
            x - 5,
            bottom,
            x + 5,
            bottom,
            x + Math.sin(t * 2 + flame) * 3,
            bottom - height,
          );
        }
      }
    }
  }

  private drawDust(t: number, dt: number) {
    // Motes: slow figure-of-eight drift, drawn as cheap triangles instead of Phaser circles.
    for (let i = 0; i < MOTES; i++) {
      const x = 80 + spread(i, 1) * 1440 + Math.sin(t * 0.11 + i) * 40;
      const y = 120 + spread(i, 2.3) * 400 + Math.sin(t * 0.07 + i * 1.7) * 28;
      const glint = Math.max(0, Math.sin(t * 0.5 + i * 2.1));
      this.dust.fillStyle(0xfff4d6, 0.1 + glint * 0.32);
      disc(this.dust, x, y, 1.6 + spread(i, 3.7) * 1.4);
    }
    if (!this.puffs.length) return;
    let write = 0;
    for (let i = 0; i < this.puffs.length; i++) {
      const p = this.puffs[i];
      p.age += dt;
      if (p.age >= PUFF_LIFE) continue;
      this.puffs[write++] = p;
      const k = p.age / PUFF_LIFE;
      this.dust.fillStyle(0xf1e4c6, 0.5 * (1 - k) ** 1.5);
      const rx = 5 + k * 9,
        ry = 2.5 + k * 4;
      disc(this.dust, p.x - (6 + k * 16), p.y - k * 8, rx, ry);
      disc(this.dust, p.x + (6 + k * 16), p.y - k * 8, rx, ry);
    }
    this.puffs.length = write;
  }

  destroy() {
    this.puffs.length = 0;
    this.dust.destroy();
    this.lanterns.destroy();
    this.fire.destroy();
  }
}
