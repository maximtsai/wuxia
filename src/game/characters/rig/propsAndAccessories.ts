import type { EnemyLook } from '../../../content/enemies';
import type { Point } from '../kinematics';
import type { NpcProp, Outfit } from '../npcPresentation';
import { SPEAR_LIFT } from '../outfitMotion';
import { drawForgeWork } from './outfits/overlays';
import { INK, mixColor, polygon, type InkPen } from './pen';

const BRUSH_HANDLE = 0x5f4528;

/** Shield held on the off-hand for enemy types with `accessory: 'shield'`. */
export function drawEnemyShield(
  g: InkPen,
  backHand: Point,
  accent: number,
  light: number,
) {
  g.fillStyle(accent, 1).fillCircle(backHand.x, backHand.y, 24);
  g.lineStyle(4, light, 1).strokeCircle(backHand.x, backHand.y, 24);
  g.fillStyle(light, 1).fillCircle(backHand.x, backHand.y, 6);
}

/** One plain held object identifies a service without adding clothing detail. */
export function drawNpcProp(
  g: InkPen,
  prop: NpcProp | null,
  outfit: Outfit | null,
  hand: Point,
  backHand: Point,
  blow: number,
  age: number,
  raise: number,
) {
  if (!prop) return;
  const { x, y } = hand;
  if (prop === 'hammer') {
    const sledge = outfit?.kind === 'smith',
      haft = sledge ? 36 : 28,
      w = sledge ? 46 : 34,
      h = sledge ? 25 : 18;
    if (sledge) drawForgeWork(g, backHand, blow, age);
    const turn = ((sledge ? 95 * blow : 0) * Math.PI) / 180,
      dir = { x: Math.sin(turn), y: -Math.cos(turn) },
      across = { x: Math.cos(turn), y: Math.sin(turn) },
      reach = haft + h / 2 - 3,
      centre = { x: x + dir.x * reach, y: y + dir.y * reach },
      corner = (a: number, d: number): Point => ({
        x: centre.x + (across.x * a * w) / 2 + (dir.x * d * h) / 2,
        y: centre.y + (across.y * a * w) / 2 + (dir.y * d * h) / 2,
      }),
      box = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
    g.capsule(
      x - dir.x * 8,
      y - dir.y * 8,
      centre.x,
      centre.y,
      sledge ? 6 : 5,
      0x8f6841,
    );
    g.fillStyle(0x85857a, 1).fillPoints(polygon(box), true);
    for (let i = 0; i < box.length; i++) {
      const q = box[i],
        next = box[(i + 1) % box.length];
      g.capsule(q.x, q.y, next.x, next.y, 3, 0x30251d);
    }
  } else if (prop === 'brush') {
    g.capsule(x - 8, y - 18, x + 10, y + 16, 3.3, BRUSH_HANDLE);
    g.capsule(x + 10, y + 16, x + 13, y + 22, 4, INK);
  } else if (prop === 'scroll') {
    const middle = { x: (x + backHand.x) / 2, y: (y + backHand.y) / 2 - 9 };
    g.fillStyle(0xe4cfa0).fillRect(middle.x - 22, middle.y - 12, 44, 22);
    g.lineStyle(3, 0x715033).strokeRect(middle.x - 22, middle.y - 12, 44, 22);
    g.fillStyle(0xc2a572).fillRoundedRect(
      middle.x - 25,
      middle.y - 15,
      7,
      28,
      3,
    );
    g.fillRoundedRect(middle.x + 18, middle.y - 15, 7, 28, 3);
    g.lineStyle(1.5, 0x9d835d).lineBetween(
      middle.x - 9,
      middle.y - 4,
      middle.x + 10,
      middle.y - 4,
    );
  } else if (prop === 'bowl') {
    g.fillStyle(0xcdb88a).fillTriangle(x - 18, y - 9, x + 18, y - 9, x, y + 8);
    g.lineStyle(3, 0x493323).strokeTriangle(
      x - 18,
      y - 9,
      x + 18,
      y - 9,
      x,
      y + 8,
    );
    g.fillStyle(0x705035).fillEllipse(x, y - 9, 34, 9);
  } else if (prop === 'bottle') {
    g.fillStyle(0x8b9b72).fillRoundedRect(x - 8, y - 24, 17, 23, 5);
    g.lineStyle(2.5, 0x303323).strokeRoundedRect(x - 8, y - 24, 17, 23, 5);
    g.fillStyle(0xd5bc87).fillRect(x - 4, y - 32, 9, 10);
  } else if (prop === 'sword') {
    const tip = { x: -48, y: 17 },
      mouth = { x: 24, y: 13 },
      pommel = { x: 47, y: 11.7 };
    g.lineStyle(7, 0x3a2a1c).lineBetween(tip.x, tip.y, mouth.x, mouth.y);
    g.lineStyle(7, 0xc9973f).lineBetween(16, 13.4, 21, 13.2);
    g.lineStyle(5, 0xb6473c).lineBetween(
      mouth.x + 3,
      mouth.y - 0.2,
      pommel.x,
      pommel.y,
    );
    g.lineStyle(4, 0xc9973f).lineBetween(
      mouth.x + 1,
      mouth.y - 6,
      mouth.x + 3,
      mouth.y + 6,
    );
    g.fillStyle(0xc9973f).fillCircle(pommel.x, pommel.y, 3.5);
  } else if (prop === 'staff') {
    g.lineStyle(5, 0x77543a).lineBetween(x + 2, y - 76, x + 2, y + 126);
    g.fillStyle(0xc9b88c).fillTriangle(
      x - 4,
      y - 75,
      x + 8,
      y - 75,
      x + 2,
      y - 94,
    );
  } else if (prop === 'spear') {
    const lift = SPEAR_LIFT * raise,
      top = -300 - lift;
    g.lineStyle(8, 0x77543a).lineBetween(x + 2, -lift, x + 2, top);
    g.fillStyle(0xd9dde0).fillTriangle(
      x - 8,
      top + 2,
      x + 12,
      top + 2,
      x + 2,
      top - 46,
    );
    g.fillStyle(0xb6473c).fillRect(x - 5, top + 2, 14, 10);
    for (const [dx, sway, length] of [
      [-2, -3, 28],
      [2, 0, 32],
      [6, 3, 27],
    ])
      g.lineStyle(3, 0xb6473c).lineBetween(
        x + dx,
        top + 10,
        x + dx + sway,
        top + 10 + length,
      );
  }
}

/** The upper half of a circle round the head, lifted by `rise`: a cap's crown. */
const dome = (head: Point, radius: number, rise: number) =>
  polygon(
    Array.from({ length: 11 }, (_, i) => {
      const a = Math.PI + (Math.PI * i) / 10;
      return {
        x: head.x + Math.cos(a) * radius,
        y: head.y + rise + Math.sin(a) * radius,
      };
    }),
  );

/** Masks, hats, hoods, topknots and horns, drawn over the head. */
export function drawAccessory(
  g: InkPen,
  kind: EnemyLook['accessory'] | undefined,
  head: Point,
  cloth: number,
  light: number,
  black: number,
) {
  if (kind === 'mask') {
    g.fillStyle(0xe9e2cf, 1).fillEllipse(head.x + 7, head.y + 2, 24, 28);
    g.fillStyle(black, 1).fillRect(head.x + 6, head.y - 3, 13, 3);
  } else if (kind === 'strawhat') {
    g.fillStyle(0xc9a466, 1).fillTriangle(
      head.x - 42,
      head.y - 8,
      head.x + 42,
      head.y - 8,
      head.x,
      head.y - 36,
    );
    g.lineStyle(3, 0x8a6a3a, 1).lineBetween(
      head.x - 42,
      head.y - 8,
      head.x + 42,
      head.y - 8,
    );
  } else if (kind === 'cap') {
    g.fillStyle(cloth, 1).fillRect(head.x - 14, head.y - 31, 28, 14);
    g.fillStyle(black, 1).fillRect(head.x - 22, head.y - 34, 44, 5);
  } else if (kind === 'hood') {
    g.fillStyle(cloth, 1).fillCircle(head.x - 3, head.y - 1, 26);
    g.fillTriangle(
      head.x - 26,
      head.y,
      head.x - 6,
      head.y + 22,
      head.x - 30,
      head.y + 30,
    );
    g.fillStyle(black, 1).fillCircle(head.x + 6, head.y + 2, 15);
  } else if (kind === 'bandana') {
    // Cloth over the top of the head, above the band and its tails.
    g.fillStyle(cloth, 1).fillPoints(dome(head, 22.5, -2), true);
  } else if (kind === 'cowl') {
    // A hood, and a scarf drawn up over the lower face.
    g.fillStyle(cloth, 1).fillCircle(head.x - 3, head.y - 1, 26);
    g.fillTriangle(
      head.x - 26,
      head.y,
      head.x - 6,
      head.y + 22,
      head.x - 30,
      head.y + 30,
    );
    g.fillStyle(black, 1).fillCircle(head.x + 6, head.y + 2, 15);
    g.fillStyle(light, 1).fillPoints(
      polygon([
        { x: head.x - 2, y: head.y + 5 },
        { x: head.x + 22, y: head.y + 2 },
        { x: head.x + 21, y: head.y + 15 },
        { x: head.x + 1, y: head.y + 18 },
      ]),
      true,
    );
  } else if (kind === 'ironhat') {
    // A round iron hat with a wide brim.
    g.fillStyle(0x8a9299, 1).fillPoints(dome(head, 23.5, -3), true);
    g.capsule(head.x - 32, head.y - 3, head.x + 34, head.y - 1, 5, 0x5d656c);
  } else if (kind === 'tallhat') {
    // A tall scholar's hat, a band in the fighter's highlight.
    g.fillStyle(mixColor(cloth, INK, 0.35), 1).fillPoints(
      polygon([
        { x: head.x - 15, y: head.y - 15 },
        { x: head.x - 11, y: head.y - 58 },
        { x: head.x + 13, y: head.y - 58 },
        { x: head.x + 15, y: head.y - 13 },
      ]),
      true,
    );
    g.capsule(head.x - 15, head.y - 19, head.x + 15, head.y - 17, 5, light);
  } else if (kind === 'topknot') {
    g.fillStyle(black, 1).fillCircle(head.x - 3, head.y - 25, 8);
    g.lineStyle(3, cloth, 1).lineBetween(
      head.x - 9,
      head.y - 19,
      head.x + 3,
      head.y - 19,
    );
  } else if (kind === 'horns') {
    g.fillStyle(0xe9e2cf, 1)
      .fillTriangle(
        head.x - 14,
        head.y - 14,
        head.x - 5,
        head.y - 18,
        head.x - 20,
        head.y - 42,
      )
      .fillTriangle(
        head.x + 4,
        head.y - 18,
        head.x + 13,
        head.y - 14,
        head.x + 18,
        head.y - 42,
      );
    g.lineStyle(2, light, 0.6).strokeCircle(head.x, head.y, 22);
  }
}
