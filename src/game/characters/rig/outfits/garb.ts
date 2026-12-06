import type { EnemyLook } from '../../../../content/enemies';
import type { Point } from '../../kinematics';
import type { Foot } from '../../poses/gaits';
import type { Limb } from '../../poses/stances';
import {
  curve,
  end,
  INK,
  mixColor,
  polygon,
  trace,
  UPPER_ARM,
  type InkPen,
} from '../pen';

/**
 * Clothes on a side-on fighter (`EnemyLook.garb`). Unlike the outfits of the
 * people in the rooms, these are worn through every attack, hit and fall, so
 * each is a few plain shapes hung on the moving body: placed along the spine
 * from hips to shoulders, they pitch with the lean of a crouch or a blow.
 * Kept to bold shapes in the fighter's own colours.
 */

const STEEL = 0x8a9299,
  STEEL_EDGE = 0x5d656c,
  // Bracers sit on a black forearm, so they are lighter, and inked round.
  BRACER = 0xbcc5cc,
  PAPER_SLIP = 0xf1e2c4,
  // A tower shield: oak planks, iron fittings.
  OAK = 0x8a5a32,
  OAK_LIGHT = 0xa06c3e,
  OAK_DARK = 0x5a3a1f,
  IRON = 0x4f5860,
  RIVET = 0xa9b2b9;

/**
 * A point by the spine: `up` is how far from hips (0) to shoulders (1),
 * `out` how far in front of it (behind when negative), in rig units.
 */
const along = (hips: Point, shoulder: Point) => {
  const dx = shoulder.x - hips.x,
    dy = shoulder.y - hips.y,
    length = Math.hypot(dx, dy) || 1,
    // The spine turned a quarter toward the way the figure faces.
    fx = -dy / length,
    fy = dx / length;
  return (up: number, out: number): Point => ({
    x: hips.x + dx * up + fx * out,
    y: hips.y + dy * up + fy * out,
  });
};

/**
 * What goes over the torso and legs, under the near arm: called once the
 * body is drawn. `feet` gives a robe's skirt the width of the stance.
 */
export function drawGarb(
  g: InkPen,
  look: EnemyLook,
  hips: Point,
  shoulder: Point,
  feet: { near: Foot; far: Foot },
) {
  const on = along(hips, shoulder),
    cloth = look.cloth,
    shade = mixColor(cloth, INK, 0.3),
    edge = mixColor(cloth, INK, 0.58);
  if (look.garb === 'vest') {
    // A sleeveless hide vest, its lower edge ragged.
    g.fillStyle(shade, 1).fillPoints(
      polygon([
        on(1.03, 12),
        on(0, 14),
        on(-0.08, 9),
        on(0, 4),
        on(-0.08, -1),
        on(0, -6),
        on(-0.08, -10),
        on(0, -13),
        on(1.03, -12),
      ]),
      true,
    );
    trace(g, [on(1.03, 12), on(0, 14)], 2.5, edge);
    trace(g, [on(0.92, 4), on(0.16, 5)], 2, cloth);
  } else if (look.garb === 'cloak') {
    // A short cape off the shoulders, hanging to the small of the back.
    const hem = [on(0.4, -31), on(0.28, -14), on(0.62, 2)];
    g.fillStyle(shade, 1).fillPoints(
      polygon([on(1.07, 9), on(1.08, -11), ...hem]),
      true,
    );
    trace(g, hem, 2.5, edge);
    // The purse he has not yet lost.
    const purse = on(0.02, -8);
    g.fillStyle(look.accent, 1).fillCircle(purse.x, purse.y + 9, 6.5);
  } else if (look.garb === 'plate') {
    // A breastplate, one seam across it.
    const plate = [on(1.02, 13), on(1.03, -12), on(0.07, -13), on(0.06, 14)];
    g.fillStyle(STEEL, 1).fillPoints(polygon(plate), true);
    trace(g, [plate[0], plate[3], plate[2]], 2.5, STEEL_EDGE);
    trace(g, [on(0.54, 13), on(0.55, -12)], 1.5, STEEL_EDGE);
  } else if (look.garb === 'robe') {
    // A long robe: the body, then a skirt to the ankles as wide as the
    // stance, with slips of charm paper at the belt.
    const left = Math.min(feet.near.x, feet.far.x) - 11,
      right = Math.max(feet.near.x, feet.far.x) + 13,
      hem = -17;
    g.fillStyle(cloth, 1).fillPoints(
      polygon([
        on(1.03, 12),
        on(0.04, 14),
        { x: right, y: hem },
        { x: left, y: hem },
        on(0.04, -13),
        on(1.03, -12),
      ]),
      true,
    );
    trace(
      g,
      [
        { x: left, y: hem - 7 },
        { x: right, y: hem - 7 },
      ],
      3.5,
      look.accent,
    );
    trace(
      g,
      [on(0.96, 2), on(0.08, 3), { x: (left + right) / 2, y: hem }],
      2,
      edge,
    );
    const belt = on(0, 8);
    g.fillStyle(PAPER_SLIP, 1)
      .fillRect(belt.x - 4, belt.y + 3, 7, 17)
      .fillRect(belt.x + 6, belt.y + 5, 7, 17);
  } else if (look.garb === 'bands') {
    // Heavy prayer beads, hung round the neck and down onto the chest.
    const loop = curve(on(1.05, 11), on(0.5, 6), on(1.05, -11), 7);
    g.fillStyle(look.accent, 1);
    for (const bead of loop) g.fillCircle(bead.x, bead.y, 3.6);
  }
}

/**
 * What goes over the arms, called once both are drawn: the iron bands on
 * the forearms of the `bands` garb.
 */
export function drawGarbOverArms(
  g: InkPen,
  look: EnemyLook,
  lean: number,
  stretch: number,
  arms: readonly (readonly [
    origin: Point,
    limb: Limb,
    hand: Point,
    width: number,
  ])[],
) {
  if (look.garb !== 'bands') return;
  for (const [origin, limb, hand, width] of arms) {
    const elbow = end(origin, limb.upper + lean, UPPER_ARM * (1 + stretch)),
      at = (t: number): Point => ({
        x: elbow.x + (hand.x - elbow.x) * t,
        y: elbow.y + (hand.y - elbow.y) * t,
      });
    // An inked iron bracer from mid-forearm to the wrist, with two seams.
    trace(g, [at(0.42), at(0.84)], width + 6, INK);
    trace(g, [at(0.42), at(0.84)], width + 2, BRACER);
    // Seams: thin lines straight across the forearm.
    const length = Math.hypot(hand.x - elbow.x, hand.y - elbow.y) || 1,
      nx = -(hand.y - elbow.y) / length,
      ny = (hand.x - elbow.x) / length,
      half = width / 2;
    for (const t of [0.58, 0.72]) {
      const c = at(t);
      trace(
        g,
        [
          { x: c.x - nx * half, y: c.y - ny * half },
          { x: c.x + nx * half, y: c.y + ny * half },
        ],
        2.5,
        STEEL_EDGE,
      );
    }
  }
}

/**
 * A tall shield on the off-hand, for `shield: 'tower'`: three oak planks in
 * an iron rim, held by two iron bands riveted across them and an iron boss
 * over the grip. `fallen` lays it on its long side, for a bearer who is down.
 */
export function drawTowerShield(g: InkPen, backHand: Point, fallen: boolean) {
  const w = fallen ? 108 : 30,
    h = fallen ? 30 : 108,
    x = backHand.x - w / 2 + 5,
    y = fallen ? backHand.y - h + 4 : backHand.y - h / 2 + 6;
  // `across` 0..1 over the planks, `down` 0..1 along them, either way up.
  const at = (across: number, down: number): Point =>
    fallen
      ? { x: x + down * w, y: y + (1 - across) * h }
      : { x: x + across * w, y: y + down * h };
  g.fillStyle(IRON, 1).fillRoundedRect(x - 2.5, y - 2.5, w + 5, h + 5, 11);
  g.fillStyle(OAK, 1).fillRoundedRect(x, y, w, h, 9);
  // The middle plank catches the light; the seams and a little grain are dark.
  g.fillStyle(OAK_LIGHT, 1).fillPoints(
    polygon([
      at(1 / 3, 0.02),
      at(2 / 3, 0.02),
      at(2 / 3, 0.98),
      at(1 / 3, 0.98),
    ]),
    true,
  );
  for (const seam of [1 / 3, 2 / 3])
    trace(g, [at(seam, 0.05), at(seam, 0.95)], 1.8, OAK_DARK);
  trace(g, [at(0.17, 0.3), at(0.15, 0.42)], 1.2, OAK_DARK);
  trace(g, [at(0.5, 0.62), at(0.52, 0.74)], 1.2, OAK_DARK);
  trace(g, [at(0.84, 0.48), at(0.86, 0.58)], 1.2, OAK_DARK);
  for (const band of [0.17, 0.83]) {
    trace(g, [at(0.03, band), at(0.97, band)], 5, IRON);
    for (const rivet of [1 / 6, 1 / 2, 5 / 6]) {
      const r = at(rivet, band);
      g.fillStyle(RIVET, 1).fillCircle(r.x, r.y, 1.4);
    }
  }
  const boss = at(0.5, 0.5);
  g.fillStyle(IRON, 1).fillCircle(boss.x, boss.y, 8);
  g.fillStyle(RIVET, 1).fillCircle(boss.x - 2, boss.y - 2, 2.6);
}
