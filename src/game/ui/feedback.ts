/**
 * Visual feedback drawn over the interface: glows, shakes and tokens that fly
 * into a counter. Effects live in their own layer above the page, positioned
 * over their target when they start, because the panels below are rebuilt on
 * most updates and would cut an animation short.
 */
import { reducedMotion } from '../characters/HumanoidRig';

export type Tone = 'gain' | 'loss' | 'deny';

const TONE: Record<Tone, string> = {
  gain: '#e8c25a',
  loss: '#d98b5f',
  deny: '#e0574a',
};
/** How long a boss's entrance holds the fight. */
export const BOSS_BEAT_MS = 1700;
const reduced = reducedMotion;

/** The first match that is actually on screen, of several selectors. */
export function visible(...selectors: string[]): HTMLElement | null {
  for (const selector of selectors)
    for (const el of document.querySelectorAll<HTMLElement>(selector)) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return el;
    }
  return null;
}

export class Feedback {
  private layer = document.createElement('div');
  private timers = new Set<number>();
  private destroyed = false;
  constructor() {
    this.layer.className = 'fx-layer';
    this.layer.setAttribute('aria-hidden', 'true');
    document.body.append(this.layer);
  }
  destroy() {
    this.destroyed = true;
    for (const id of this.timers) window.clearTimeout(id);
    this.timers.clear();
    for (const anim of this.layer.getAnimations({ subtree: true }))
      anim.cancel();
    this.layer.remove();
  }
  private add(className: string, rect: DOMRect | null, html = '') {
    const el = document.createElement('div');
    el.className = className;
    el.innerHTML = html;
    if (rect)
      Object.assign(el.style, {
        left: `${rect.left}px`,
        top: `${rect.top}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
      });
    this.layer.append(el);
    return el;
  }
  /** A soft ring of light over an element that changed. */
  glow(target: Element | null, tone: Tone) {
    if (!target) return;
    const el = this.add('fx-glow', target.getBoundingClientRect());
    el.style.setProperty('--fx', TONE[tone]);
    el.animate(
      reduced()
        ? [{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }]
        : [
            { opacity: 0, transform: 'scale(1.12)' },
            { opacity: 1, transform: 'scale(1)', offset: 0.3 },
            { opacity: 0, transform: 'scale(1)' },
          ],
      { duration: 700, easing: 'ease-out' },
    ).onfinish = () => el.remove();
  }
  /** A quick swell and settle: "caught it", where something just landed. */
  bump(target: HTMLElement | null) {
    if (!target || reduced()) return;
    target.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.28)', offset: 0.35 },
        { transform: 'scale(0.94)', offset: 0.7 },
        { transform: 'scale(1)' },
      ],
      { duration: 360, easing: 'ease-out' },
    );
  }
  /** A quick side-to-side shake: "no". */
  shake(target: HTMLElement | null) {
    if (!target || reduced()) return;
    target.animate(
      [
        { transform: 'translateX(0)' },
        { transform: 'translateX(-6px)' },
        { transform: 'translateX(5px)' },
        { transform: 'translateX(-3px)' },
        { transform: 'translateX(2px)' },
        { transform: 'translateX(0)' },
      ],
      { duration: 320, easing: 'ease-out' },
    );
  }
  /**
   * A refused press: the control shakes and a few words saying why rise off
   * it, where the player is already looking.
   */
  refuse(target: HTMLElement | null, reason: string) {
    if (!target) return;
    this.shake(target);
    this.layer.querySelector('.fx-refusal')?.remove();
    const r = target.getBoundingClientRect();
    const el = this.add('fx-token fx-refusal', null);
    el.textContent = reason;
    el.style.setProperty('--fx', TONE.deny);
    Object.assign(el.style, {
      left: `${r.left + r.width / 2}px`,
      top: `${r.top - 12}px`,
    });
    el.animate(
      reduced()
        ? [{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]
        : [
            { opacity: 0, transform: 'translate(-50%, -30%)' },
            { opacity: 1, transform: 'translate(-50%, -50%)', offset: 0.12 },
            { opacity: 1, transform: 'translate(-50%, -70%)', offset: 0.75 },
            { opacity: 0, transform: 'translate(-50%, -110%)' },
          ],
      { duration: 1100, easing: 'ease-out' },
    ).onfinish = () => el.remove();
  }
  /**
   * A small token (an icon and a number) that rises off a counter, or sinks
   * from it for a loss.
   */
  drift(target: Element | null, html: string, tone: Tone) {
    if (!target) return;
    const r = target.getBoundingClientRect();
    const el = this.add('fx-token', null, html);
    el.style.setProperty('--fx', TONE[tone]);
    Object.assign(el.style, {
      left: `${r.left + r.width / 2}px`,
      // Off the counter, not over its number: above for gains, below for losses.
      top: `${tone === 'gain' ? r.top - 6 : r.bottom + 10}px`,
    });
    const rise = tone === 'gain' ? -30 : 22;
    el.animate(
      reduced()
        ? [{ opacity: 1 }, { opacity: 0 }]
        : [
            { opacity: 0, transform: 'translate(-50%, -50%)' },
            {
              opacity: 1,
              transform: `translate(-50%, calc(-50% + ${rise * 0.3}px))`,
              offset: 0.2,
            },
            {
              opacity: 0,
              transform: `translate(-50%, calc(-50% + ${rise}px))`,
            },
          ],
      { duration: 900, easing: 'ease-out' },
    ).onfinish = () => el.remove();
  }
  /**
   * A token that flies from a point into a counter, which glows as it lands:
   * rewards being collected.
   */
  fly(
    html: string,
    from: { x: number; y: number },
    target: Element | null,
    delay = 0,
    landed?: () => void,
  ) {
    if (!target) {
      landed?.();
      return;
    }
    const r = target.getBoundingClientRect(),
      to = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    if (reduced()) {
      const id = window.setTimeout(() => {
        this.timers.delete(id);
        if (this.destroyed) return;
        this.glow(target, 'gain');
        landed?.();
      }, delay);
      this.timers.add(id);
      return;
    }
    const el = this.add('fx-token fx-reward', null, html);
    el.style.setProperty('--fx', TONE.gain);
    Object.assign(el.style, { left: `${from.x}px`, top: `${from.y}px` });
    const dx = to.x - from.x,
      dy = to.y - from.y;
    el.animate(
      [
        { opacity: 0, transform: 'translate(-50%, -50%) scale(0.6)' },
        {
          opacity: 1,
          transform: 'translate(-50%, calc(-50% - 24px)) scale(1.15)',
          offset: 0.25,
        },
        {
          opacity: 1,
          transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.7)`,
          offset: 0.92,
        },
        {
          opacity: 0,
          transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.5)`,
        },
      ],
      {
        duration: 950,
        delay,
        easing: 'cubic-bezier(0.5, 0, 0.6, 1)',
        fill: 'backwards',
      },
    ).onfinish = () => {
      el.remove();
      this.glow(visible(...this.again(target)) ?? target, 'gain');
      landed?.();
    };
  }
  /** The same target after a re-render: find it again by its classes. */
  private again(target: Element) {
    return target.className ? [`.${[...target.classList].join('.')}`] : [];
  }
  /** An icon that stamps down over an element and fades: "done". */
  stamp(target: Element | null, html: string) {
    if (!target) return;
    const r = target.getBoundingClientRect();
    const el = this.add('fx-stamp', null, html);
    Object.assign(el.style, {
      left: `${r.right - 10}px`,
      top: `${r.top + r.height / 2}px`,
    });
    el.animate(
      reduced()
        ? [{ opacity: 1 }, { opacity: 0 }]
        : [
            {
              opacity: 0,
              transform: 'translate(-50%, -50%) scale(2.2) rotate(-12deg)',
            },
            {
              opacity: 1,
              transform: 'translate(-50%, -50%) scale(1) rotate(-8deg)',
              offset: 0.18,
            },
            {
              opacity: 1,
              transform: 'translate(-50%, -50%) scale(1) rotate(-8deg)',
              offset: 0.75,
            },
            {
              opacity: 0,
              transform: 'translate(-50%, -50%) scale(1) rotate(-8deg)',
            },
          ],
      { duration: 1300, easing: 'ease-out' },
    ).onfinish = () => el.remove();
  }
  /**
   * An ink wipe over the stage that clears left to right: going into a fight
   * and coming back. The new screen is already drawn beneath it.
   */
  wipe(stage: Element | null) {
    if (!stage) return;
    const el = this.add('fx-wipe', stage.getBoundingClientRect());
    el.animate(
      reduced()
        ? [{ opacity: 1 }, { opacity: 0 }]
        : [
            { clipPath: 'inset(0 0 0 0)', opacity: 1 },
            { clipPath: 'inset(0 0 0 0)', opacity: 1, offset: 0.15 },
            { clipPath: 'inset(0 0 0 100%)', opacity: 1 },
          ],
      {
        duration: reduced() ? 200 : 520,
        easing: 'cubic-bezier(0.6, 0, 0.3, 1)',
      },
    ).onfinish = () => el.remove();
  }
  /** A quick dip from dark over the stage: walking into another room. */
  fade(stage: Element | null) {
    if (!stage) return;
    const el = this.add('fx-wipe', stage.getBoundingClientRect());
    el.animate([{ opacity: 0.75 }, { opacity: 0 }], {
      duration: 260,
      easing: 'ease-out',
    }).onfinish = () => el.remove();
  }
  /** The field dims at the edges for a moment, as a heavy blow lands. */
  darken(stage: Element | null) {
    if (!stage || reduced()) return;
    const el = this.add('fx-darken', stage.getBoundingClientRect());
    el.animate(
      [
        { opacity: 0 },
        { opacity: 1, offset: 0.12 },
        { opacity: 1, offset: 0.45 },
        { opacity: 0 },
      ],
      { duration: 700, easing: 'ease-out' },
    ).onfinish = () => el.remove();
  }
  /**
   * A boss's entrance: its name on a dark band across the field, held long
   * enough to read before anyone moves (section 16 of GAMEDESIGN_README_LITE.md).
   */
  bossBanner(stage: Element | null, label: string, name: string) {
    if (!stage) return;
    this.layer.querySelector('.fx-boss')?.remove();
    const r = stage.getBoundingClientRect();
    const el = this.add('fx-boss', null);
    el.innerHTML = `<small></small><strong></strong>`;
    el.querySelector('small')!.textContent = label;
    el.querySelector('strong')!.textContent = name;
    Object.assign(el.style, {
      left: `${r.left}px`,
      top: `${r.top + r.height * 0.36}px`,
      width: `${r.width}px`,
      fontSize: `${Math.max(18, Math.min(46, r.width * 0.03))}px`,
    });
    el.animate(
      reduced()
        ? [
            { opacity: 0 },
            { opacity: 1, offset: 0.1 },
            { opacity: 1, offset: 0.85 },
            { opacity: 0 },
          ]
        : [
            { opacity: 0, transform: 'scaleY(0.2)' },
            { opacity: 1, transform: 'scaleY(1)', offset: 0.12 },
            { opacity: 1, transform: 'scaleY(1)', offset: 0.82 },
            { opacity: 0, transform: 'scaleY(0.6)' },
          ],
      { duration: BOSS_BEAT_MS, easing: 'ease-out' },
    ).onfinish = () => el.remove();
  }
  /** The room's name on a plaque at the top of the stage, briefly. */
  banner(stage: Element | null, text: string) {
    if (!stage) return;
    this.layer.querySelector('.fx-banner')?.remove();
    const r = stage.getBoundingClientRect();
    const el = this.add('fx-banner', null);
    el.textContent = text;
    Object.assign(el.style, {
      left: `${r.left + r.width / 2}px`,
      top: `${r.top + r.height * 0.035}px`,
      fontSize: `${Math.max(16, Math.min(34, r.width * 0.02))}px`,
    });
    el.animate(
      reduced()
        ? [
            { opacity: 0 },
            { opacity: 1, offset: 0.1 },
            { opacity: 1, offset: 0.8 },
            { opacity: 0 },
          ]
        : [
            { opacity: 0, transform: 'translate(-50%, -12px)' },
            { opacity: 1, transform: 'translate(-50%, 0)', offset: 0.12 },
            { opacity: 1, transform: 'translate(-50%, 0)', offset: 0.78 },
            { opacity: 0, transform: 'translate(-50%, -6px)' },
          ],
      { duration: 2200, easing: 'ease-out' },
    ).onfinish = () => el.remove();
  }
}
