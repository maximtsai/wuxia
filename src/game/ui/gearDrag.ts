/**
 * Drag and drop between gear slots, with mouse, pen or touch (pointer
 * events): a bag item onto its equipment slot puts it on; a worn item onto
 * the bag takes it off; either onto the sell slot offers it for sale. A press
 * that never moves far stays an ordinary click.
 */
import { itemKind, type ItemId, type ItemKind } from '../../content/catalog';
import { bindPointerDrag } from './pointerDrag';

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
  bindPointerDrag<GearDragSource, GearDropTarget>({
    panel,
    signal,
    pick(target) {
      const item = target.closest<HTMLElement>('[data-gear-item]');
      if (!item) return null;
      return {
        from: {
          id: item.dataset.gearItem as ItemId,
          worn: item.dataset.gearSlot !== undefined,
        },
        item,
      };
    },
    createGhost(_from, item) {
      const ghost = document.createElement('div');
      ghost.className = 'gear-ghost';
      ghost.innerHTML = item.querySelector('.ui-sprite')?.outerHTML ?? '';
      return ghost;
    },
    onStart() {
      panel.querySelector('.gear-panel')?.classList.add('is-dragging');
    },
    onEnd() {
      panel.querySelector('.gear-panel')?.classList.remove('is-dragging');
    },
    findTarget(x, y, from) {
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
    },
    readTarget(over) {
      return over.dataset.gearSell !== undefined
        ? 'sell'
        : over.dataset.gearSlot !== undefined
          ? { slot: over.dataset.gearSlot as ItemKind }
          : 'bag';
    },
    onDrop: drop,
  });
}
