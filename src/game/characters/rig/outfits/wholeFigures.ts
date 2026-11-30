import type Phaser from 'phaser';
import type { Point } from '../../kinematics';
import type { Clerk, Cook, Mystic, Scribe } from '../../npcPresentation';
import { ladleArm, mysticDrift } from '../../outfitMotion';
import {
  BODY,
  curve,
  INK,
  LIMB,
  mixColor,
  polygon,
  trace,
  type InkPen,
} from '../pen';

const CLERK = { rim: 0xc9973f, glint: 0xfff8e6, brush: 0x5f4528 };
const MYSTIC = {
  sheen: 0xe6dcff,
  edge: 0xa8862c,
  mark: 0xb6473c,
  pin: 0xe8c65a,
};
const SCRIBE = {
  wood: 0x8a5f3c,
  stone: 0x2f2a22,
  brush: 0x5a3a22,
  edge: 0xb9a27c,
  seal: 0xb6473c,
};
const COOK = {
  handle: 0x7a5236,
  ladle: 0x5e3b24,
  soup: 0xd98b3a,
  seam: 0xcdbf9f,
  sauce: 0xc97a3a,
  gravy: 0x8a5a3a,
};

/** Shared cross-legged robe lap & torso drawn by both Mystic and Scribe. */
function drawSeatedRobeLap(
  g: InkPen,
  robe: number,
  fold: number,
  x: number,
  shoulder: Point,
  lift: number,
  hem: number,
) {
  const at = (dx: number, y: number): Point => ({ x: x + dx, y: y - lift });
  const from = (o: Point, dx: number, dy: number): Point => ({
    x: o.x + dx,
    y: o.y + dy - lift,
  });
  g.fillStyle(robe, 1).fillPoints(
    polygon([
      ...curve(at(-44, -16), at(-30, -30), at(0, -30)),
      ...curve(at(0, -30), at(30, -30), at(44, -16)).slice(1),
      at(46, -2),
      ...curve(at(46, -2), at(0, hem), at(-46, -2)).slice(1),
    ]),
    true,
  );
  trace(g, curve(at(-46, -2), at(0, hem), at(46, -2)), 2.5, fold);
  for (const s of [-1, 1])
    trace(g, curve(at(s * 22, -24), at(s * 4, -12), at(s * 30, -3)), 1.6, fold);
  g.fillStyle(robe, 1).fillPoints(
    polygon([
      from(shoulder, -19, -6),
      from(shoulder, 19, -6),
      at(21, -26),
      at(-21, -26),
    ]),
    true,
  );
}

/** The clerk, seated behind a low desk (hides his own shadow). */
export function drawClerk(
  g: InkPen,
  shade: Phaser.GameObjects.Ellipse,
  clerk: Clerk,
  accent: number,
  hips: Point,
  shoulder: Point,
  head: Point,
  attention: number,
  fidget: number,
) {
  const x = hips.x,
    cut = -clerk.edge;
  const at = (dx: number, y: number): Point => ({ x: x + dx, y });
  const from = (o: Point, dx: number, dy: number): Point => ({
    x: o.x + dx,
    y: o.y + dy,
  });
  const line = (points: Point[], width: number, color: number) =>
    trace(g, points, width, color);
  shade.setAlpha(0);
  line([shoulder, head], 11, BODY);
  const top = shoulder.y - 8,
    half = (y: number) => 20 + (4 * (y - top)) / (cut - top),
    slab = (y0: number, y1: number) =>
      polygon([
        { x: x - half(y0), y: y0 },
        { x: x + half(y0), y: y0 },
        { x: x + half(y1), y: y1 },
        { x: x - half(y1), y: y1 },
      ]);
  g.fillStyle(clerk.robe, 1).fillPoints(slab(top, cut - 6), true);
  const rimming = g.rimming;
  g.rimming = false;
  g.fillStyle(clerk.robe, 1).fillPoints(slab(cut - 7, cut), true);
  g.rimming = rimming;
  line(
    [from(shoulder, -9, -9), from(shoulder, 0, 11), from(shoulder, 9, -9)],
    3,
    clerk.trim,
  );
  line([from(shoulder, 0, 11), at(2, cut - 4)], 2, clerk.fold);
  g.fillStyle(INK, 1)
    .fillCircle(head.x, head.y, 21)
    .fillCircle(head.x, head.y - 25, 7.5);
  line([from(head, -19, -11), from(head, 19, -11)], 6, accent);
  g.lineStyle(2, CLERK.rim, 1)
    .strokeCircle(head.x - 8, head.y + 2, 6.5)
    .strokeCircle(head.x + 8, head.y + 2, 6.5);
  line([from(head, -1.5, 2), from(head, 1.5, 2)], 2, CLERK.rim);
  g.fillStyle(CLERK.glint, 1)
    .fillCircle(head.x - 10, head.y, 1.6)
    .fillCircle(head.x + 6, head.y, 1.6);
  line([from(head, -3, -40), from(head, 1, -16)], 2.5, CLERK.brush);
  line([from(head, -3, -40), from(head, -4, -46)], 3.5, INK);
  for (const [a, b, y] of [
    [-14, 10, -8],
    [-14, 2, -1],
  ])
    g.capsule(x + a, y, x + b, y, 1.8, INK, 0.84);
  line([from(shoulder, -18, 0), at(-36, -52), at(-30, -25)], 15, clerk.robe);
  g.fillStyle(INK, 1).fillCircle(x - 30, -22, 8);
  const hand = at(24 + 8 * fidget, -29 - 6 * attention);
  line(
    [
      from(shoulder, 18, 0),
      at(38 + 3 * fidget, -54 - 2 * attention),
      from(hand, 0, -1),
    ],
    15,
    clerk.robe,
  );
  g.fillStyle(INK, 1).fillCircle(hand.x, hand.y, 8);
  line([from(hand, 10, -22), from(hand, -5, 17)], 3.2, CLERK.brush);
  line([from(hand, -5, 17), from(hand, -7, 23)], 4, INK);
}

/** The floating mystic with drifting silk and three floating paper charms. */
export function drawMystic(
  g: InkPen,
  shade: Phaser.GameObjects.Ellipse,
  mystic: Mystic,
  accent: number,
  hips: Point,
  shoulder: Point,
  head: Point,
  attention: number,
  age: number,
  still: boolean,
) {
  const drift = mysticDrift(still ? 0 : age),
    sway = (k: number) => (still ? 0 : drift.sway(k)),
    lift = (still ? 22 : drift.lift) + 5 * attention,
    x = hips.x;
  const at = (dx: number, y: number): Point => ({ x: x + dx, y: y - lift });
  const from = (o: Point, dx: number, dy: number): Point => ({
    x: o.x + dx,
    y: o.y + dy - lift,
  });
  const line = (points: Point[], width: number, color: number) =>
    trace(g, points, width, color);
  const high = (lift - 14) / 16;
  shade
    .setScale(0.95 - 0.2 * high, 0.85 - 0.15 * high)
    .setAlpha(0.2 - 0.07 * high);
  const silk = mixColor(
      mixColor(mystic.silk, mystic.robe, 0.6),
      mystic.silk,
      attention,
    ),
    sheen = mixColor(silk, MYSTIC.sheen, attention);
  const ends = [-1, 1].map((s) => at(s * 34, -58 + 3 * sway(s + 2))),
    crown = [-1, 1].map((s) =>
      at(s * 30 + 3 * sway(5), -152 + 4 * sway(6 + s)),
    ),
    ring = [
      ...curve(ends[0], at(-74 - 5 * sway(1), -116 + 4 * sway(2)), crown[0]),
      ...curve(crown[0], at(4 * sway(5), -173 + 4 * sway(6)), crown[1]).slice(
        1,
      ),
      ...curve(
        crown[1],
        at(74 + 5 * sway(3), -116 + 4 * sway(4)),
        ends[1],
      ).slice(1),
    ];
  line(ring, 7, silk);
  [-1, 1].forEach((s, i) =>
    line(
      curve(
        ends[i],
        at(s * 52, -36 + 5 * sway(7 + s)),
        at(s * (67 + 4 * sway(9 + s)), -45 + 7 * sway(11 + s)),
      ),
      6,
      silk,
    ),
  );
  line(ring, 2, sheen);
  for (const [k, cx, cy, tilt] of [
    [0, -62, -150, -18],
    [1, 64, -146, 16],
    [2, 0, -180, 0],
  ]) {
    const centre = at(cx + 3 * sway(20 + k), cy + 5 * sway(30 + k)),
      turn = ((tilt + 7 * sway(40 + k)) * Math.PI) / 180,
      up = { x: Math.sin(turn), y: -Math.cos(turn) },
      side = { x: Math.cos(turn), y: Math.sin(turn) },
      point = (a: number, b: number): Point => ({
        x: centre.x + side.x * a + up.x * b,
        y: centre.y + side.y * a + up.y * b,
      }),
      card = [point(-5, 11), point(5, 11), point(5, -11), point(-5, -11)];
    g.fillStyle(mystic.charm, 1).fillPoints(polygon(card), true);
    for (let i = 0; i < card.length; i++) {
      const q = card[i],
        next = card[(i + 1) % card.length];
      g.capsule(q.x, q.y, next.x, next.y, 1.4, MYSTIC.edge);
    }
    line([point(0, 6), point(0, -5)], 1.6, MYSTIC.mark);
    line([point(-2.5, 2), point(2.5, 2)], 1.6, MYSTIC.mark);
  }
  line([from(hips, 0, 0), from(shoulder, 0, 0)], 21, BODY);
  line([from(shoulder, 0, 0), from(head, 0, 0)], 11, BODY);
  drawSeatedRobeLap(
    g,
    mystic.robe,
    mystic.fold,
    x,
    shoulder,
    lift,
    5 + 2 * sway(50),
  );
  line(
    [from(shoulder, -9, -8), from(shoulder, 0, 12), from(shoulder, 9, -8)],
    3,
    mystic.charm,
  );
  line([at(-17, -44), at(17, -44)], 5, mystic.charm);
  for (const s of [-1, 1]) {
    line(
      [from(shoulder, s * 17, 0), at(s * 33, -48), at(s * 37, -25)],
      15,
      mystic.robe,
    );
    g.fillStyle(INK, 1).fillCircle(x + s * 38, -22 - lift, 8);
  }
  const top = from(head, 0, 0);
  g.fillStyle(INK, 1)
    .fillCircle(top.x, top.y, 21)
    .fillCircle(top.x, top.y - 24, 7.5);
  line([from(head, -19, -2), from(head, 19, -2)], 7, accent);
  line([from(head, -11, -27), from(head, 11, -21)], 2.5, MYSTIC.pin);
}

/** The scribe, seated cross-legged with a scroll across his knees. */
export function drawScribe(
  g: InkPen,
  scribe: Scribe,
  accent: number,
  hips: Point,
  shoulder: Point,
  head: Point,
  attention: number,
  fidget: number,
) {
  const x = hips.x;
  const at = (dx: number, y: number): Point => ({ x: x + dx, y });
  const from = (o: Point, dx: number, dy: number): Point => ({
    x: o.x + dx,
    y: o.y + dy,
  });
  const line = (points: Point[], width: number, color: number) =>
    trace(g, points, width, color);
  g.fillStyle(SCRIBE.stone, 1).fillRoundedRect(x - 79, -9, 26, 8, 2);
  g.fillStyle(INK, 1).fillEllipse(x - 66, -9, 18, 5);
  for (let i = 0; i < 3; i++) {
    g.fillStyle(scribe.paper, 1).fillRoundedRect(
      x + 50 + i * 3,
      -9 - i * 8,
      32 - i * 6,
      8,
      4,
    );
    g.lineStyle(1.6, SCRIBE.edge, 1).strokeRoundedRect(
      x + 50 + i * 3,
      -9 - i * 8,
      32 - i * 6,
      8,
      4,
    );
  }
  line([at(62, -21), at(70, -21)], 3, SCRIBE.seal);
  line([hips, shoulder], 21, BODY);
  line([shoulder, head], 11, BODY);
  drawSeatedRobeLap(g, scribe.robe, scribe.fold, x, shoulder, 0, 5);
  line([from(shoulder, -8, -8), at(6, -54), at(4, -27)], 2.2, scribe.fold);
  line([at(-17, -44), at(17, -44)], 5, scribe.paper);
  g.fillStyle(scribe.paper, 1).fillRoundedRect(x - 40, -27, 80, 19, 2);
  g.lineStyle(2, SCRIBE.edge, 1).strokeRoundedRect(x - 40, -27, 80, 19, 2);
  g.fillStyle(SCRIBE.wood, 1)
    .fillCircle(x - 41, -17.5, 6)
    .fillCircle(x + 41, -17.5, 6);
  line([at(-28, -21), at(-6, -21)], 1.6, SCRIBE.stone);
  line([at(-28, -15), at(-12, -15)], 1.6, SCRIBE.stone);
  line([from(shoulder, -17, 0), at(-30, -48), at(-22, -28)], 15, scribe.robe);
  g.fillStyle(INK, 1).fillCircle(x - 22, -25, 8);
  const hand = at(20 + 9 * fidget, -33 - 7 * attention);
  line(
    [
      from(shoulder, 17, 0),
      at(31 + 4 * fidget, -52 - 3 * attention),
      from(hand, 0, -1),
    ],
    15,
    scribe.robe,
  );
  g.fillStyle(INK, 1).fillCircle(hand.x, hand.y, 8);
  line([from(hand, 7, -21), from(hand, -5, 15)], 3.2, SCRIBE.brush);
  line([from(hand, -5, 15), from(hand, -7, 21)], 4, INK);
  for (const s of [-1, 1])
    line([from(head, s * 8, 2), from(head, s * 11, 25)], 3.5, accent);
  g.fillStyle(INK, 1).fillCircle(head.x, head.y, 21);
  line([from(head, -19, -2), from(head, 19, -2)], 7, accent);
}

/** The cook, with round belly, stained apron, ladle and cook's cap. */
export function drawCook(
  g: InkPen,
  cook: Cook,
  accent: number,
  hips: Point,
  shoulder: Point,
  head: Point,
  attention: number,
  fidget: number,
) {
  const x = hips.x,
    belly = hips.y - 8;
  const at = (dx: number, y: number): Point => ({ x: x + dx, y });
  const from = (o: Point, dx: number, dy: number): Point => ({
    x: o.x + dx,
    y: o.y + dy,
  });
  const line = (points: Point[], width: number, color: number) =>
    trace(g, points, width, color);
  for (const s of [-1, 1])
    line([at(s * 13, hips.y + 14), at(s * 14, -5)], 19, LIMB);
  g.fillStyle(BODY, 1)
    .fillEllipse(x, belly, 72, 78)
    .fillPoints(
      polygon([
        ...curve(
          from(shoulder, -27, 8),
          from(shoulder, -27, -7),
          from(shoulder, -12, -9),
        ),
        ...curve(
          from(shoulder, 12, -9),
          from(shoulder, 27, -7),
          from(shoulder, 27, 8),
        ),
        at(31, hips.y - 14),
        at(-31, hips.y - 14),
      ]),
      true,
    );
  for (const s of [-1, 1])
    line(
      [from(shoulder, s * 11, 0), from(shoulder, s * 8, -14)],
      3.5,
      cook.apron,
    );
  g.fillStyle(cook.apron, 1).fillPoints(
    polygon([
      from(shoulder, -14, -2),
      from(shoulder, 14, -2),
      ...curve(from(shoulder, 18, 17), at(40, belly), at(29, hips.y + 24)),
      ...curve(
        at(29, hips.y + 24),
        at(0, hips.y + 39),
        at(-29, hips.y + 24),
      ).slice(1),
      ...curve(
        at(-29, hips.y + 24),
        at(-40, belly),
        from(shoulder, -18, 17),
      ).slice(1),
    ]),
    true,
  );
  for (const s of [-1, 1])
    line([at(s * 33, belly), at(s * 28, belly - 4)], 4, accent);
  g.lineStyle(2, COOK.seam, 1).strokeRoundedRect(x - 10, hips.y - 2, 20, 14, 3);
  g.fillStyle(COOK.sauce, 1)
    .fillCircle(x + 10, hips.y - 24, 3.2)
    .fillCircle(x - 9, hips.y - 18, 2);
  g.fillStyle(COOK.gravy, 1).fillCircle(x + 14, hips.y + 18, 2.6);
  const resting = at(-25 + 5 * fidget, hips.y - 4 - 7 * fidget);
  line(
    [
      from(shoulder, -28, 6),
      from(shoulder, -43 - 2 * fidget, 36 - 3 * fidget),
      resting,
    ],
    15,
    LIMB,
  );
  const joint = from(shoulder, 28, 6),
    arm = ladleArm(attention),
    hand = from(joint, arm.hand.x, arm.hand.y),
    bowl = from(joint, arm.bowl.x, arm.bowl.y);
  line([joint, from(joint, arm.elbow.x, arm.elbow.y), hand], 15, LIMB);
  g.fillStyle(LIMB, 1)
    .fillCircle(resting.x, resting.y, 9.6)
    .fillCircle(hand.x, hand.y, 9.6);
  line(
    [from(joint, arm.grip.x, arm.grip.y), from(joint, arm.neck.x, arm.neck.y)],
    4.5,
    COOK.handle,
  );
  g.fillStyle(COOK.ladle, 1).fillCircle(bowl.x, bowl.y, 9.5);
  if (attention > 0.2)
    g.fillStyle(COOK.soup, 1).fillCircle(bowl.x, bowl.y, 6 * attention);
  const crown = from(head, 0, 4);
  g.fillStyle(INK, 1).fillCircle(crown.x, crown.y, 21);
  g.fillStyle(cook.cap, 1).fillPoints(
    polygon([
      ...curve(
        from(crown, -18, -15),
        from(crown, -25, -40),
        from(crown, 0, -40),
      ),
      ...curve(
        from(crown, 0, -40),
        from(crown, 25, -40),
        from(crown, 18, -15),
      ).slice(1),
    ]),
    true,
  );
  line([from(crown, -18, -15), from(crown, 18, -15)], 5, accent);
}
