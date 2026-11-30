/**
 * Cheap solid shapes for a Phaser Graphics object.
 *
 * Phaser replays a Graphics object's commands every frame it is rendered, and
 * its circles are costly there: each is rebuilt from a hundred points and
 * triangulated again, and a line is stroked through a path. A stick figure is
 * mostly round-ended limbs, so that was most of a frame. Triangles go straight
 * into the batch, so the figures' circles, ellipses and lines are drawn as
 * triangles here instead. See docs/character-rig.md, "Drawing cost".
 */

/** The one Graphics method these shapes need. */
export interface TriangleTarget {
  fillTriangle(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
  ): unknown;
}

/**
 * Sides for a circle of this radius: enough that the flat edges stay within
 * a quarter of a pixel of the true curve.
 */
export const sides = (radius: number) =>
  Math.max(8, Math.min(32, Math.round(6 + radius * 0.9)));

const rings = new Map<number, Float32Array>();
/** The corners of a regular polygon on the unit circle, as x, y pairs. */
const ring = (n: number) => {
  let points = rings.get(n);
  if (!points) {
    points = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      points[i * 2] = Math.cos((i * Math.PI * 2) / n);
      points[i * 2 + 1] = Math.sin((i * Math.PI * 2) / n);
    }
    rings.set(n, points);
  }
  return points;
};

/** A filled circle, or an ellipse given both radii, in the current fill. */
export function disc(
  g: TriangleTarget,
  x: number,
  y: number,
  rx: number,
  ry = rx,
) {
  if (rx <= 0 || ry <= 0) return;
  const n = sides(Math.max(rx, ry)),
    u = ring(n),
    ax = x + rx * u[0],
    ay = y + ry * u[1];
  // A fan from the first corner: two triangles fewer than one from the centre.
  for (let i = 1; i < n - 1; i++)
    g.fillTriangle(
      ax,
      ay,
      x + rx * u[i * 2],
      y + ry * u[i * 2 + 1],
      x + rx * u[i * 2 + 2],
      y + ry * u[i * 2 + 3],
    );
}

/**
 * A straight line with round ends, in the current fill: one shape, where a
 * bar and a circle at each end would be nearly twice the triangles. This is
 * what a limb is.
 */
export function capsule(
  g: TriangleTarget,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
) {
  const r = width / 2;
  if (r <= 0) return;
  const dx = x2 - x1,
    dy = y2 - y1,
    length = Math.hypot(dx, dy);
  if (length < 1e-6) return disc(g, x1, y1, r);
  // Sides in fours, so each end is an exact half circle.
  const n = 4 * Math.ceil(sides(r) / 4),
    u = ring(n),
    cos = dx / length,
    sin = dy / length;
  // Round the far end, then round the near end, fanned from the first corner.
  let ax = 0,
    ay = 0,
    px = 0,
    py = 0,
    count = 0;
  const quarter = n / 4;
  for (let cap = 0; cap < 2; cap++) {
    const cx = cap === 0 ? x2 : x1,
      cy = cap === 0 ? y2 : y1,
      flip = cap === 0 ? 1 : -1;
    for (let k = -quarter; k <= quarter; k++) {
      const i = ((k + n) % n) * 2,
        ux = u[i] * flip,
        uy = u[i + 1] * flip,
        x = cx + r * (ux * cos - uy * sin),
        y = cy + r * (ux * sin + uy * cos);
      if (count === 0) {
        ax = x;
        ay = y;
      } else if (count > 1) g.fillTriangle(ax, ay, px, py, x, y);
      px = x;
      py = y;
      count++;
    }
  }
}

/** A straight line of the given width with square ends, in the current fill. */
export function bar(
  g: TriangleTarget,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
) {
  const dx = x2 - x1,
    dy = y2 - y1,
    length = Math.hypot(dx, dy);
  if (length < 1e-6 || width <= 0) return;
  const nx = (-dy / length) * (width / 2),
    ny = (dx / length) * (width / 2);
  g.fillTriangle(x1 + nx, y1 + ny, x2 + nx, y2 + ny, x2 - nx, y2 - ny);
  g.fillTriangle(x1 + nx, y1 + ny, x2 - nx, y2 - ny, x1 - nx, y1 - ny);
}
