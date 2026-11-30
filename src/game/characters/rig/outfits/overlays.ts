import type { Point } from '../../kinematics';
import type { Armour, Dealer, Smith, Watch } from '../../npcPresentation';
import { HAMMER_SECONDS } from '../../outfitMotion';
import type { Foot } from '../../poses/gaits';
import type { Limb } from '../../poses/stances';
import {
  curve,
  end,
  LIMB,
  polygon,
  trace,
  UPPER_ARM,
  type InkPen,
} from '../pen';

const DEALER = {
  sheath: 0x3a2a1c,
  grip: 0xb6473c,
  fitting: 0xc9973f,
  steel: 0xd9dde0,
  purse: 0xc98f3a,
};

const FORGE = {
  piece: { x: 115, y: -114 },
  tongs: 0x3a3f45,
  hot: 0xd8482a,
  core: 0xffc65a,
  glow: 0xf2a23a,
  spark: 0xffd27a,
};

const PLATE = { seam: 0x34444f };

/** Heavy armour greaves, skirt and breastplate over the forward-facing figure. */
export function drawArmour(
  g: InkPen,
  armour: Armour,
  hips: Point,
  shoulder: Point,
  legs: [hip: Point, foot: Foot][],
) {
  const x = hips.x;
  const from = (o: Point, dx: number, dy: number): Point => ({
    x: o.x + dx,
    y: o.y + dy,
  });
  for (const [hip, foot] of legs) {
    const down = (t: number): Point => ({
      x: hip.x + (foot.x - hip.x) * t,
      y: hip.y + (foot.y - hip.y) * t,
    });
    trace(g, [down(0.6), down(0.93)], 17, armour.plate);
  }
  for (const s of [-1, 1]) {
    const plate = [
      from(hips, s * 2, -1),
      from(hips, s * 21, -1),
      from(hips, s * 23, 28),
      from(hips, s * 3, 32),
    ];
    g.fillStyle(armour.plate, 1).fillPoints(polygon(plate), true);
    trace(g, [plate[2], plate[3]], 2, armour.trim);
  }
  const top = shoulder.y - 4,
    bottom = hips.y - 3;
  g.fillStyle(armour.plate, 1).fillPoints(
    polygon([
      { x: x - 17, y: top },
      { x: x + 17, y: top },
      { x: x + 19, y: bottom },
      { x: x - 19, y: bottom },
    ]),
    true,
  );
  const chest = top + (bottom - top) * 0.45;
  trace(
    g,
    [
      { x: x - 17.5, y: chest },
      { x: x + 17.5, y: chest },
    ],
    1.5,
    PLATE.seam,
  );
  trace(
    g,
    [
      { x: x - 17, y: top },
      { x: x + 17, y: top },
    ],
    3,
    armour.trim,
  );
}

/** Bracers and shoulder guards drawn over the arms of an armoured guard. */
export function drawArmourOverArms(
  g: InkPen,
  armour: Armour,
  shoulder: Point,
  lean: number,
  stretch: number,
  arms: readonly [origin: Point, limb: Limb, wrist: Point][],
) {
  for (const [origin, limb, wrist] of arms) {
    const elbow = end(origin, limb.upper + lean, UPPER_ARM * (1 + stretch)),
      along = (t: number): Point => ({
        x: elbow.x + (wrist.x - elbow.x) * t,
        y: elbow.y + (wrist.y - elbow.y) * t,
      });
    trace(g, [along(0.3), along(0.72)], 16, armour.plate);
  }
  for (const s of [-1, 1])
    g.fillStyle(armour.plate, 1).fillEllipse(
      shoulder.x + s * 21,
      shoulder.y + 1,
      25,
      19,
    );
}

/** A watchman's short mantle, round the shoulders and down to the chest. */
export function drawMantle(g: InkPen, watch: Watch, shoulder: Point) {
  const from = (dx: number, dy: number): Point => ({
    x: shoulder.x + dx,
    y: shoulder.y + dy,
  });
  const hem = curve(from(30, 20), from(0, 31), from(-30, 20));
  g.fillStyle(watch.mantle, 1).fillPoints(
    polygon([...curve(from(-25, -9), from(0, -20), from(25, -9)), ...hem]),
    true,
  );
  trace(g, hem, 2.5, watch.hem);
}

/** A watchman's bamboo hat: a wide cone, its ribs and brim picked out. */
export function drawWatchHat(g: InkPen, watch: Watch, head: Point) {
  const from = (dx: number, dy: number): Point => ({
    x: head.x + dx,
    y: head.y + dy,
  });
  const brim = curve(from(37, -6), from(0, 2), from(-37, -6));
  g.fillStyle(watch.hat, 1).fillPoints(
    polygon([from(-37, -6), from(0, -42), ...brim.slice(0, -1)]),
    true,
  );
  trace(g, brim, 2.5, watch.rim);
  for (const [top, foot] of [
    [from(-12, -30), from(-20, -8)],
    [from(0, -40), from(0, -3)],
    [from(12, -30), from(20, -8)],
  ])
    trace(g, [top, foot], 1.4, watch.rim);
}

/** Tongs, hot iron, glow and sparks on the smith's anvil. */
export function drawForgeWork(
  g: InkPen,
  hand: Point,
  blow: number,
  age: number,
) {
  const piece = FORGE.piece,
    struck = blow > 0.9;
  for (const dy of [-3, 3])
    g.capsule(hand.x - 5, hand.y + dy, piece.x - 8, piece.y, 3, FORGE.tongs);
  g.fillStyle(FORGE.glow, struck ? 0.5 : 0.28).fillCircle(
    piece.x,
    piece.y,
    struck ? 17 : 12,
  );
  g.capsule(piece.x - 9, piece.y, piece.x + 10, piece.y, 6.5, FORGE.hot);
  g.capsule(piece.x - 6, piece.y, piece.x + 7, piece.y, 2.5, FORGE.core);
  if (!struck) return;
  const beat = Math.floor(age / HAMMER_SECONDS);
  for (let i = 0; i < 5; i++) {
    const angle =
        -Math.PI * (0.15 + 0.175 * i) + (((beat * 7 + i) % 3) - 1) * 0.12,
      from = 10 + ((beat + i) % 2) * 4,
      to = from + 8 + ((beat * 3 + i) % 3) * 4;
    g.capsule(
      piece.x + Math.cos(angle) * from,
      piece.y + Math.sin(angle) * from,
      piece.x + Math.cos(angle) * to,
      piece.y + Math.sin(angle) * to,
      2,
      FORGE.spark,
      0.8,
    );
  }
}

/** The smith's leather apron, side-on. */
export function drawSmithApron(
  g: InkPen,
  smith: Smith,
  hips: Point,
  shoulder: Point,
) {
  const from = (o: Point, dx: number, dy: number): Point => ({
    x: o.x + dx,
    y: o.y + dy,
  });
  const top = from(shoulder, 23, 16),
    belly = from(hips, 28, 2),
    hem = { x: hips.x + 25, y: -38 },
    back = { x: hips.x - 3, y: -40 },
    waist = from(hips, -5, 2);
  g.fillStyle(smith.apron, 1).fillPoints(
    polygon([top, from(shoulder, 2, 4), waist, back, hem, belly]),
    true,
  );
  trace(g, [top, belly, hem, back], 2.5, smith.edge);
  trace(g, [from(shoulder, 8, 8), from(shoulder, 0, -14)], 3.5, smith.edge);
}

/** Two sheathed swords crossed on the dealer's back, hilts up. */
export function drawDealerBack(g: InkPen, shoulder: Point) {
  for (const s of [-1, 1]) {
    const tip = { x: shoulder.x - s * 22, y: shoulder.y + 36 },
      mouth = { x: shoulder.x + s * 32, y: shoulder.y - 19 },
      pommel = { x: shoulder.x + s * 43, y: shoulder.y - 32 };
    trace(g, [tip, mouth], 7, DEALER.sheath);
    trace(g, [mouth, pommel], 5, DEALER.grip);
    g.fillStyle(DEALER.fitting, 1)
      .fillCircle(pommel.x, pommel.y, 3.6)
      .fillCircle(mouth.x, mouth.y, 4.2);
  }
}

/** The arms dealer's jerkin, belt, purse, arms and planted sword. */
export function drawDealer(
  g: InkPen,
  dealer: Dealer,
  hips: Point,
  shoulder: Point,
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
  g.fillStyle(dealer.jerkin, 1).fillPoints(
    polygon([
      from(shoulder, -18, -5),
      from(shoulder, 18, -5),
      at(20, hips.y + 5),
      at(-20, hips.y + 5),
    ]),
    true,
  );
  line([from(shoulder, 0, -5), at(0, hips.y + 5)], 2, dealer.edge);
  for (const s of [-1, 1]) {
    g.fillStyle(dealer.jerkin, 1).fillPoints(
      polygon([
        ...curve(
          from(shoulder, s * 26, -8),
          from(shoulder, s * 17, -14),
          from(shoulder, s * 8, -6),
        ),
        ...curve(
          from(shoulder, s * 10, 6),
          from(shoulder, s * 18, 2),
          from(shoulder, s * 27, 8),
        ),
      ]),
      true,
    );
    g.fillStyle(DEALER.fitting, 1);
    for (let i = 0; i < 5; i++)
      g.fillCircle(
        x + s * 9,
        shoulder.y + 8 + ((hips.y - 4 - shoulder.y - 8) * i) / 4,
        2,
      );
  }
  line([at(-20, hips.y + 4), at(20, hips.y + 4)], 7, DEALER.sheath);
  g.fillStyle(DEALER.purse, 1).fillCircle(x - 14, hips.y + 14, 7.5);
  line([at(-14, hips.y + 5), at(-14, hips.y + 8)], 3, DEALER.sheath);
  line(
    [from(shoulder, -17, 0), at(-23, hips.y - 16), at(-25, hips.y + 19)],
    13,
    LIMB,
  );
  line([at(-24, hips.y + 3), at(-25, hips.y + 9)], 14, dealer.edge);
  g.fillStyle(LIMB, 1).fillCircle(x - 25, hips.y + 21, 8.6);
  const tip = at(43, -1),
    pommel = at(66 + 2 * fidget, hips.y - 18),
    length = Math.hypot(tip.x - pommel.x, tip.y - pommel.y),
    along = {
      x: (tip.x - pommel.x) / length,
      y: (tip.y - pommel.y) / length,
    },
    guard = from(pommel, along.x * 28, along.y * 28),
    quillon = (side: number) =>
      from(guard, -along.y * 20 * side, along.x * 20 * side);
  const wrist = from(guard, 2, -9),
    palm = from(guard, 14, -1);
  line(
    [from(shoulder, 17, 0), at(40 + fidget, hips.y - 12), wrist, palm],
    13,
    LIMB,
  );
  g.fillStyle(LIMB, 1).fillCircle(palm.x + 2, palm.y + 3, 8.6);
  line([guard, tip], 8.5, DEALER.steel);
  line([pommel, guard], 6, DEALER.grip);
  line([quillon(-1), quillon(1)], 6.5, DEALER.fitting);
  g.fillStyle(DEALER.fitting, 1).fillCircle(pommel.x, pommel.y, 5.5);
  g.fillStyle(DEALER.grip, 1).fillCircle(pommel.x, pommel.y, 2.6);
}

/** The dealer's round cap, a band in the jerkin's colour and a button. */
export function drawDealerCap(g: InkPen, dealer: Dealer, head: Point) {
  const from = (dx: number, dy: number): Point => ({
    x: head.x + dx,
    y: head.y + dy,
  });
  g.fillStyle(dealer.cap, 1).fillPoints(
    polygon(curve(from(-21, -5), from(0, -42), from(21, -5))),
    true,
  );
  trace(g, [from(-21, -5), from(21, -5)], 4, dealer.jerkin);
  g.fillStyle(DEALER.fitting, 1).fillCircle(head.x, head.y - 23, 3.5);
}
