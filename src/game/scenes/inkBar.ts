import type Phaser from 'phaser';

/**
 * The fight's Life and Qi bars: a frame that leans to the right, inked by
 * hand in warm brown with a cream line inside it and an emblem cell at its
 * left end, over brushed paint. The frame and the paint are generated art on
 * the interface sheet (masters and their prompt in references/ui/bars,
 * entered in scripts/ui/ink-art.mjs at twice the size shown); this lays them
 * out, covers the spent part of the paint, and writes the numbers.
 *
 * The numbers in ART were measured from the masters (their transparency
 * gives the frame's window): measure again if the art is regenerated.
 */

/** The Life trail holds briefly, then drains into the current Life. */
const LOSS_HOLD_MS = 180;
const LOSS_DRAIN_MS = 260;
const LOST_MS = LOSS_HOLD_MS + LOSS_DRAIN_MS;
const BROWN = 0x48220d,
  LOST = 0xf7d9aa;

export function lifeTrailRemainder(age: number) {
  return 1 - Math.min(1, Math.max(0, (age - LOSS_HOLD_MS) / LOSS_DRAIN_MS));
}

interface BarArt {
  frame: string;
  /** The frame as it sits on the sheet, in sheet pixels (twice shown size),
   * and how much of each end keeps its shape when the bar is stretched. */
  sheet: { w: number; h: number; left: number; right: number };
  /**
   * The frame's clear window, in shown units from the frame image's top
   * left: its top and bottom, where its left edge meets the bottom, how far
   * its right edge at the bottom is from the image's right side, and its
   * lean (x per y).
   */
  window: {
    top: number;
    bottom: number;
    left: number;
    right: number;
    lean: number;
  };
  /** The paint on the sheet, and the clear margin round it in shown units. */
  paint: { w: number; h: number; ends: number; margin: number };
}
const ART: Record<'life' | 'qi', BarArt> = {
  life: {
    frame: 'bar-life',
    sheet: { w: 642, h: 80, left: 124, right: 54 },
    window: { top: 7.5, bottom: 32.5, left: 46.5, right: 21, lean: 0.377 },
    paint: { w: 577, h: 68, ends: 40, margin: 2.1 },
  },
  qi: {
    frame: 'bar-qi',
    sheet: { w: 599, h: 64, left: 108, right: 48 },
    window: { top: 6.7, bottom: 25.3, left: 40.2, right: 17.3, lean: 0.376 },
    paint: { w: 561, h: 55, ends: 44, margin: 2.05 },
  },
};

/**
 * The window of a bar of this kind shown `width` wide: its top and bottom,
 * and its left and right edges at a given height, from the image's top left.
 */
export function inkBarWindow(kind: keyof typeof ART, width: number) {
  const w = ART[kind].window,
    lean = (y: number) => w.lean * (w.bottom - y);
  return {
    top: w.top,
    bottom: w.bottom,
    left: (y: number) => w.left + lean(y),
    right: (y: number) => width - w.right + lean(y),
    height: ART[kind].sheet.h / 2,
  };
}

export interface InkBar {
  kind: keyof typeof ART;
  /** Centre of the bar. */
  x: number;
  y: number;
  /** Width the frame is shown at. */
  width: number;
  value: number;
  max: number;
  /** Lost Life, milliseconds since impact, and whether more blows are due. */
  lost?: { amount: number; age: number; held: boolean };
  /** Size of the digits. */
  text: number;
}

/** Draws one bar, adding what it creates to `parts` for the caller to clear. */
export function drawInkBar(
  scene: Phaser.Scene,
  parts: Phaser.GameObjects.GameObject[],
  bar: InkBar,
) {
  const art = ART[bar.kind],
    win = inkBarWindow(bar.kind, bar.width),
    left = bar.x - bar.width / 2,
    top = bar.y - win.height / 2,
    mid = (win.top + win.bottom) / 2;
  // The paint lies behind the whole window, a little past it on every side,
  // its leaning ends kept and only its middle stretched.
  const over = 3,
    paintLeft = win.left(win.bottom) - over,
    paintWidth = win.right(win.top) + over - paintLeft;
  parts.push(
    scene.add
      .nineslice(
        left + paintLeft + paintWidth / 2,
        top + mid,
        'ink-ui',
        `${art.frame}-paint`,
        (paintWidth + art.paint.margin * 2) * 2,
        art.paint.h,
        art.paint.ends,
        art.paint.ends,
      )
      .setScale(0.5),
  );
  // A stretch of the window between two points along it, leaning with it.
  const quad = (g: Phaser.GameObjects.Graphics, from: number, to: number) => {
    if (to <= from) return;
    const t = win.top - 1,
      b = win.bottom + 1,
      x = (along: number, y: number) =>
        win.left(y) + (win.right(y) - win.left(y)) * along;
    g.fillTriangle(x(from, t), t, x(to, t), t, x(to, b), b);
    g.fillTriangle(x(from, t), t, x(to, b), b, x(from, b), b);
  };
  const share = Math.max(0, Math.min(1, bar.value / Math.max(1, bar.max)));
  // What is spent is covered over in the frame's brown.
  const spent = scene.add.graphics().setPosition(left, top);
  spent.fillStyle(BROWN, 1);
  quad(spent, share, 1.02);
  parts.push(spent);
  // Keep the loss visible through a combo, then drain toward the active fill.
  const lost = bar.lost;
  if (lost && lost.amount > 0 && (lost.held || lost.age < LOST_MS)) {
    const chunk = scene.add.graphics().setPosition(left, top);
    const time = lost.held ? 0 : Math.max(0, lost.age - LOSS_HOLD_MS);
    const remainder = lost.held ? 1 : lifeTrailRemainder(lost.age);
    const extent = Math.min(1, share + lost.amount / Math.max(1, bar.max));
    const paintLoss = (end: number) => {
      chunk.clear().fillStyle(LOST, 0.86);
      quad(chunk, share, end);
    };
    const end = share + (extent - share) * remainder;
    paintLoss(end);
    parts.push(chunk);
    if (!lost.held) {
      const drain = scene.tweens.addCounter({
        from: end,
        to: share,
        delay: Math.max(0, LOSS_HOLD_MS - lost.age),
        duration: LOSS_DRAIN_MS - time,
        onUpdate: (tween) => paintLoss(tween.getValue() ?? share),
      });
      chunk.once('destroy', () => drain.remove());
    }
  }
  parts.push(
    scene.add
      .nineslice(
        bar.x,
        bar.y,
        'ink-ui',
        art.frame,
        bar.width * 2,
        art.sheet.h,
        art.sheet.left,
        art.sheet.right,
      )
      .setScale(0.5),
  );
  parts.push(
    scene.add
      .text(
        left + (win.left(mid) + win.right(mid)) / 2,
        bar.y,
        `${bar.value} / ${bar.max}`,
        {
          fontFamily: 'Noto Sans, sans-serif',
          fontStyle: 'italic 800 semi-condensed',
          fontSize: `${bar.text}px`,
          color: '#fbe6bd',
          stroke: '#48220d',
          strokeThickness: Math.max(4, Math.round(bar.text / 4.5)),
          padding: { left: 3, right: 6 },
        },
      )
      .setOrigin(0.5),
  );
}
