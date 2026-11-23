/**
 * Drag and drop between gear slots, with mouse, pen or touch (pointer
 * events): a bag item onto its equipment slot puts it on; a worn item onto
 * the bag takes it off; either onto the sell slot offers it for sale. A press
 * that never moves far stays an ordinary click.
 */
import { itemKind, type ItemId, type ItemKind } from '../../content/catalog';

const DRAG_START = 8;

/** What was dragged: an item, and whether it was being worn. */
export interface GearDragSource {
  id: ItemId;
  worn: boolean;
}
/** Where it was dropped. */
export type GearDropTarget = { slot: ItemKind } | 'bag' | 'sell';

export function gearDrag(
  panel: HTMLElement,
  drop: (from: GearDragSource, to: GearDropTarget) => void,
  signal: AbortSignal,
) {
  let held: {
    from: GearDragSource;
    item: HTMLElement;
    pointer: number;
    x: number;
    y: number;
  } | null = null;
  let ghost: HTMLElement | null = null,
    over: HTMLElement | null = null,
    swallowClick = false;
  /** A drop target under the pointer that would do something with `from`. */
  const targetAt = (x: number, y: number, from: GearDragSource) => {
    const el = document.elementFromPoint(x, y);
    const sell = el?.closest<HTMLElement>('[data-gear-sell]');
    if (sell) return sell;
    const slot = el?.closest<HTMLElement>('[data-gear-slot]');
    if (slot)
      return !from.worn && slot.dataset.gearSlot === itemKind(from.id)
        ? slot
        : null;
    const bag = el?.closest<HTMLElement>('[data-gear-bag-area]');
    return bag && from.worn ? bag : null;
  };
  const end = () => {
    ghost?.remove();
    ghost = null;
    over?.classList.remove('is-drop-target');
    over = null;
    held?.item.classList.remove('is-dragging');
    panel.querySelector('.gear-panel')?.classList.remove('is-dragging');
    held = null;
  };
  panel.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0) return;
      const item = (e.target as Element).closest<HTMLElement>(
        '[data-gear-item]',
      );
      if (!item) return;
      held = {
        from: {
          id: item.dataset.gearItem as ItemId,
          worn: item.dataset.gearSlot !== undefined,
        },
        item,
        pointer: e.pointerId,
        x: e.clientX,
        y: e.clientY,
      };
    },
    { signal },
  );
  window.addEventListener(
    'pointermove',
    (e) => {
      if (!held || e.pointerId !== held.pointer) return;
      if (!ghost) {
        if (Math.hypot(e.clientX - held.x, e.clientY - held.y) < DRAG_START)
          return;
        ghost = document.createElement('div');
        ghost.className = 'gear-ghost';
        ghost.setAttribute('aria-hidden', 'true');
        ghost.innerHTML =
          held.item.querySelector('.ui-sprite')?.outerHTML ?? '';
        document.body.append(ghost);
        held.item.classList.add('is-dragging');
        panel.querySelector('.gear-panel')?.classList.add('is-dragging');
      }
      e.preventDefault();
      ghost.style.left = `${e.clientX}px`;
      ghost.style.top = `${e.clientY}px`;
      const next = targetAt(e.clientX, e.clientY, held.from);
      if (next !== over) {
        over?.classList.remove('is-drop-target');
        over = next;
        over?.classList.add('is-drop-target');
      }
    },
    { signal, passive: false },
  );
  window.addEventListener(
    'pointerup',
    (e) => {
      if (!held || e.pointerId !== held.pointer) return;
      if (ghost) {
        // The release ends a drag, not a click on whatever is underneath.
        swallowClick = true;
        setTimeout(() => (swallowClick = false));
        if (over)
          drop(
            held.from,
            over.dataset.gearSell !== undefined
              ? 'sell'
              : over.dataset.gearSlot !== undefined
                ? { slot: over.dataset.gearSlot as ItemKind }
                : 'bag',
          );
      }
      end();
    },
    { signal },
  );
  window.addEventListener('pointercancel', end, { signal });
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
}
