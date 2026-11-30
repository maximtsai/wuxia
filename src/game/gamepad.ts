/**
 * Gamepad support, in the standard layout every modern browser reports.
 * The pad speaks the game's own keyboard and focus language, so nothing
 * else has to know a pad is in use:
 *
 *   Left stick / D-pad   walk in the rooms; elsewhere, move focus by direction
 *   A                    interact in the rooms; press the focused button
 *   B                    Escape (close, back, pause)
 *   Start                the menu (O)
 *   LB / RB              previous / next target in a fight
 */
const A = 0,
  B = 1,
  LB = 4,
  RB = 5,
  START = 9,
  UP = 12,
  DOWN = 13,
  LEFT = 14,
  RIGHT = 15;
/** Stick travel that counts as a press. */
const DEAD_ZONE = 0.45;
/** A held direction repeats focus moves after this long, then this often. */
const REPEAT_DELAY = 380;
const REPEAT_EVERY = 140;

type Direction = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight';

const key = (type: 'keydown' | 'keyup', name: string) =>
  window.dispatchEvent(
    new KeyboardEvent(type, { key: name, bubbles: true, cancelable: true }),
  );

/** Open layers, topmost first; the pad's focus stays in the first one open. */
const LAYERS = [
  '.settings-scrim',
  '.level-up-dialog',
  '#interface .options-drawer',
  '#interface .options-menu',
  '#interface .world-modal',
  '#interface .shop-popup',
  '#interface .service-scene',
  '#interface .return-summary',
  '#interface .interact-card',
  '#interface',
];

/** Visible, enabled controls the pad can focus, in the topmost layer. */
function focusables() {
  const layer = LAYERS.map((selector) =>
    document.querySelector<HTMLElement>(selector),
  ).find(Boolean);
  if (!layer) return [];
  return [
    ...layer.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not(:disabled), [tabindex="0"]',
    ),
  ].filter((el) => {
    const box = el.getBoundingClientRect();
    return (
      box.width > 0 &&
      box.height > 0 &&
      getComputedStyle(el).visibility !== 'hidden'
    );
  });
}

/** Moves focus to the nearest control in `direction` from the focused one. */
function moveFocus(direction: Direction) {
  const all = focusables();
  if (!all.length) return;
  const current = document.activeElement as HTMLElement | null;
  if (!current || !all.includes(current)) {
    all[0].focus();
    return;
  }
  // A slider takes left and right itself.
  if (
    current instanceof HTMLInputElement &&
    current.type === 'range' &&
    (direction === 'ArrowLeft' || direction === 'ArrowRight')
  ) {
    current.value = String(
      Number(current.value) +
        Number(current.step || 1) * (direction === 'ArrowRight' ? 1 : -1),
    );
    current.dispatchEvent(new Event('input', { bubbles: true }));
    current.dispatchEvent(new Event('change', { bubbles: true }));
    return;
  }
  const from = current.getBoundingClientRect();
  const fx = from.left + from.width / 2,
    fy = from.top + from.height / 2;
  const [dx, dy] = {
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
  }[direction];
  let best: HTMLElement | null = null,
    bestScore = Infinity;
  for (const el of all) {
    if (el === current) continue;
    const box = el.getBoundingClientRect();
    const x = box.left + box.width / 2 - fx,
      y = box.top + box.height / 2 - fy;
    const along = x * dx + y * dy;
    if (along <= 4) continue;
    // Straight ahead wins over a little closer but far off to the side.
    const across = Math.abs(x * dy) + Math.abs(y * dx);
    const score = along + across * 2.5;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  best?.focus();
  best?.scrollIntoView?.({ block: 'nearest' });
}

export class GamepadInput {
  private pressed = new Set<number>();
  /** Walking keys the pad is holding down. */
  private walking = new Set<Direction>();
  private directions = new Set<Direction>();
  private held: { direction: Direction; since: number; last: number } | null =
    null;

  /**
   * @param roaming true while the player walks freely in a room (no menu,
   *   card, dialog, fight or pause), when directions walk instead of focus.
   */
  constructor(private roaming: () => boolean) {}

  /** Call every frame. */
  poll(now: number) {
    const pads = navigator.getGamepads?.();
    let pad: Gamepad | null = null;
    if (pads) {
      for (let i = 0; i < pads.length; i++) {
        const candidate = pads[i];
        if (candidate?.connected && candidate.mapping === 'standard') {
          pad = candidate;
          break;
        }
      }
    }
    if (!pad) {
      if (this.walking.size) this.release();
      return;
    }
    const down = (i: number) => !!pad.buttons[i]?.pressed;
    const press = (i: number) => down(i) && !this.pressed.has(i);
    const x = pad.axes[0] ?? 0,
      y = pad.axes[1] ?? 0;
    const directions = this.directions;
    directions.clear();
    if (down(LEFT) || x < -DEAD_ZONE) directions.add('ArrowLeft');
    if (down(RIGHT) || x > DEAD_ZONE) directions.add('ArrowRight');
    if (down(UP) || y < -DEAD_ZONE) directions.add('ArrowUp');
    if (down(DOWN) || y > DEAD_ZONE) directions.add('ArrowDown');

    const isRoaming = this.roaming();
    if (isRoaming) {
      this.held = null;
      for (const d of directions)
        if (!this.walking.has(d)) {
          this.walking.add(d);
          key('keydown', d);
        }
      for (const d of this.walking)
        if (!directions.has(d)) {
          this.walking.delete(d);
          key('keyup', d);
        }
      if (press(A)) key('keydown', 'e');
    } else {
      if (this.walking.size) this.release();
      // One direction at a time moves focus, repeating while held.
      const direction = directions.values().next().value as
        Direction | undefined;
      if (!direction) this.held = null;
      else if (this.held?.direction !== direction) {
        this.held = { direction, since: now, last: now };
        moveFocus(direction);
      } else if (
        now - this.held.since > REPEAT_DELAY &&
        now - this.held.last > REPEAT_EVERY
      ) {
        this.held.last = now;
        moveFocus(direction);
      }
      if (press(A)) {
        const focused = document.activeElement as HTMLElement | null;
        const all = focusables();
        if (focused && all.includes(focused)) focused.click();
        else all[0]?.focus();
      }
    }
    if (press(B)) key('keydown', 'Escape');
    if (press(START)) key('keydown', 'o');
    if (!isRoaming) {
      if (press(LB)) key('keydown', 'ArrowLeft');
      if (press(RB)) key('keydown', 'ArrowRight');
    }
    this.pressed.clear();
    for (let i = 0; i < pad.buttons.length; i++)
      if (pad.buttons[i].pressed) this.pressed.add(i);
  }

  /** Lets go of any walking keys the pad holds. */
  release() {
    for (const d of this.walking) key('keyup', d);
    this.walking.clear();
  }
}
