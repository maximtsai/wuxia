/**
 * Drag and drop at the potion seller, with mouse, pen or touch (pointer
 * events). Drag a draught off the table onto one of your two slots, a carried
 * bottle back onto the table, or one slot onto the other. A press that never
 * moves far stays an ordinary click. The bottles in the HUD and the Equipment
 * menu drag onto each other the same way.
 */
const DRAG_START = 8;

/** Where a drag began: a draught on the table, or one of your slots. */
export type DragSource = { type: string } | { slot: number };
/** Where it ended: a slot, or the table itself. */
export type DropTarget = number | 'table';

export function bottleDrag(
  panel: HTMLElement,
  drop: (from: DragSource, to: DropTarget) => void,
  signal: AbortSignal,
) {
  let held: {
    from: DragSource;
    item: HTMLElement;
    pointer: number;
    x: number;
    y: number;
  } | null = null;
  let ghost: HTMLElement | null = null,
    over: HTMLElement | null = null,
    swallowClick = false;
  const table = () => panel.querySelector('.potion-table');
  /** The slot under the pointer, else the table, else nothing. */
  const targetAt = (x: number, y: number) => {
    const el = document.elementFromPoint(x, y);
    return (
      el?.closest<HTMLElement>('[data-slot]') ??
      el?.closest<HTMLElement>('.potion-table') ??
      null
    );
  };
  const end = () => {
    ghost?.remove();
    ghost = null;
    over?.classList.remove('is-drop-target');
    over = null;
    held?.item.classList.remove('is-dragging');
    table()?.classList.remove('is-dragging', 'is-dragging-slot');
    held = null;
  };
  panel.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0) return;
      const target = e.target as Element;
      const onTable = target.closest<HTMLElement>('.table-bottle');
      const slot = target.closest<HTMLElement>(
        '.carried-slot.has-bottle, .bottle-slot.has-bottle[data-slot]',
      );
      const item = onTable ?? slot;
      if (!item) return;
      held = {
        from: onTable
          ? { type: onTable.dataset.value! }
          : { slot: Number(slot!.dataset.slot) },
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
        ghost.className = held.item.matches('.bottle-slot')
          ? 'bottle-ghost is-small'
          : 'bottle-ghost';
        ghost.setAttribute('aria-hidden', 'true');
        ghost.innerHTML =
          held.item.querySelector('.table-object, .bottle-art, .potion-sprite')
            ?.outerHTML ?? '';
        document.body.append(ghost);
        held.item.classList.add('is-dragging');
        table()?.classList.add(
          'slot' in held.from ? 'is-dragging-slot' : 'is-dragging',
        );
      }
      e.preventDefault();
      ghost.style.left = `${e.clientX}px`;
      ghost.style.top = `${e.clientY}px`;
      const target = targetAt(e.clientX, e.clientY);
      // A table draught only lands on a slot; a slot lands on either.
      const useful =
        target &&
        (target.dataset.slot !== undefined
          ? !('slot' in held.from) ||
            Number(target.dataset.slot) !== held.from.slot
          : 'slot' in held.from);
      const next = useful ? target : null;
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
            over.dataset.slot !== undefined
              ? Number(over.dataset.slot)
              : 'table',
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
