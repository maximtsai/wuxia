import type Phaser from 'phaser';
import { noteStyle, type DamageNote } from './damageNotes';

/** Seconds a note stays up, and how far it drifts in battlefield units. */
const LIFE = 0.95,
  RISE = 64;

type Floating = {
  node: Phaser.GameObjects.Container;
  x: number;
  y: number;
  age: number;
  pop: number;
  /** Seconds it stays up. */
  life: number;
};
/** A named specialty stays up longer and lands harder than a number. */
const BREAK_LIFE = 1.7;

/**
 * Damage numbers and icons over the fighters. A note pops in larger than its
 * resting size, drifts upward and fades; a critical hit pops harder. Notes
 * on the same fighter stack upward instead of overlapping.
 */
export class FloatingNotes {
  private notes: Floating[] = [];
  constructor(private scene: Phaser.Scene) {}

  /** Shows `note` centred on `x`, with its baseline at `y`. */
  show(x: number, y: number, note: DamageNote) {
    const { size, color } = noteStyle[note.tone];
    // Clear of any note still near the same spot.
    const taken = this.notes.filter(
      (n) => Math.abs(n.x - x) < 90 && n.age < LIFE * 0.6,
    ).length;
    const parts: Phaser.GameObjects.GameObject[] = [];
    const text = note.text
      ? this.scene.add
          .text(0, 0, note.text, {
            fontFamily: 'Noto Sans, sans-serif',
            fontSize: `${size}px`,
            fontStyle: 'bold',
            color,
            stroke: '#19150f',
            strokeThickness: Math.round(size / 7),
          })
          .setOrigin(0.5, 1)
      : null;
    if (note.icon) {
      // The icon sits left of the amount, or alone when there is none.
      const icon = this.scene.add
        .image(0, -size * 0.56, 'ink-ui', `icon-${note.icon}`)
        .setDisplaySize(size * 0.95, size * 0.95);
      if (text) {
        icon.setX(-(text.width + size * 0.2) / 2);
        text.setX(size * 0.55);
      }
      parts.push(icon);
    }
    if (text) parts.push(text);
    const node = this.scene.add.container(x, y, parts).setDepth(40);
    const floating = {
      node,
      x: x + (taken % 2 ? 26 : taken ? -26 : 0),
      y: y - taken * 46,
      age: 0,
      pop: note.tone === 'break' ? 0.9 : note.tone === 'crit' ? 0.7 : 0.35,
      life: note.tone === 'break' ? BREAK_LIFE : LIFE,
    };
    this.notes.push(floating);
    this.place(floating, false);
  }
  private place(n: Floating, still: boolean) {
    const u = n.age / n.life;
    // Arrives large and settles within a few frames, then eases upward.
    const pop = still ? 0 : n.pop * (1 - Math.min(1, u / 0.14)) ** 2,
      rise = still ? 0 : RISE * (1 - (1 - u) ** 2);
    n.node
      .setPosition(n.x, n.y - rise)
      .setScale(1 + pop)
      .setAlpha(u < 0.65 ? 1 : Math.max(0, 1 - (u - 0.65) / 0.35));
  }
  /** Advances every note by `dt` seconds; `still` holds them in place. */
  tick(dt: number, still = false) {
    if (!this.notes.length) return;
    let write = 0;
    for (let i = 0; i < this.notes.length; i++) {
      const n = this.notes[i];
      n.age += dt;
      if (n.age >= n.life) n.node.destroy(true);
      else {
        this.place(n, still);
        this.notes[write++] = n;
      }
    }
    this.notes.length = write;
  }
  clear() {
    this.notes.forEach((n) => n.node.destroy(true));
    this.notes = [];
  }
}
