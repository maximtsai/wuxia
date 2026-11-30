/**
 * Shared pointer drag-and-drop controller for DOM panels (potion seller,
 * HUD bottles, and equipment screens). Global `pointermove`/`pointerup`
 * listeners are attached only while a pointer is pressed on a draggable item,
 * avoiding permanent non-passive touch listeners that hinder scrolling.
 */
const DRAG_START = 8;

export interface PointerDragConfig<Source, Target> {
  panel: HTMLElement;
  signal: AbortSignal;
  /** Identifies a draggable element on pointerdown, or returns null. */
  pick(target: Element): { from: Source; item: HTMLElement } | null;
  /** Creates the floating ghost element once the pointer moves past threshold. */
  createGhost(from: Source, item: HTMLElement): HTMLElement;
  /** Finds a valid drop target element under (x, y), or null. */
  findTarget(x: number, y: number, from: Source): HTMLElement | null;
  /** Converts the hovered drop target element into a domain target value. */
  readTarget(over: HTMLElement): Target;
  /** Called when a drag starts (add container drag classes). */
  onStart?(from: Source, item: HTMLElement): void;
  /** Called when a drag ends or cancels (remove container drag classes). */
  onEnd?(from: Source, item: HTMLElement): void;
  /** Called when released over a valid target. */
  onDrop(from: Source, to: Target): void;
}

export function bindPointerDrag<Source, Target>(
  config: PointerDragConfig<Source, Target>,
) {
  const { panel, signal } = config;
  let held: {
    from: Source;
    item: HTMLElement;
    pointer: number;
    x: number;
    y: number;
  } | null = null;
  let ghost: HTMLElement | null = null;
  let over: HTMLElement | null = null;
  let swallowClick = false;
  let swallowTimer = 0;

  const detachWindow = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', end);
  };

  const end = () => {
    detachWindow();
    ghost?.remove();
    ghost = null;
    over?.classList.remove('is-drop-target');
    over = null;
    if (held) {
      held.item.classList.remove('is-dragging');
      config.onEnd?.(held.from, held.item);
      held = null;
    }
  };

  const onMove = (e: PointerEvent) => {
    if (!held || e.pointerId !== held.pointer) return;
    if (!ghost) {
      if (Math.hypot(e.clientX - held.x, e.clientY - held.y) < DRAG_START)
        return;
      ghost = config.createGhost(held.from, held.item);
      ghost.setAttribute('aria-hidden', 'true');
      document.body.append(ghost);
      held.item.classList.add('is-dragging');
      config.onStart?.(held.from, held.item);
    }
    e.preventDefault();
    ghost.style.left = `${e.clientX}px`;
    ghost.style.top = `${e.clientY}px`;
    const next = config.findTarget(e.clientX, e.clientY, held.from);
    if (next !== over) {
      over?.classList.remove('is-drop-target');
      over = next;
      over?.classList.add('is-drop-target');
    }
  };

  const onUp = (e: PointerEvent) => {
    if (!held || e.pointerId !== held.pointer) return;
    if (ghost) {
      // The release ends a drag, not a click on whatever is underneath.
      swallowClick = true;
      window.clearTimeout(swallowTimer);
      swallowTimer = window.setTimeout(() => (swallowClick = false));
      if (over) config.onDrop(held.from, config.readTarget(over));
    }
    end();
  };

  panel.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0 || held) return;
      const picked = config.pick(e.target as Element);
      if (!picked) return;
      held = {
        ...picked,
        pointer: e.pointerId,
        x: e.clientX,
        y: e.clientY,
      };
      window.addEventListener('pointermove', onMove, { passive: false });
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', end);
    },
    { signal },
  );

  panel.addEventListener(
    'click',
    (e) => {
      if (!swallowClick) return;
      swallowClick = false;
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    { signal, capture: true },
  );

  signal.addEventListener(
    'abort',
    () => {
      window.clearTimeout(swallowTimer);
      end();
    },
    { once: true },
  );
}
