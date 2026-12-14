import { reducedMotion } from '../characters/HumanoidRig';
import {
  brushPace,
  buildStroke,
  paintStroke,
  seeded,
  type BrushStroke,
  type Point,
  type Rgb,
  type StrokeDef,
} from './brush';

/** The mark is drawn in a 100 by 100 box. */
const BOX = 100;
const SEAL = { x: 88, y: 88, size: 13, color: '#c8402f', seconds: 0.3 };
/** Lets the heading fade in before the brush touches down. */
const LEAD_IN = 0.3;

/** An open ring, begun low on the left and swept over the top. */
const ring = (): Point[] => {
  const pts: Point[] = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14,
      angle = ((155 + 310 * t) * Math.PI) / 180,
      r = 34 - 1.6 * t;
    pts.push([48 + Math.cos(angle) * r, 46 + Math.sin(angle) * r * 0.97]);
  }
  return pts;
};

/** The ring, then the path that wanders in through its opening. */
const STROKES: StrokeDef[] = [
  {
    pts: ring(),
    width: 9,
    profile: [
      [0, 0.86],
      [0.12, 1],
      [0.6, 0.8],
      [1, 0.44],
    ],
    seed: 41,
    dry: 0.9,
    dryFrom: 0.45,
    flecks: 7,
    duration: 0.95,
    pause: 0.16,
  },
  {
    pts: [
      [12, 92],
      [24, 75],
      [39, 66],
      [48, 59],
      [45, 51],
      [40, 46],
      [45, 40],
      [51, 35],
      [48, 26],
    ],
    width: 7.5,
    profile: [
      [0, 1],
      [0.35, 0.86],
      [1, 0.26],
    ],
    seed: 87,
    dry: 0.7,
    dryFrom: 0.5,
    duration: 0.6,
    pause: 0.12,
  },
];

function inkOf(el: HTMLElement): Rgb {
  const parts = getComputedStyle(el)
    .color.match(/[\d.]+/g)
    ?.map(Number);
  return parts && parts.length >= 3
    ? [parts[0], parts[1], parts[2]]
    : [243, 231, 203];
}

/** A vermilion seal pressed into the corner, carved with the path. */
function drawSeal(ctx: CanvasRenderingContext2D, pressed: number) {
  const { x, y, size, color } = SEAL,
    reach = size * 0.75,
    h = size / 2,
    random = seeded(9);
  ctx.clearRect(x - reach, y - reach, reach * 2, reach * 2);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.05);
  const grow = 1.35 - 0.35 * (1 - (1 - pressed) ** 3);
  ctx.scale(grow, grow);
  ctx.globalAlpha = pressed;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-h, -h, size, size, size * 0.13);
  ctx.fill();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.lineCap = 'round';
  ctx.lineWidth = size * 0.13;
  ctx.beginPath();
  ctx.moveTo(-h * 0.45, h * 0.62);
  ctx.bezierCurveTo(h * 1.1, h * 0.2, -h * 1.1, -h * 0.2, h * 0.45, -h * 0.62);
  ctx.stroke();
  // Worn ink: specks where the stamp did not take.
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.arc(
      (random() - 0.5) * size,
      (random() - 0.5) * size,
      size * (0.012 + random() * 0.03),
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  ctx.restore();
}

/**
 * The brush-painted emblem on the title screen. It owns one canvas and moves
 * it into each fresh render of the screen, so a re-render never restarts or
 * loses the painting.
 */
export class TitleMark {
  private canvas = document.createElement('canvas');
  private ctx = this.canvas.getContext('2d')!;
  private strokes: BrushStroke[] = [];
  private done: number[] = [];
  private px = 0;
  private raf = 0;
  private finished = false;

  /** `sounds` are cued as each stroke begins and as the seal lands. */
  constructor(
    private sounds?: {
      brush(seconds: number, weight: number): void;
      stamp(): void;
    },
  ) {}

  /** Puts the mark on the screen in `root`, painting it live when `play`. */
  mount(root: HTMLElement, play: boolean) {
    const slot = root.querySelector<HTMLElement>('.brand-mark');
    if (!slot) return this.stop();
    slot.append(this.canvas);
    const px = Math.round(
        (slot.clientWidth || 88) * Math.min(2, window.devicePixelRatio || 1),
      ),
      fresh = px !== this.px;
    if (fresh) {
      this.px = px;
      this.canvas.width = this.canvas.height = px;
      const ink = inkOf(slot);
      this.strokes = STROKES.map((def) => buildStroke(def, ink, px / BOX));
    }
    if (play && !reducedMotion()) this.play();
    else if (fresh || (!this.raf && !this.finished)) this.paintAll();
  }

  /** Halts a painting in progress; the next mount shows the mark whole. */
  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  destroy() {
    this.stop();
    this.canvas.remove();
  }

  private clear() {
    this.stop();
    const k = this.px / BOX;
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.px, this.px);
    this.ctx.setTransform(k, 0, 0, k, 0, 0);
    this.done = this.strokes.map(() => 0);
    this.finished = false;
  }

  private paintAll() {
    this.clear();
    for (const s of this.strokes) paintStroke(this.ctx, s, 0, 1);
    drawSeal(this.ctx, 1);
    this.finished = true;
  }

  private play() {
    this.clear();
    let began = 0,
      // Strokes heard so far; one more once the seal has sounded.
      cued = 0;
    const widest = Math.max(...STROKES.map((def) => def.width));
    const frame = (now: number) => {
      began ||= now;
      let at = (now - began) / 1000 - LEAD_IN;
      for (let i = 0; i < this.strokes.length; i++) {
        const s = this.strokes[i];
        if (at > 0 && cued === i) {
          cued++;
          this.sounds?.brush(s.duration, STROKES[i].width / widest);
        }
        this.done[i] = paintStroke(
          this.ctx,
          s,
          this.done[i],
          brushPace(at / s.duration),
        );
        at -= s.duration + s.pause;
      }
      if (at > 0) drawSeal(this.ctx, Math.min(1, at / SEAL.seconds));
      // The knock comes as the seal meets the paper, not as it appears.
      if (at > SEAL.seconds * 0.6 && cued === this.strokes.length) {
        cued++;
        this.sounds?.stamp();
      }
      if (at < SEAL.seconds) this.raf = requestAnimationFrame(frame);
      else {
        this.raf = 0;
        this.finished = true;
      }
    };
    this.raf = requestAnimationFrame(frame);
  }
}
