import type Phaser from 'phaser';
import { bar, capsule, disc } from '../inkShapes';
import type { Point } from '../kinematics';

/** Phaser types polygon points as Vector2 but reads only x and y. */
export const polygon = (points: Point[]) => points as Phaser.Math.Vector2[];

/** A quadratic Bezier curve from a to b by way of c, as points. */
export const curve = (a: Point, c: Point, b: Point, steps = 8): Point[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps,
      u = 1 - t;
    return {
      x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
      y: u * u * a.y + 2 * u * t * c.y + t * t * b.y,
    };
  });

export const end = (p: Point, angle: number, length: number): Point => ({
  x: p.x - Math.sin((angle * Math.PI) / 180) * length,
  y: p.y + Math.cos((angle * Math.PI) / 180) * length,
});

/** A point as an x, y pair, for Phaser's triangle helpers. */
export const pair = (q: Point): [number, number] => [q.x, q.y];

/** Blends two 0xRRGGBB colours. */
export const mixColor = (a: number, b: number, t: number) => {
  const c = (shift: number) =>
    Math.round(
      ((a >> shift) & 255) + (((b >> shift) & 255) - ((a >> shift) & 255)) * t,
    ) << shift;
  return c(16) | c(8) | c(0);
};

/** The inks of a figure squarely facing the viewer, for clothes drawn on it. */
export const INK = 0x101316;
export const BODY = 0x232a31;
export const LIMB = 0x202529;
/** Pale paper tone for the flash of a struck fighter, impact marks and glints. */
export const PAPER = 0xfff6e6;

/**
 * The rim: a pale edge round the whole figure, so near-black ink still reads
 * against dark wood or a textured floor.
 */
export const RIM = {
  color: 0xf6ecd8,
  struck: 0x101316,
  px: 3,
  small: 2,
  solid: 0.85,
};

/** Shoulder-to-elbow and elbow-to-wrist lengths. */
export const UPPER_ARM = 38;
export const FOREARM = 36;

/** How far each weapon reaches past the hand, for the smear's outer edge. */
export const WEAPON_REACH = {
  blade: 65,
  spear: 124,
  staff: 78,
  club: 62,
  knives: 30,
  gun: 108,
  brush: 86,
  shortsword: 52,
} as const;

/**
 * Reusable ink-and-rim Graphics wrapper, allocated once per rig.
 *
 * Replaces per-frame Proxy/Map allocations: circles, ellipses and straight
 * lines become plain triangles (`inkShapes.ts`), and while `rimming` is on,
 * solid shapes are mirrored grown by `r` onto the rim layer underneath.
 */
export class InkPen {
  rimming = false;
  private r = 0;
  private rimColor = RIM.color;
  private line = 1;
  private lineColor = 0;
  private lineAlpha = 1;
  private fill = 0;
  private fillAlpha = 1;

  constructor(
    readonly ink: Phaser.GameObjects.Graphics,
    readonly rim: Phaser.GameObjects.Graphics,
  ) {}

  begin(r: number, color: number, rimming: boolean): this {
    this.r = r;
    this.rimColor = color;
    this.rimming = rimming;
    this.line = 1;
    this.lineColor = 0;
    this.lineAlpha = 1;
    this.fill = 0;
    this.fillAlpha = 1;
    if (rimming) this.rim.fillStyle(color, 1);
    return this;
  }

  private solid(alpha: number) {
    return this.rimming && alpha >= RIM.solid;
  }

  private rimEdge(extra = 0) {
    return this.rim.lineStyle(this.line + extra + 2 * this.r, this.rimColor, 1);
  }

  private around(points: Point[]) {
    const r = this.r,
      n = points.length;
    for (let i = 0; i < n; i++) {
      const q = points[i],
        next = points[(i + 1) % n];
      bar(this.rim, q.x, q.y, next.x, next.y, 2 * r);
      disc(this.rim, q.x, q.y, r);
    }
  }

  lineStyle(width: number, color: number, alpha = 1): this {
    this.line = width;
    this.lineColor = color;
    this.lineAlpha = alpha;
    this.ink.lineStyle(width, color, alpha);
    return this;
  }

  fillStyle(color: number, alpha = 1): this {
    this.fill = color;
    this.fillAlpha = alpha;
    this.ink.fillStyle(color, alpha);
    return this;
  }

  /** Round-ended limb/trim segment, drawn as a single triangle fan per layer. */
  capsule(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    width: number,
    color: number,
    alpha = 1,
  ): this {
    if (this.solid(alpha))
      capsule(this.rim, x1, y1, x2, y2, width + 2 * this.r);
    this.line = width;
    this.lineColor = this.fill = color;
    this.lineAlpha = this.fillAlpha = alpha;
    this.ink.fillStyle(color, alpha);
    capsule(this.ink, x1, y1, x2, y2, width);
    return this;
  }

  lineBetween(x1: number, y1: number, x2: number, y2: number): this {
    if (this.solid(this.lineAlpha)) {
      const r = this.r;
      bar(this.rim, x1, y1, x2, y2, this.line + 2 * r);
      disc(this.rim, x1, y1, this.line / 2 + r);
      disc(this.rim, x2, y2, this.line / 2 + r);
    }
    this.ink.fillStyle(this.lineColor, this.lineAlpha);
    bar(this.ink, x1, y1, x2, y2, this.line);
    this.ink.fillStyle(this.fill, this.fillAlpha);
    return this;
  }

  fillCircle(x: number, y: number, radius: number): this {
    if (this.solid(this.fillAlpha)) disc(this.rim, x, y, radius + this.r);
    disc(this.ink, x, y, radius);
    return this;
  }

  fillEllipse(x: number, y: number, w: number, h: number): this {
    if (this.solid(this.fillAlpha))
      disc(this.rim, x, y, w / 2 + this.r, h / 2 + this.r);
    disc(this.ink, x, y, w / 2, h / 2);
    return this;
  }

  fillTriangle(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
  ): this {
    if (this.solid(this.fillAlpha)) {
      const r = this.r,
        w = 2 * r;
      this.rim.fillTriangle(x0, y0, x1, y1, x2, y2);
      bar(this.rim, x0, y0, x1, y1, w);
      disc(this.rim, x0, y0, r);
      bar(this.rim, x1, y1, x2, y2, w);
      disc(this.rim, x1, y1, r);
      bar(this.rim, x2, y2, x0, y0, w);
      disc(this.rim, x2, y2, r);
    }
    this.ink.fillTriangle(x0, y0, x1, y1, x2, y2);
    return this;
  }

  fillPoints(points: Point[] | Phaser.Math.Vector2[], closeShape = true): this {
    const pts = points as Point[];
    if (this.solid(this.fillAlpha)) {
      this.rim.fillPoints(polygon(pts), closeShape);
      this.around(pts);
    }
    this.ink.fillPoints(polygon(pts), closeShape);
    return this;
  }

  fillRect(x: number, y: number, w: number, h: number): this {
    if (this.solid(this.fillAlpha)) {
      const r = this.r;
      this.rim.fillRect(x - r, y - r, w + 2 * r, h + 2 * r);
    }
    this.ink.fillRect(x, y, w, h);
    return this;
  }

  fillRoundedRect(
    x: number,
    y: number,
    w: number,
    h: number,
    radius = 0,
  ): this {
    if (this.solid(this.fillAlpha)) {
      const r = this.r;
      this.rim.fillRoundedRect(x - r, y - r, w + 2 * r, h + 2 * r, radius + r);
    }
    this.ink.fillRoundedRect(x, y, w, h, radius);
    return this;
  }

  strokeCircle(x: number, y: number, radius: number): this {
    if (this.solid(this.lineAlpha)) this.rimEdge().strokeCircle(x, y, radius);
    this.ink.strokeCircle(x, y, radius);
    return this;
  }

  strokeRect(x: number, y: number, w: number, h: number): this {
    if (this.solid(this.lineAlpha)) this.rimEdge().strokeRect(x, y, w, h);
    this.ink.strokeRect(x, y, w, h);
    return this;
  }

  strokeRoundedRect(
    x: number,
    y: number,
    w: number,
    h: number,
    radius = 0,
  ): this {
    if (this.solid(this.lineAlpha))
      this.rimEdge().strokeRoundedRect(x, y, w, h, radius);
    this.ink.strokeRoundedRect(x, y, w, h, radius);
    return this;
  }

  strokeTriangle(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
  ): this {
    if (this.solid(this.lineAlpha))
      this.rimEdge().strokeTriangle(x0, y0, x1, y1, x2, y2);
    this.ink.strokeTriangle(x0, y0, x1, y1, x2, y2);
    return this;
  }

  beginPath(): this {
    this.ink.beginPath();
    return this;
  }

  moveTo(x: number, y: number): this {
    this.ink.moveTo(x, y);
    return this;
  }

  lineTo(x: number, y: number): this {
    this.ink.lineTo(x, y);
    return this;
  }

  closePath(): this {
    this.ink.closePath();
    return this;
  }

  fillPath(): this {
    this.ink.fillPath();
    return this;
  }

  strokePath(): this {
    this.ink.strokePath();
    return this;
  }

  arc(
    x: number,
    y: number,
    radius: number,
    startAngle: number,
    endAngle: number,
    anticlockwise?: boolean,
  ): this {
    this.ink.arc(x, y, radius, startAngle, endAngle, anticlockwise);
    return this;
  }
}

/** A round-ended line through the points. */
export const trace = (
  g: InkPen,
  points: Point[],
  width: number,
  color: number,
) => {
  for (let i = 1; i < points.length; i++)
    g.capsule(
      points[i - 1].x,
      points[i - 1].y,
      points[i].x,
      points[i].y,
      width,
      color,
    );
};
