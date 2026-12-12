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
/** The overcharge layer: its glow, its body and the bright line along it. */
const OVER_GLOW = 0x6fd6ff,
  OVER_BODY = 0xa9ecff,
  OVER_CORE = 0xf2fdff;
/** The layer over that one (Sea of Qi): gold, and the lightning it throws. */
const HIGH_GLOW = 0xffb93c,
  HIGH_BODY = 0xffdf87,
  HIGH_CORE = 0xfff9e0,
  BOLT = 0xfff6c9;
/** How much further than the layer under it the gold layer reaches at each end. */
const HIGH_REACH = 4;
/** Lightning: the wait between arcs, and how long one shows, in ms. */
const BOLT_WAIT = [700, 2300],
  BOLT_MS = 150;
/** How far the overcharge layer reaches past the window, above, below and at its ends. */
export const OVER_PAD = 2.5;
/** How long the overcharge layer takes to run out to a new amount. */
const OVER_FILL_MS = 340;

/** How far a fill that began `age` ms ago still has to run (1 to 0), easing out. */
export function overFillRemainder(age: number) {
  const u = 1 - Math.min(1, Math.max(0, age / OVER_FILL_MS));
  return u * u * u;
}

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
  /** A tint over the paint, to dim it a little. */
  tint?: number;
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
    // A shade dimmer, so Qi gathered past it stands out.
    tint: 0xd9dfee,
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
  /**
   * How much more than `max` the bar can hold (Qi gathered past your usual
   * amount). Each further `max` fills another layer on top: a brighter
   * second, then a gold third that throws lightning.
   */
  over?: number;
  /** Qi just gathered: the value the overcharge layer showed, and ms since. */
  gained?: { from: number; age: number };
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
  const paint = scene.add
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
    .setScale(0.5);
  if (art.tint !== undefined) paint.setTint(art.tint);
  parts.push(paint);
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
  // Qi past the usual amount: a second fill over the first, a little taller
  // and longer than the window, glowing. It lies over the frame so it can
  // spill past the window's edge.
  // How much of the layer `tier` layers up (1 is the first over the bar) a
  // value fills.
  const tiers = bar.over ? Math.ceil(bar.over / Math.max(1, bar.max)) : 0,
    tierShare = (value: number, tier: number) =>
      tier > tiers
        ? 0
        : Math.max(0, Math.min(1, value / Math.max(1, bar.max) - tier));
  const extra = tierShare(bar.value, 1);
  if (extra > 0) {
    const layer = scene.add.graphics().setPosition(left, top);
    // A band along the window from its left end out to `share` of it, `pad`
    // past the window above and below and `reach` past it at the ends.
    const band = (share: number, pad: number, reach: number) => {
      const t = win.top - pad,
        b = win.bottom + pad,
        from = (y: number) => win.left(y) - reach,
        to = (y: number) =>
          win.left(y) + (win.right(y) - win.left(y)) * share + reach;
      layer.fillTriangle(from(t), t, to(t), t, to(b), b);
      layer.fillTriangle(from(t), t, to(b), b, from(b), b);
    };
    // Both layers for a shown amount of Qi; `heat` (0 to 1) brightens them
    // while they are still running out to a new amount.
    const paintOver = (value: number, heat: number) => {
      layer.clear();
      const second = tierShare(value, 1),
        third = tierShare(value, 2);
      if (second > 0) {
        for (const [pad, alpha] of [
          [OVER_PAD + 6, 0.09],
          [OVER_PAD + 4, 0.14],
          [OVER_PAD + 2, 0.21],
        ]) {
          layer.fillStyle(OVER_GLOW, alpha * (1 + heat * 1.6));
          band(second, pad, pad);
        }
        layer.fillStyle(OVER_BODY, 0.8);
        band(second, OVER_PAD, OVER_PAD);
        layer.fillStyle(OVER_CORE, Math.min(1, 0.6 + heat * 0.4));
        band(second, OVER_PAD - 5.5, OVER_PAD - 5.5);
      }
      // The gold layer is no taller than the one under it (Life sits just
      // above), only longer.
      if (third > 0) {
        for (const [pad, alpha] of [
          [OVER_PAD + 6, 0.12],
          [OVER_PAD + 4, 0.18],
          [OVER_PAD + 2, 0.26],
        ]) {
          layer.fillStyle(HIGH_GLOW, alpha * (1 + heat * 1.6));
          band(third, pad, pad + HIGH_REACH);
        }
        layer.fillStyle(HIGH_BODY, 0.86);
        band(third, OVER_PAD, OVER_PAD + HIGH_REACH);
        layer.fillStyle(HIGH_CORE, Math.min(1, 0.62 + heat * 0.38));
        band(third, OVER_PAD - 5.5, OVER_PAD - 5.5 + HIGH_REACH);
      }
    };
    const gained = bar.gained,
      left0 = gained ? overFillRemainder(gained.age) : 0;
    if (gained && left0 > 0) {
      const start = Math.max(bar.max, gained.from),
        shown = (u: number) => bar.value + (start - bar.value) * u;
      paintOver(shown(left0), left0);
      const fill = scene.tweens.addCounter({
        from: gained.age,
        to: OVER_FILL_MS,
        duration: Math.max(1, OVER_FILL_MS - gained.age),
        onUpdate: (tween) => {
          const u = overFillRemainder(tween.getValue() ?? OVER_FILL_MS);
          paintOver(shown(u), u);
        },
      });
      layer.once('destroy', () => fill.remove());
    } else paintOver(bar.value, 0);
    parts.push(layer);
    // Now and then the gold layer throws a short arc of lightning that
    // jumps along and around it.
    const high = tierShare(bar.value, 2);
    if (
      high > 0 &&
      !document.documentElement.classList.contains('reduced-motion')
    ) {
      const bolts = scene.add.graphics().setPosition(left, top);
      const edge = (share: number, y: number) =>
        win.left(y) + (win.right(y) - win.left(y)) * share;
      const strike = () => {
        bolts.clear();
        const above = Math.random() < 0.5,
          // Where it leaves the layer and where it lands, as shares of it.
          a = Math.random() * high * 0.7,
          b = Math.min(high, a + (0.25 + Math.random() * 0.5) * high),
          // Some arcs round the leading end and come back underneath.
          wrap = Math.random() < 0.35,
          rim = above ? win.top - OVER_PAD : win.bottom + OVER_PAD,
          far = above ? win.bottom + OVER_PAD : win.top - OVER_PAD,
          out = above ? -1 : 1,
          steps = 6,
          path: number[] = [];
        for (let i = 0; i <= steps; i++) {
          const u = i / steps,
            arc = Math.sin(Math.PI * u),
            jitter = i === 0 || i === steps ? 0 : (Math.random() - 0.5) * 5;
          if (wrap) {
            // Out from the rim, round the tip, and back to the far side.
            const y = rim + (far - rim) * u + out * arc * 3,
              tip = edge(high, y) + HIGH_REACH;
            path.push(
              tip -
                (1 - arc) * (b - a) * (win.right(y) - win.left(y)) * 0.5 +
                arc * (5 + Math.random() * 4) +
                jitter,
              y + jitter * 0.4,
            );
          } else {
            const y = rim + out * arc * (5 + Math.random() * 4);
            path.push(edge(a + (b - a) * u, y) + jitter, y + jitter * 0.5);
          }
        }
        for (const [width, colour, alpha] of [
          [5, HIGH_GLOW, 0.35],
          [1.6, BOLT, 0.98],
        ]) {
          bolts.lineStyle(width, colour, alpha).beginPath();
          bolts.moveTo(path[0], path[1]);
          for (let i = 2; i < path.length; i += 2)
            bolts.lineTo(path[i], path[i + 1]);
          bolts.strokePath();
        }
      };
      let pending: Phaser.Time.TimerEvent | undefined;
      const wait = () =>
        BOLT_WAIT[0] + Math.random() * (BOLT_WAIT[1] - BOLT_WAIT[0]);
      const next = (delay: number) => {
        pending = scene.time.delayedCall(delay, () => {
          strike();
          // A second, different fork flickers before it goes dark.
          pending = scene.time.delayedCall(BOLT_MS * 0.5, () => {
            strike();
            pending = scene.time.delayedCall(BOLT_MS * 0.5, () => {
              bolts.clear();
              next(wait());
            });
          });
        });
      };
      next(wait() * 0.5);
      bolts.once('destroy', () => pending?.remove());
      parts.push(bolts);
    }
  }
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
          color: extra > 0 ? '#fff6dd' : '#fbe6bd',
          // Over the bright overcharge layer the figure needs a darker,
          // heavier outline to stay readable.
          stroke: extra > 0 ? '#2b1206' : '#48220d',
          strokeThickness:
            Math.max(4, Math.round(bar.text / 4.5)) + (extra > 0 ? 2 : 0),
          padding: { left: 3, right: 6 },
        },
      )
      .setOrigin(0.5),
  );
}
