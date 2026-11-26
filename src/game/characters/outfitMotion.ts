/**
 * How dressed characters (outfits in npcPresentation.ts) move: they turn their
 * attention to a player who comes within reach, and fidget now and then when
 * left alone. Pure numbers; HumanoidRig does the timing and the drawing.
 */

type Point = { x: number; y: number };

/** Seconds to turn attention to the player, or away again. */
export const ATTENTION_SECONDS = 0.3;
/** Length of one idle fidget: a scratch, a twitch of the beard. */
export const FIDGET_SECONDS = 1.3;
/**
 * Seconds between fidgets: the first is the least, the second what chance may
 * add. They differ by outfit so two sellers in one room do not fidget in step.
 */
export const FIDGET_PAUSE = {
  cook: [4.5, 4],
  robe: [3.5, 6],
  watch: [6, 7],
  // Not used: the smith hammers steadily (`hammerBlow`), not now and then.
  smith: [3, 4],
  // An armoured guard shifts his staff, as the watchman does his spear.
  armour: [7, 9],
  // The dealer tips the sword he rests on the floor, and sets it straight.
  dealer: [5, 6],
  // The clerk writes a line every little while.
  clerk: [2.5, 4],
  // Not used: the mystic is always adrift (`mysticDrift`).
  mystic: [5, 5],
  // The scribe writes a line every little while.
  scribe: [2.5, 4],
  // A seated figure with a habit (the swordsman and his leg).
  rest: [7, 8],
} as const;
/** Seconds from one blow of the smith's hammer to the next. */
export const HAMMER_SECONDS = 1;
/**
 * The smith's hammer at `seconds`, repeating steadily: 0 held up at rest,
 * down to -0.3 as he draws it back, a quick swing to 1 on the iron, a
 * moment there, and up again.
 */
export function hammerBlow(seconds: number) {
  const t = (((seconds / HAMMER_SECONDS) % 1) + 1) % 1,
    ease = (u: number) => u * u * (3 - 2 * u);
  if (t < 0.3) return 0;
  if (t < 0.55) return -0.3 * ease((t - 0.3) / 0.25);
  if (t < 0.67) return -0.3 + 1.3 * ((t - 0.55) / 0.12) ** 2;
  if (t < 0.76) return 1;
  return 1 - ease((t - 0.76) / 0.24);
}
/**
 * The floating mystic at `seconds`, never still: `lift` is how far he hangs
 * off the floor in rig units, rising and sinking; `sway(k)` is a slow -1..1
 * wave for whatever drifts around him, a different one for each `k`, so the
 * silk and the charms never move in step.
 */
export function mysticDrift(seconds: number) {
  return {
    lift: 22 + 8 * Math.sin(seconds * 1.5),
    sway: (k: number) =>
      Math.sin(seconds * (0.9 + 0.23 * k) + k * 1.9) * 0.7 +
      Math.sin(seconds * (1.7 + 0.11 * k) + k * 0.8) * 0.3,
  };
}
/** Length of the swordsman's leg rub: slower than a fidget. */
export const RUB_SECONDS = 2.6;
/**
 * The leg rub across its 0..1 length. `press` (0..1) is how far he has bent
 * to the leg: down, held, and up again. `stroke` (-1..1) is the hand going
 * along the thigh and back, three times, only while he is bent to it.
 */
export function legRub(at: number) {
  if (at <= 0 || at >= 1) return { press: 0, stroke: 0 };
  const ease = (t: number) => t * t * (3 - 2 * t),
    press = at < 0.2 ? ease(at / 0.2) : at > 0.8 ? ease((1 - at) / 0.2) : 1;
  return { press, stroke: Math.sin(Math.PI * 6 * at) * press };
}

/** How far the watchman lifts his spear off the floor, in rig units. */
export const SPEAR_LIFT = 7;
/**
 * The watchman's fidget across its 0..1 length: he eases the spear up, holds
 * it a moment and sets it back down a little quicker. 0 on the floor, 1 at
 * the top, and zero outside the fidget.
 */
export function spearLift(at: number) {
  if (at <= 0 || at >= 0.82) return 0;
  const ease = (t: number) => t * t * (3 - 2 * t);
  if (at < 0.4) return ease(at / 0.4);
  if (at < 0.6) return 1;
  return 1 - ease((at - 0.6) / 0.22);
}

/**
 * A fidget's motion across its 0..1 length: a few quick back-and-forths that
 * swell and die away, within -1..1, and zero outside it.
 */
export const fidgetWave = (at: number) =>
  at < 0 || at > 1 ? 0 : Math.sin(Math.PI * at) * Math.sin(Math.PI * 8 * at);

const reach = (o: Point, angle: number, length: number): Point => ({
  x: o.x + Math.cos(angle) * length,
  y: o.y + Math.sin(angle) * length,
});

/**
 * The cook's ladle arm, as offsets from its shoulder joint (y down): hanging
 * at his side at 0, the ladle pointing at the floor, and swung up and out to
 * hold the ladle high at 1. `grip` and `neck` are the ends of the handle.
 */
export function ladleArm(attention: number) {
  const turn = (down: number, up: number) =>
    ((down + (up - down) * attention) * Math.PI) / 180;
  const elbow = reach({ x: 0, y: 0 }, turn(69, 57), 36 - 5 * attention),
    hand = reach(elbow, turn(86, -77), 30 - 3 * attention),
    ladle = turn(88, -85);
  return {
    elbow,
    hand,
    grip: reach(hand, ladle + Math.PI, 6),
    neck: reach(hand, ladle, 38),
    bowl: reach(hand, ladle, 46),
  };
}

/**
 * The sage's gourd hand, as an offset from the shoulder point: always held
 * up, and a little higher for someone at the stall.
 */
export const gourdHand = (attention: number): Point => ({
  x: 38 + 3 * attention,
  y: 13 - 14 * attention,
});
