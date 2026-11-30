/**
 * Drag and drop at the potion seller, with mouse, pen or touch (pointer
 * events). Drag a draught off the table onto one of your two slots, a carried
 * bottle back onto the table, or one slot onto the other. A press that never
 * moves far stays an ordinary click. The bottles in the HUD and the Equipment
 * menu drag onto each other the same way.
 */
import { bindPointerDrag } from './pointerDrag';

/** Where a drag began: a draught on the table, or one of your slots. */
export type DragSource = { type: string } | { slot: number };
/** Where it ended: a slot, or the table itself. */
export type DropTarget = number | 'table';

export function bottleDrag(
  panel: HTMLElement,
  drop: (from: DragSource, to: DropTarget) => void,
  signal: AbortSignal,
) {
  const table = () => panel.querySelector('.potion-table');

  bindPointerDrag<DragSource, DropTarget>({
    panel,
    signal,
    pick(target) {
      const onTable = target.closest<HTMLElement>('.table-bottle');
      const slot = target.closest<HTMLElement>(
        '.carried-slot.has-bottle, .bottle-slot.has-bottle[data-slot]',
      );
      const item = onTable ?? slot;
      if (!item) return null;
      return {
        from: onTable
          ? { type: onTable.dataset.value! }
          : { slot: Number(slot!.dataset.slot) },
        item,
      };
    },
    createGhost(_from, item) {
      const ghost = document.createElement('div');
      ghost.className = item.matches('.bottle-slot')
        ? 'bottle-ghost is-small'
        : 'bottle-ghost';
      ghost.innerHTML =
        item.querySelector('.table-object, .bottle-art, .potion-sprite')
          ?.outerHTML ?? '';
      return ghost;
    },
    onStart(from) {
      table()?.classList.add(
        'slot' in from ? 'is-dragging-slot' : 'is-dragging',
      );
    },
    onEnd() {
      table()?.classList.remove('is-dragging', 'is-dragging-slot');
    },
    findTarget(x, y, from) {
      const el = document.elementFromPoint(x, y);
      const target =
        el?.closest<HTMLElement>('[data-slot]') ??
        el?.closest<HTMLElement>('.potion-table') ??
        null;
      if (!target) return null;
      // A table draught only lands on a slot; a slot lands on either.
      const useful =
        target.dataset.slot !== undefined
          ? !('slot' in from) || Number(target.dataset.slot) !== from.slot
          : 'slot' in from;
      return useful ? target : null;
    },
    readTarget(over) {
      return over.dataset.slot !== undefined
        ? Number(over.dataset.slot)
        : 'table';
    },
    onDrop: drop,
  });
}
