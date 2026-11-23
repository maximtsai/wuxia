import type Phaser from 'phaser';
import { roomArt } from '../../content/roomArt';
import type { RoomId } from '../../content/world';
import type { Session } from '../../core/types';
import { frameSeconds } from '../../core/time';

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
  constructor(
    scene: Phaser.Scene,
    private images: Partial<Record<RoomId, Phaser.GameObjects.Image[]>>,
  ) {
    this.lanterns = scene.add.graphics().setDepth(-0.5);
    this.fire = scene.add.graphics();
    this.dust = scene.add.graphics();
  }
  /** A small puff of dust where a foot lands. */
  puff(x: number, y: number) {
    this.puffs.push({ x, y, age: 0 });
  }
  update(s: Session, delta: number) {
    this.lanterns.clear();
    this.fire.clear();
    this.dust.clear();
    if (!s.player.classId || s.battle) {
      this.puffs = [];
      return;
    }
    const art = roomArt[s.world.room];
    if (!art) return;
    const reduced =
      document.documentElement.classList.contains('reduced-motion') ||
      matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) this.time += frameSeconds(delta);
    const t = reduced ? 0 : this.time;
    if (!reduced) this.drawDust(t, frameSeconds(delta));
    if (!reduced) {
      for (const [i, light] of (art.lanterns ?? []).entries()) {
        const flicker = Math.sin(t * 2.4 + i * 2) * Math.sin(t * 0.9 + i);
        this.lanterns.fillStyle(0xffce80, 0.035 + (flicker + 1) * 0.025);
        this.lanterns.fillRoundedRect(light.x - 14, light.y - 20, 28, 40, 7);
      }
    }
    for (const [i, prop] of (art.props ?? []).entries()) {
      const image = this.images[s.world.room]?.[i + 1];
      if (prop.file === 'dark-rift' && image) {
        const pulse = reduced ? 0 : Math.sin(t * 0.85);
        image.setDisplaySize(
          prop.width * (1 + pulse * 0.006),
          prop.height * (1 + pulse * 0.012),
        );
        image.setAlpha(reduced ? 1 : 0.975 + pulse * 0.025);
      }
      if (
        !reduced &&
        (prop.file === 'furnace' || prop.file === 'masterwork-forge')
      ) {
        this.fire.setDepth(
          prop.behind
            ? -0.9
            : 10 + (prop.sortY ?? prop.y + prop.height / 2) / 1000 + 0.001,
        );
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
    // Motes: slow figure-of-eight drift, catching the light now and then.
    this.dust.setDepth(30);
    for (let i = 0; i < MOTES; i++) {
      const x = 80 + spread(i, 1) * 1440 + Math.sin(t * 0.11 + i) * 40;
      const y = 120 + spread(i, 2.3) * 400 + Math.sin(t * 0.07 + i * 1.7) * 28;
      const glint = Math.max(0, Math.sin(t * 0.5 + i * 2.1));
      this.dust.fillStyle(0xfff4d6, 0.1 + glint * 0.32);
      this.dust.fillCircle(x, y, 1.6 + spread(i, 3.7) * 1.4);
    }
    // Footstep puffs: two soft rings that spread, rise a little and fade.
    this.puffs = this.puffs.filter((p) => (p.age += dt) < PUFF_LIFE);
    for (const p of this.puffs) {
      const k = p.age / PUFF_LIFE;
      this.dust.fillStyle(0xf1e4c6, 0.5 * (1 - k) ** 1.5);
      for (const side of [-1, 1])
        this.dust.fillEllipse(
          p.x + side * (6 + k * 16),
          p.y - k * 8,
          10 + k * 18,
          5 + k * 8,
        );
    }
  }
  destroy() {
    this.dust.destroy();
    this.lanterns.destroy();
    this.fire.destroy();
  }
}
