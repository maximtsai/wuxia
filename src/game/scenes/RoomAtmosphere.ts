import type Phaser from 'phaser';
import { roomArt } from '../../content/roomArt';
import type { RoomId } from '../../content/world';
import type { Session } from '../../core/types';
import { frameSeconds } from '../../core/time';

/** Small local movements and flat flame shapes; the painted room stays intact. */
export class RoomAtmosphere {
  private time = 0;
  private lanterns: Phaser.GameObjects.Graphics;
  private fire: Phaser.GameObjects.Graphics;
  constructor(
    scene: Phaser.Scene,
    private images: Partial<Record<RoomId, Phaser.GameObjects.Image[]>>,
  ) {
    this.lanterns = scene.add.graphics().setDepth(-0.5);
    this.fire = scene.add.graphics();
  }
  update(s: Session, delta: number) {
    this.lanterns.clear();
    this.fire.clear();
    if (!s.player.classId || s.battle) return;
    const art = roomArt[s.world.room];
    if (!art) return;
    const reduced =
      document.documentElement.classList.contains('reduced-motion') ||
      matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) this.time += frameSeconds(delta);
    const t = reduced ? 0 : this.time;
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
          prop.behind ? -0.9 : 10 + (prop.y + prop.height / 2) / 1000 + 0.001,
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
  destroy() {
    this.lanterns.destroy();
    this.fire.destroy();
  }
}
