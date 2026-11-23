import type Phaser from 'phaser';

/**
 * The fight's Life and Qi bars: slanted, hard-edged, black-backed, ending in
 * a blade point, with an emblem block at the left and a white-hot leading
 * edge on the fill. Drawn from triangles only, which the renderer batches
 * directly (see "Drawing cost" in docs/character-rig.md).
 */

/** How far the bar leans: 18 degrees. */
export const SLANT = Math.tan((18 * Math.PI) / 180);
const INK = 0x14110e,
  HOT = 0xfff6e0,
  LOST = 0xffd9a0;
/** How long the pale chunk a blow took stays before it fades. */
export const LOST_MS = 700;

export interface BarColors {
  fill: number;
  light: number;
  dark: number;
  trough: number;
}
export const LIFE_COLORS: BarColors = {
  fill: 0xc8322b,
  light: 0xff6a4d,
  dark: 0x7d1712,
  trough: 0x2b0d0b,
};
export const QI_COLORS: BarColors = {
  fill: 0x2f8fd6,
  light: 0x8ad6ff,
  dark: 0x134a7a,
  trough: 0x0b1c2b,
};

/**
 * Where a bar's parts lie for a given overall width and fill height, before
 * the slant: the emblem block, the black backing and its point, and the
 * well the fill runs along. x from the bar's left end, y from the top of the
 * backing.
 */
export function slashShape(total: number, inner: number) {
  const pad = 4,
    height = inner + pad * 2,
    block = Math.round(height * 1.25),
    point = Math.round(height * 0.62),
    over = Math.round(height * 0.09),
    left = block - 2 + pad,
    width = total - left - pad - point;
  return { pad, height, block, point, over, left, width };
}

export interface SlashBar {
  /** Centre of the whole bar. */
  x: number;
  y: number;
  /** Overall width, emblem block and point included. */
  total: number;
  /** Height of the fill. */
  inner: number;
  value: number;
  max: number;
  /** How much was just lost, and how long ago in ms: shown as a pale chunk. */
  lost?: { amount: number; age: number };
  colors: BarColors;
  /** Frame of the ink-ui atlas for the emblem. */
  icon: string;
  /** Size of the value's digits; the maximum is drawn smaller beside it. */
  text: number;
}

/** Draws one bar, adding what it creates to `parts` for the caller to clear. */
export function drawSlashBar(
  scene: Phaser.Scene,
  parts: Phaser.GameObjects.GameObject[],
  bar: SlashBar,
) {
  const s = slashShape(bar.total, bar.inner),
    left = bar.x - bar.total / 2,
    top = bar.y - s.height / 2;
  const g = scene.add.graphics().setPosition(left, top);
  parts.push(g);
  // A rectangle of the unslanted bar, leaned over about its mid-height.
  const lean = (x: number, y: number) => x - SLANT * (y - s.height / 2);
  const quad = (
    on: Phaser.GameObjects.Graphics,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
  ) => {
    if (x2 <= x1) return;
    on.fillTriangle(lean(x1, y1), y1, lean(x2, y1), y1, lean(x2, y2), y2);
    on.fillTriangle(lean(x1, y1), y1, lean(x2, y2), y2, lean(x1, y2), y2);
  };
  const right = s.left + s.width + s.pad,
    wellTop = s.pad,
    wellBottom = s.pad + bar.inner,
    share = Math.max(0, Math.min(1, bar.value / Math.max(1, bar.max))),
    end = s.left + s.width * share;
  g.fillStyle(0x000000, 0.3);
  quad(g, s.block + 2, 4, right + 4, s.height + 4);
  g.fillStyle(INK, 1);
  quad(g, s.block - 2, 0, right, s.height);
  g.fillTriangle(
    lean(right, 0),
    0,
    right + s.point,
    s.height / 2,
    lean(right, s.height),
    s.height,
  );
  quad(g, 0, -s.over, s.block, s.height + s.over);
  g.fillStyle(bar.colors.trough, 1);
  quad(g, s.left, wellTop, s.left + s.width, wellBottom);
  g.fillStyle(bar.colors.fill, 1);
  quad(g, s.left, wellTop, end, wellBottom);
  g.fillStyle(bar.colors.light, 1);
  quad(g, s.left, wellTop, end, wellTop + bar.inner * 0.24);
  g.fillStyle(bar.colors.dark, 1);
  quad(g, s.left, wellTop + bar.inner * 0.74, end, wellBottom);
  g.fillStyle(HOT, 1);
  quad(g, Math.max(s.left, end - 3), wellTop, end, wellBottom);
  g.fillStyle(INK, 0.55);
  for (const t of [0.25, 0.5, 0.75])
    quad(
      g,
      s.left + s.width * t - 1,
      wellTop,
      s.left + s.width * t + 1,
      wellTop + bar.inner * 0.4,
    );
  // What the last blow took, pale for a moment before it fades.
  const lost = bar.lost;
  if (lost && lost.amount > 0 && lost.age < LOST_MS) {
    const chunk = scene.add.graphics().setPosition(left, top);
    chunk.fillStyle(LOST, 1);
    quad(
      chunk,
      end,
      wellTop,
      Math.min(
        s.left + s.width,
        end + (s.width * lost.amount) / Math.max(1, bar.max),
      ),
      wellBottom,
    );
    parts.push(chunk);
    const hold = Math.max(0, LOST_MS - 250 - lost.age),
      fade = scene.tweens.add({
        targets: chunk,
        alpha: 0,
        delay: hold,
        duration: Math.min(250, LOST_MS - lost.age),
      });
    chunk.once('destroy', () => fade.remove());
  }
  const emblem = bar.inner + 2;
  parts.push(
    scene.add
      .image(left + s.block / 2, bar.y, 'ink-ui', bar.icon)
      .setDisplaySize(emblem, emblem),
  );
  // The value in heavy slanted digits, its maximum smaller beside it.
  const digits = (text: string, size: number) =>
    scene.add
      .text(0, 0, text, {
        fontFamily: 'Noto Sans, sans-serif',
        fontStyle: 'italic 900 condensed',
        fontSize: `${size}px`,
        color: '#f6ead0',
        stroke: '#14110e',
        strokeThickness: Math.max(3, Math.round(size / 4.5)),
        padding: { left: 2, right: 5 },
      })
      .setOrigin(0, 0.5);
  const small = Math.round(bar.text * 0.64),
    value = digits(String(bar.value), bar.text),
    of = digits(`/ ${bar.max}`, small),
    width = value.width + of.width - 6,
    start = left + s.left + s.width / 2 - width / 2;
  value.setPosition(start, bar.y);
  of.setPosition(start + value.width - 6, bar.y + (bar.text - small) * 0.2);
  parts.push(value, of);
}
