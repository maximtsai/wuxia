import type Phaser from 'phaser';
import { noteStyle, type DamageNote } from './damageNotes';
import { clamp01, rise } from './kinematics';

/** Height, outward kick, tilt in degrees, and ink marks per side. */
const motionByTone = {
  hit: { height: 57, kick: 11, tilt: 5, pop: 0.32, rays: 0 },
  crit: { height: 74, kick: 20, tilt: 8, pop: 0.55, rays: 3 },
  qi: { height: 68, kick: 8, tilt: 3, pop: 0.25, rays: 0 },
  block: { height: 27, kick: 31, tilt: -8, pop: 0.31, rays: 1 },
  avoid: { height: 38, kick: 39, tilt: 8, pop: 0.18, rays: 0 },
  heal: { height: 72, kick: 0, tilt: 0, pop: 0.14, rays: 0 },
  break: { height: 55, kick: 0, tilt: 0, pop: 0.45, rays: 3 },
};
type NoteMotion = (typeof motionByTone)[DamageNote['tone']];

const LIFE = 0.95;
const BREAK_LIFE = 1.7;
const ACCENT_SECONDS = 0.23;
const FADE_START = 0.64;

/** Shared by the successive numbers for one move, target, and resource. */
export type PopupGroup = { pending: number };

type Floating = {
  node: Phaser.GameObjects.Container;
  text: Phaser.GameObjects.Text | null;
  icon: Phaser.GameObjects.Image | null;
  accent: Phaser.GameObjects.Graphics | null;
  tone: DamageNote['tone'];
  group?: PopupGroup;
  x: number;
  y: number;
  age: number;
  travelAge: number;
  life: number;
  side: number;
  travel: NoteMotion;
};

function textStyle({ size, color }: (typeof noteStyle)[DamageNote['tone']]) {
  return {
    fontFamily: 'Noto Sans, sans-serif',
    fontSize: `${size}px`,
    fontStyle: 'bold',
    color,
    stroke: '#19150f',
    strokeThickness: Math.round(size / 7),
  };
}

/**
 * Damage numbers and icons over the fighters. Each reaction has its own
 * impact, direction, and lift. Notes on the same fighter stack upward.
 */
export class FloatingNotes {
  private notes: Floating[] = [];
  constructor(private scene: Phaser.Scene) {}

  /** Shows `note` centred on `x`, with its baseline at `y`. */
  show(
    x: number,
    y: number,
    note: DamageNote,
    still = false,
    group?: PopupGroup,
  ) {
    const style = noteStyle[note.tone];
    if (group) {
      group.pending--;
      const previous = this.notes.find((n) => n.group === group);
      if (previous) {
        if (previous.tone !== note.tone) {
          previous.tone = note.tone;
          previous.text?.setStyle(textStyle(style));
        }
        previous.text?.setText(note.text);
        // Give the new total a fresh impact from its current position.
        previous.age = 0;
        this.layout(previous, still);
        this.place(previous, still);
        return;
      }
    }

    // Clear of any note still near the same spot.
    const taken = this.notes.filter(
      (n) =>
        Math.abs(n.x - x) < 90 && (n.group?.pending || n.age < n.life * 0.6),
    ).length;
    const parts: Phaser.GameObjects.GameObject[] = [];
    const text = note.text
      ? this.scene.add.text(0, 0, note.text, textStyle(style)).setOrigin(0.5, 1)
      : null;
    const icon = note.icon
      ? this.scene.add.image(0, 0, 'ink-ui', `icon-${note.icon}`)
      : null;
    if (icon) parts.push(icon);
    if (text) parts.push(text);
    const node = this.scene.add.container(x, y, parts).setDepth(40);
    const floating: Floating = {
      node,
      text,
      icon,
      accent: null,
      tone: note.tone,
      group,
      x: x + (taken % 2 ? 26 : taken ? -26 : 0),
      y: y - taken * 46,
      age: 0,
      travelAge: 0,
      life: note.tone === 'break' ? BREAK_LIFE : LIFE,
      side: x < 800 ? -1 : 1,
      travel: motionByTone[note.tone],
    };
    this.notes.push(floating);
    this.layout(floating, still);
    this.place(floating, still);
  }

  private layout(n: Floating, still: boolean) {
    const { size, color } = noteStyle[n.tone];
    const count = motionByTone[n.tone].rays;
    const width = n.text?.width ?? 0;
    if (n.icon) {
      n.icon
        .setPosition(n.text ? -(width + size * 0.2) / 2 : 0, -size * 0.56)
        .setDisplaySize(size * 0.95, size * 0.95);
      n.text?.setX(size * 0.55);
    }
    if (!count || (still && !n.accent)) return;
    if (!n.accent) {
      n.accent = this.scene.add.graphics();
      n.node.addAt(n.accent, 0);
    }
    const ink = n.accent;
    const halfWidth = width / 2 + (n.icon ? size * 0.55 : 0);
    ink.clear().setPosition(0, -size * 0.5);
    ink.fillStyle(Number.parseInt(color.slice(1), 16));
    for (const side of [-1, 1]) {
      for (let i = 0; i < count; i++) {
        const y = (i - (count - 1) / 2) * size * 0.38;
        const x = side * (halfWidth + size * 0.13);
        ink.fillTriangle(
          x,
          y,
          x + side * size * 0.27,
          y * 1.3 - size * 0.07,
          x + side * size * 0.25,
          y * 1.3 + size * 0.06,
        );
      }
    }
  }

  private place(n: Floating, still: boolean) {
    const u = n.age / n.life;
    const { travel, side } = n;
    const motion = motionByTone[n.tone];
    const settle = still ? 0 : 1 - clamp01(n.age / 0.2);
    const pop = motion.pop * settle ** 2;
    const rebound = motion.pop * Math.sin((1 - settle) * Math.PI * 2) * settle;
    const lift = still ? 0 : travel.height * rise(n.travelAge / n.life);
    const slide = still ? 0 : side * travel.kick * rise(n.travelAge / 0.19);
    n.node
      .setPosition(n.x + slide, n.y - lift)
      .setScale(1 + pop * 0.5 + rebound * 0.45, 1 + pop - rebound * 0.55)
      .setAngle(side * motion.tilt * settle ** 2)
      .setAlpha(1 - clamp01((u - FADE_START) / (1 - FADE_START)));
    if (n.accent) {
      const burst = clamp01(n.age / ACCENT_SECONDS);
      n.accent
        .setVisible(!still && burst < 1)
        .setScale(1 + 0.35 * rise(burst))
        .setAlpha((1 - burst) ** 2);
    }
  }
  /** Advances every note by `dt` seconds; `still` holds them in place. */
  tick(dt: number, still = false) {
    if (!this.notes.length) return;
    let write = 0;
    for (let i = 0; i < this.notes.length; i++) {
      const n = this.notes[i];
      n.age += dt;
      n.travelAge += dt;
      if (n.group?.pending) n.age = Math.min(n.age, n.life * FADE_START);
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
