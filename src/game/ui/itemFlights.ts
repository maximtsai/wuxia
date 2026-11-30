/**
 * Item flight animations (potions from the table to slots, gear between shop,
 * bag, equipment slots, and the coin sell slot) and gold counter roll-ups.
 */
import type { ItemId, PotionId } from '../../content/catalog';
import { reducedMotion } from '../characters/HumanoidRig';
import { itemFrame, potionFrames } from '../icons';
import { sprite } from './atlas';

export class ItemFlights {
  /** A bottle to fly from the table into its slot once the shop has redrawn. */
  private flight: { type: PotionId; from: DOMRect; slot: number } | null = null;
  /** Set while a gear drag is being dropped: the item already moved with the pointer. */
  gearDropped = false;
  private goldRaf = 0;
  private activeNodes = new Set<HTMLElement>();
  private destroyed = false;

  constructor(private panel: HTMLElement) {}

  queueBottle(type: PotionId, slot: number) {
    const from = this.panel
      .querySelector(`.table-bottle[data-value="${type}"] .table-object`)
      ?.getBoundingClientRect();
    if (from?.width) this.flight = { type, from, slot };
  }

  /** Flies the queued bottle from where it stood on the table into its slot. */
  flyBottle() {
    const f = this.flight;
    this.flight = null;
    const art = f
      ? this.panel.querySelector<HTMLElement>(
          `.carried-slot[data-slot="${f.slot}"] .bottle-art`,
        )
      : null;
    const to = art?.getBoundingClientRect();
    if (!f || !art || !to?.width || reducedMotion() || this.destroyed) return;
    const bottle = document.createElement('div');
    bottle.className = 'bottle-flight';
    bottle.setAttribute('aria-hidden', 'true');
    bottle.innerHTML = sprite(potionFrames[f.type], 'bottle-art');
    Object.assign(bottle.style, {
      left: `${to.left}px`,
      top: `${to.top}px`,
      width: `${to.width}px`,
      height: `${to.height}px`,
    });
    bottle.style.setProperty('--flight-size', `${to.width}px`);
    document.body.append(bottle);
    this.activeNodes.add(bottle);
    art.style.setProperty('opacity', '0');
    const dx = f.from.left + f.from.width / 2 - (to.left + to.width / 2),
      dy = f.from.top + f.from.height / 2 - (to.top + to.height / 2),
      scale = f.from.width / to.width;
    bottle
      .animate(
        [
          { transform: `translate(${dx}px, ${dy}px) scale(${scale})` },
          {
            transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 60}px) scale(${(1 + scale) / 2}) rotate(-8deg)`,
            offset: 0.5,
          },
          { transform: 'translate(0, 0) scale(1)' },
        ],
        { duration: 420, easing: 'ease-in-out' },
      )
      .finished.catch(() => {})
      .finally(() => {
        this.activeNodes.delete(bottle);
        bottle.remove();
        art.style.removeProperty('opacity');
      });
    const slot = this.panel.querySelector(
      `.carried-slot[data-slot="${f.slot}"]`,
    );
    slot?.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1)', offset: 0.75 },
        { transform: 'scale(1.12)', offset: 0.88 },
        { transform: 'scale(1)' },
      ],
      { duration: 560, easing: 'ease-out' },
    );
  }

  /** Where an item's picture is now, to fly it from after the redraw. */
  itemRect(selector: string) {
    const el = this.panel.querySelector(selector);
    return (el?.querySelector('.ui-sprite') ?? el)?.getBoundingClientRect();
  }

  /**
   * After the redraw, flies an item's picture from `from` to the element at
   * `to`; a bag or equipment slot hides its own picture until it lands.
   * Dropped drags and reduced motion skip the flight.
   */
  flyGear(
    id: ItemId,
    from: DOMRect | undefined,
    to: string,
    queueEffect: (effect: () => void) => void,
    landed?: () => void,
  ) {
    if (!from?.width || this.gearDropped || reducedMotion()) {
      if (landed) queueEffect(landed);
      return;
    }
    queueEffect(() => {
      if (this.destroyed) return;
      const target = this.panel.querySelector<HTMLElement>(to),
        art = target?.matches('[data-gear-item]')
          ? target.querySelector<HTMLElement>('.ui-sprite')
          : null,
        end = (art ?? target)?.getBoundingClientRect();
      if (!target || !end?.width) {
        landed?.();
        return;
      }
      const into = art ? end : from,
        size = art ? end.width : from.width,
        flight = document.createElement('div');
      flight.className = 'gear-flight';
      flight.setAttribute('aria-hidden', 'true');
      flight.innerHTML = sprite(itemFrame(id), 'item-icon');
      flight.style.setProperty('--flight-size', `${size}px`);
      Object.assign(flight.style, {
        left: `${into.left}px`,
        top: `${into.top}px`,
        width: `${size}px`,
        height: `${size}px`,
      });
      document.body.append(flight);
      this.activeNodes.add(flight);
      art?.style.setProperty('opacity', '0');
      const cx = (r: DOMRect) => r.left + r.width / 2,
        cy = (r: DOMRect) => r.top + r.height / 2,
        dx = cx(from) - cx(into),
        dy = cy(from) - cy(into),
        ex = cx(end) - cx(into),
        ey = cy(end) - cy(into),
        start = from.width / size;
      flight
        .animate(
          [
            { transform: `translate(${dx}px, ${dy}px) scale(${start})` },
            {
              transform: `translate(${(dx + ex) / 2}px, ${(dy + ey) / 2 - 50}px) scale(${art ? (1 + start) / 2 : 0.8}) rotate(-8deg)`,
              offset: 0.5,
            },
            art
              ? { transform: 'translate(0, 0) scale(1)' }
              : {
                  transform: `translate(${ex}px, ${ey}px) scale(0.2)`,
                  opacity: 0.2,
                },
          ],
          { duration: 380, easing: 'ease-in-out' },
        )
        .finished.catch(() => {})
        .finally(() => {
          this.activeNodes.delete(flight);
          flight.remove();
          art?.style.removeProperty('opacity');
          if (this.destroyed) return;
          target.animate(
            [
              { transform: 'scale(1)' },
              { transform: 'scale(1.12)', offset: 0.4 },
              { transform: 'scale(1)' },
            ],
            { duration: 220, easing: 'ease-out' },
          );
          landed?.();
        });
    });
  }

  /** Gold counts up from `from` to `to` on the counters that show it. */
  countGold(from: number, to: number) {
    if (this.goldRaf) {
      cancelAnimationFrame(this.goldRaf);
      this.goldRaf = 0;
    }
    if (this.destroyed) return;
    const counters = [
      ...document.querySelectorAll<HTMLElement>(
        '.gear-shop-head .shop-wallet, .world-tools .gold-counter',
      ),
    ];
    const numbers = counters
      .map((c) => {
        const walker = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode())
          if (/\d/.test(n.textContent ?? '')) return n;
        return null;
      })
      .filter((n): n is Node => !!n);
    const show = (amount: number) => {
      for (const n of numbers)
        if (n.isConnected)
          n.textContent = (n.textContent ?? '').replace(
            /\d[\d,]*/,
            String(amount),
          );
    };
    show(from);
    if (to <= from || reducedMotion()) {
      show(to);
      return;
    }
    const began = performance.now(),
      ms = 450;
    const tick = (now: number) => {
      this.goldRaf = 0;
      if (this.destroyed) return;
      const t = Math.min(1, (now - began) / ms);
      show(Math.round(from + (to - from) * t));
      if (t < 1) this.goldRaf = requestAnimationFrame(tick);
    };
    this.goldRaf = requestAnimationFrame(tick);
  }

  destroy() {
    this.destroyed = true;
    this.flight = null;
    if (this.goldRaf) {
      cancelAnimationFrame(this.goldRaf);
      this.goldRaf = 0;
    }
    for (const node of this.activeNodes) {
      for (const anim of node.getAnimations()) anim.cancel();
      node.remove();
    }
    this.activeNodes.clear();
  }
}
