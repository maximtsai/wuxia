import type { Point } from '../../kinematics';
import type { Robe } from '../../npcPresentation';
import { gourdHand } from '../../outfitMotion';
import { curve, INK, polygon, trace, type InkPen } from '../pen';

const SAGE = { gourd: 0xd39a3d, beard: 0xe6e1d3, pin: 0xe3b23c };
const MASTER = { wood: 0xa67c45, handle: 0x3a2a1c, pin: 0x77543a };
const PHYSICIAN = {
  bowl: 0xe9e3cf,
  lip: 0xb9a27c,
  steam: 0xfbf6ea,
  strap: 0x77543a,
  box: 0x8a5f3c,
  clasp: 0xc9973f,
};

/**
 * A robe over the forward-facing figure (`lady`, `master`, `physician`, `sage`),
 * drawn after the body and before the head.
 */
export function drawRobe(
  g: InkPen,
  robe: Robe,
  hips: Point,
  shoulder: Point,
  head: Point,
  attention: number,
  fidget: number,
  age: number,
  still: boolean,
) {
  const x = hips.x,
    lady = robe.cut === 'lady';
  const at = (dx: number, y: number): Point => ({ x: x + dx, y });
  const from = (o: Point, dx: number, dy: number): Point => ({
    x: o.x + dx,
    y: o.y + dy,
  });
  const line = (points: Point[], width: number, color: number) =>
    trace(g, points, width, color);

  if (lady)
    g.fillStyle(INK, 1).fillRoundedRect(
      head.x - 19,
      head.y,
      38,
      shoulder.y + 14 - head.y,
      6,
    );
  else if (robe.cut === 'sage')
    g.fillStyle(INK, 1).fillPoints(
      polygon([
        from(head, -16, -13),
        ...curve(from(head, -13, -34), from(head, 0, -40), from(head, 13, -34)),
        from(head, 16, -13),
      ]),
      true,
    );
  if (robe.cut === 'master') {
    line([at(-44, hips.y + 57), at(-16, hips.y - 13)], 6, MASTER.wood);
    line([at(-16, hips.y - 13), at(-10, hips.y - 29)], 6, MASTER.handle);
  }
  line([at(0, hips.y - 6), shoulder], 22, robe.top);

  const waist = hips.y - 8,
    hem = -12;
  const side = (s: number) =>
    curve(at(s * 11, waist), at(s * 24, -60), at(s * 33, hem));
  g.fillStyle(robe.skirt, 1).fillPoints(
    polygon([
      ...side(-1),
      ...curve(at(-33, hem), at(0, 0), at(33, hem)).slice(1, -1),
      ...side(1).reverse(),
    ]),
    true,
  );
  line(curve(at(-4, hips.y + 8), at(-8, -54), at(-13, -17)), 1.6, robe.fold);
  line(curve(at(5, hips.y + 8), at(9, -54), at(15, -16)), 1.6, robe.fold);
  line(curve(at(-29.5, -19), at(0, -7), at(29.5, -19)), 4, robe.trim);
  line(curve(at(-29, -28), at(0, -16), at(29, -28)), 1.5, robe.trim);
  const collar = () =>
    line(
      [from(shoulder, -8, -3), from(shoulder, 0, 19), from(shoulder, 8, -3)],
      3,
      robe.trim,
    );

  if (lady) {
    line(
      curve(at(-2, hips.y + 2), at(-4, hips.y + 24), at(-2, hips.y + 44)),
      4,
      robe.tie,
    );
    line(
      curve(at(3, hips.y + 2), at(8, hips.y + 22), at(8, hips.y + 38)),
      4,
      robe.tie,
    );
    for (const s of [-1, 1]) {
      const tip = at(s * 32 + 3 * fidget, hips.y + 36 - Math.abs(fidget) * 2),
        opening = curve(tip, at(s * 15, hips.y + 26), at(s, hips.y + 4));
      g.fillStyle(robe.top, 1).fillPoints(
        polygon([
          from(shoulder, s * 11, -5),
          ...curve(from(shoulder, s * 30, 34), at(s * 35, hips.y + 6), tip),
          ...opening.slice(1),
          at(s, hips.y - 12),
        ]),
        true,
      );
      line(opening, 3, robe.trim);
    }
    collar();
    g.fillStyle(INK, 1).fillCircle(x, hips.y + 3, 5);
    line(
      curve(
        from(head, 16, 12),
        from(head, 20, 36),
        from(head, 14 + 2 * fidget, 62),
      ),
      7,
      INK,
    );
    g.fillStyle(robe.trim, 1).fillRoundedRect(
      head.x + 9,
      head.y + 58,
      10,
      5,
      2,
    );
    return;
  }

  if (robe.cut === 'master') {
    for (const s of [-1, 1]) {
      const cuff = at(s * (37 + 2 * fidget), hips.y + 28);
      g.fillStyle(robe.top, 1).fillPoints(
        polygon([
          from(shoulder, s * 11, -7),
          ...curve(from(shoulder, s * 31, 30), at(s * 39, hips.y + 4), cuff),
          ...curve(
            at(s * 19, hips.y + 24),
            at(s * 14, hips.y + 4),
            from(shoulder, s * 12, 36),
          ),
        ]),
        true,
      );
      line([cuff, at(s * 19, hips.y + 24)], 3, robe.trim);
    }
    line([at(-11, waist), at(11, waist)], 6, robe.trim);
    line([at(5, hips.y - 6), at(8, hips.y + 18)], 4, robe.tie);
    collar();
    return;
  }

  // Left sleeve hangs at his side.
  g.fillStyle(robe.top, 1).fillPoints(
    polygon([
      from(shoulder, -11, -7),
      ...curve(
        from(shoulder, -31, 30),
        at(-39, hips.y + 4),
        at(-37, hips.y + 28),
      ),
      ...curve(
        at(-19, hips.y + 24),
        at(-14, hips.y + 4),
        from(shoulder, -12, 36),
      ),
    ]),
    true,
  );
  line([at(-37, hips.y + 28), at(-19, hips.y + 24)], 3, robe.trim);
  g.fillStyle(INK, 1).fillCircle(x - 28, hips.y + 30, 6);

  if (robe.cut === 'physician') {
    line([from(shoulder, 13, -3), at(-20, hips.y - 2)], 4, PHYSICIAN.strap);
    g.fillStyle(PHYSICIAN.box, 1).fillRoundedRect(
      x - 40,
      hips.y - 6,
      20,
      18,
      3,
    );
    g.fillStyle(PHYSICIAN.clasp, 1).fillCircle(x - 30, hips.y + 3, 3.5);
    line([at(-11, waist), at(11, waist)], 6, robe.trim);
    line([at(-5, hips.y - 6), at(-8, hips.y + 18)], 4, robe.trim);
    collar();
    const cup = from(
      shoulder,
      13 - 2 * attention + 1.5 * fidget,
      37 - 5 * attention,
    );
    line(
      [from(shoulder, 15, 0), from(shoulder, 30, 29 - 2 * attention), cup],
      17,
      robe.top,
    );
    g.fillStyle(INK, 1).fillCircle(cup.x, cup.y, 7.5);
    const bowl = from(cup, 1, -7);
    g.fillStyle(PHYSICIAN.bowl, 1).fillPoints(
      polygon(curve(from(bowl, -13, 0), from(bowl, 0, 19), from(bowl, 13, 0))),
      true,
    );
    line([from(bowl, -13, 0), from(bowl, 13, 0)], 2.5, PHYSICIAN.lip);
    for (const [dx, phase] of [
      [-4, 0],
      [5, 1.7],
    ]) {
      const sway = still ? 0 : Math.sin(age * 2.2 + phase) * 2.5,
        wisp = curve(
          from(bowl, dx, -5),
          from(bowl, dx - 5 + sway, -14),
          from(bowl, dx + sway * 0.5, -24),
          5,
        );
      for (let i = 1; i < wisp.length; i++)
        g.capsule(
          wisp[i - 1].x,
          wisp[i - 1].y,
          wisp[i].x,
          wisp[i].y,
          2.2,
          PHYSICIAN.steam,
          0.7,
        );
    }
    return;
  }

  // Sage: raised arm with hanging sleeve and elixir gourd.
  const held = gourdHand(attention),
    hand = from(shoulder, held.x, held.y),
    cuff = from(hand, 6, 5);
  line(
    [from(shoulder, 15, 0), from(shoulder, 30, 31 - 2 * attention), hand],
    17,
    robe.top,
  );
  g.fillStyle(robe.top, 1).fillPoints(
    polygon([
      from(shoulder, 25, 30),
      cuff,
      ...curve(
        from(shoulder, 48, 46),
        from(shoulder, 39, 55),
        from(shoulder, 30, 50),
      ),
    ]),
    true,
  );
  line([cuff, from(shoulder, 48, 46)], 3, robe.trim);
  line([at(-11, waist), at(11, waist)], 6, robe.trim);
  line([at(4, hips.y - 6), at(5, hips.y + 12)], 3, robe.tie);
  collar();
  g.fillStyle(INK, 1).fillCircle(hand.x, hand.y, 7.5);
  g.fillStyle(SAGE.gourd, 1)
    .fillCircle(hand.x + 1, hand.y - 13, 9.5)
    .fillCircle(hand.x + 1, hand.y - 27, 6.2);
  line([from(hand, -5, -21), from(hand, 7, -21)], 2.5, robe.tie);
  g.fillStyle(robe.tie, 1).fillRoundedRect(hand.x - 1.5, hand.y - 37, 5, 5, 1);
}

/** What a robed figure wears on the head, drawn over it. */
export function drawRobeHead(
  g: InkPen,
  robe: Robe,
  head: Point,
  fidget: number,
) {
  const from = (dx: number, dy: number): Point => ({
    x: head.x + dx,
    y: head.y + dy,
  });
  if (robe.cut === 'lady') {
    const at = from(-17, -15);
    g.fillStyle(robe.trim, 1);
    for (let k = 0; k < 5; k++)
      g.fillCircle(
        at.x + 4.6 * Math.cos((k * Math.PI * 2) / 5),
        at.y + 4.6 * Math.sin((k * Math.PI * 2) / 5),
        3.4,
      );
    g.fillStyle(robe.tie, 1).fillCircle(at.x, at.y, 2.4);
    return;
  }
  if (robe.cut === 'master') {
    trace(g, [from(-19, -2), from(19, -2)], 6, robe.trim);
    g.fillStyle(robe.trim, 1).fillCircle(head.x, head.y - 25, 9);
    trace(g, [from(-12, -27), from(12, -23)], 2.5, MASTER.pin);
    return;
  }
  if (robe.cut === 'physician') {
    g.fillStyle(robe.trim, 1).fillPoints(
      polygon([
        from(-21, -1),
        ...curve(from(-21, -8), from(0, -38), from(21, -8)),
        from(21, -1),
      ]),
      true,
    );
    trace(g, [from(-21, -1), from(21, -1)], 2.5, robe.tie);
    trace(g, [from(17, -3), from(27, 7)], 3.5, robe.trim);
    trace(g, [from(19, -3), from(25, 15)], 3.5, robe.trim);
    return;
  }
  trace(g, [from(-25, -22), from(25, -22)], 3, SAGE.pin);
  g.fillStyle(SAGE.beard, 1).fillPoints(
    polygon([
      ...curve(from(-8, 13), from(0, 20), from(8, 13)),
      from(1.5 + 3 * fidget, 60),
      from(-1.5 + 3 * fidget, 60),
    ]),
    true,
  );
  for (const s of [-1, 1])
    trace(
      g,
      curve(
        from(s * 2, 10),
        from(s * 9, 13 - 2 * fidget),
        from(s * (13 + fidget), 26 - 4 * fidget),
      ),
      2.6,
      SAGE.beard,
    );
}
