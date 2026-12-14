/**
 * The quick brush stroke under "Begin journey" on the title screen, painted
 * with the brush engine the moment a class is chosen.
 */
import { reducedMotion } from '../characters/HumanoidRig';
import { brushPace, buildStroke, paintStroke, type Rgb } from './brush';

/** One fast flick of the brush. */
const SECONDS = 0.16;

function inkOf(el: HTMLElement): Rgb {
  const parts = getComputedStyle(el)
    .color.match(/[\d.]+/g)
    ?.map(Number);
  return parts && parts.length >= 3
    ? [parts[0], parts[1], parts[2]]
    : [243, 231, 203];
}

/**
 * Paints the stroke in the screen's `.begin-stroke` slot once a class is
 * selected: live when `play`, whole otherwise. A slot already painted is left
 * alone unless it is played again. `onFlick` is called as a live stroke
 * starts, with its length in seconds, for the sound.
 */
export function beginFlourish(
  root: HTMLElement,
  play: boolean,
  onFlick?: (seconds: number) => void,
) {
  const slot = root.querySelector<HTMLElement>('.begin-stroke'),
    begin = root.querySelector<HTMLButtonElement>('.class-begin');
  if (!slot || !begin || begin.getAttribute('aria-disabled') === 'true') return;
  if (slot.firstChild && !play) return;
  const scale = Math.min(2, window.devicePixelRatio || 1),
    w = slot.clientWidth,
    h = slot.clientHeight;
  if (!w || !h) return;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  slot.replaceChildren(canvas);
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);
  const stroke = buildStroke(
    {
      // A wet, level sweep under the middle of the button, lifting at the end.
      pts: [
        [h * 0.6, h * 0.54],
        [w * 0.3, h * 0.46],
        [w * 0.68, h * 0.54],
        [w - h * 0.6, h * 0.46],
      ],
      width: h * 0.8,
      profile: [
        [0, 0.6],
        [0.1, 1],
        [0.6, 0.92],
        [1, 0.42],
      ],
      seed: 23,
      dry: 0.55,
      dryFrom: 0.6,
      flecks: 3,
      duration: SECONDS,
    },
    inkOf(slot),
    scale,
  );
  if (!play || reducedMotion()) {
    paintStroke(ctx, stroke, 0, 1);
    return;
  }
  onFlick?.(SECONDS);
  let began = 0,
    done = 0;
  // Stops by itself: when the stroke is whole, or its canvas has left the page.
  const frame = (now: number) => {
    began ||= now;
    const t = (now - began) / 1000 / SECONDS;
    done = paintStroke(ctx, stroke, done, brushPace(t));
    if (t < 1 && canvas.isConnected) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
