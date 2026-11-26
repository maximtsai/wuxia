/**
 * First-time hints: a pulsing ring and a bobbing arrow on the one control
 * worth trying next, shown once per save-less browser and never as text.
 * A hint ends when its control is pressed (or the scene calls `done`), and
 * is then remembered in localStorage.
 */
export type HintId =
  | 'interact'
  | 'first-fight'
  | 'skill-point'
  | 'locked-door'
  | 'potion'
  | 'potion-slots';

const KEY = 'wandering-path.hints';
/** Pixels the arrow and its bob need above a target. */
const ARROW_ROOM = 52;
/**
 * Reading where the target is makes the browser lay the page out, so it is
 * not done every frame: only while the target is still moving (a panel
 * sliding into place, a window being resized), and otherwise a few times a
 * second.
 */
const SETTLE_MS = 300,
  RECHECK_MS = 200;

export class Hints {
  private seen: Set<HintId>;
  private active: {
    id: HintId;
    selector: string;
    target: HTMLElement | null;
  } | null = null;
  private marker: HTMLElement;
  private abort = new AbortController();
  /** When the target was last looked for or measured, where it was then,
   * and until when it is measured every frame (see SETTLE_MS). */
  private checked = -Infinity;
  private at = '';
  private settling = 0;

  constructor() {
    let seen: HintId[] = [];
    try {
      seen = JSON.parse(localStorage.getItem(KEY) ?? '[]') as HintId[];
    } catch {
      /* A fresh list. */
    }
    this.seen = new Set(Array.isArray(seen) ? seen : []);
    this.marker = document.createElement('div');
    this.marker.className = 'hint-pointer';
    this.marker.setAttribute('aria-hidden', 'true');
    this.marker.innerHTML =
      '<i class="hint-ring"></i><i class="hint-arrow"></i>';
    this.marker.hidden = true;
    document.body.append(this.marker);
    // Pressing the pointed-at control ends the hint.
    document.addEventListener(
      'pointerdown',
      (event) => {
        const a = this.active;
        if (a && (event.target as Element)?.closest?.(a.selector))
          this.done(a.id);
      },
      { capture: true, signal: this.abort.signal },
    );
    window.addEventListener(
      'resize',
      () => (this.settling = performance.now() + SETTLE_MS),
      { signal: this.abort.signal },
    );
  }

  /** Points at the first visible match for `selector`, unless already seen. */
  show(id: HintId, selector: string) {
    if (this.seen.has(id)) return;
    if (this.active && this.active.id !== id) return;
    // Asked again for what is already pointed at: keep the target found.
    if (this.active?.selector !== selector) {
      this.active = { id, selector, target: null };
      this.checked = -Infinity;
      this.at = '';
    }
    this.follow();
  }

  /** Hides the hint without remembering it (its moment passed). */
  hide(id: HintId) {
    if (this.active?.id !== id) return;
    this.active = null;
    this.marker.hidden = true;
  }

  /** The player did the thing: hide it for good. */
  done(id: HintId) {
    if (!this.seen.has(id)) {
      this.seen.add(id);
      try {
        localStorage.setItem(KEY, JSON.stringify([...this.seen]));
      } catch {
        /* It may show again next visit. */
      }
    }
    this.hide(id);
  }

  /**
   * Keeps the marker on its target; call every frame. It costs nothing with
   * no hint showing, and little with one: see SETTLE_MS.
   */
  follow(now = performance.now()) {
    const a = this.active;
    if (!a) return;
    // A target that has just left the page (its panel was redrawn) is looked
    // for again at once; one that cannot be found, a few times a second.
    const redrawn = !!a.target && !a.target.isConnected;
    if (!redrawn && now >= this.settling && now - this.checked < RECHECK_MS)
      return;
    this.checked = now;
    if (!a.target?.isConnected)
      a.target =
        [...document.querySelectorAll<HTMLElement>(a.selector)].find((el) => {
          const box = el.getBoundingClientRect();
          return box.width > 0 && box.height > 0;
        }) ?? null;
    const box = a.target?.getBoundingClientRect();
    if (!box || !box.width) {
      this.marker.hidden = true;
      this.at = '';
      return;
    }
    this.marker.hidden = false;
    const at = `${box.left},${box.top},${box.width},${box.height}`;
    if (at === this.at) return;
    // It moved: follow it every frame until it comes to rest.
    this.at = at;
    this.settling = now + SETTLE_MS;
    const style = this.marker.style;
    style.left = `${box.left + box.width / 2}px`;
    style.top = `${box.top + box.height / 2}px`;
    style.setProperty('--hint-w', `${box.width + 14}px`);
    style.setProperty('--hint-h', `${box.height + 14}px`);
    // With no room above its target, the arrow points up from below.
    this.marker.classList.toggle('from-below', box.top < ARROW_ROOM);
  }

  destroy() {
    this.abort.abort();
    this.marker.remove();
  }
}
