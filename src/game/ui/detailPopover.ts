/**
 * Floating detail popovers, inline inspection tags, touch long-press help, and
 * hovered enemy intent descriptions over the DOM interface.
 */
import type { Session } from '../../core/session';
import { enemyX, floatingUi, INTENT_Y } from '../battleLayout';
import { detailMarkup, intentDetail, type CombatDetail } from './combatDetails';
import { INTENT_BADGE_SIZE, intentBadge } from './fieldMarks';
import type { LiveIntent } from '../characters/stage/combatMapper';

const COMBAT_HELP_KEY = 'wandering-path.combat-touch-help';

function needsCombatHelp() {
  try {
    return localStorage.getItem(COMBAT_HELP_KEY) !== 'seen';
  } catch {
    return true;
  }
}

export class DetailPopover {
  private floatInfo: HTMLElement | null = null;
  private pinnedDetail = false;
  private suppressClick = false;
  private pressTimer = 0;
  private pressStart = { x: 0, y: 0 };
  private _touchHint = needsCombatHelp();

  constructor(
    private panel: HTMLElement,
    private onInspect?: (control: HTMLElement | null) => void,
  ) {}

  get touchHint() {
    return this._touchHint;
  }

  isHudDetailOpen() {
    return !!this.floatInfo?.matches('.hud-detail.showing-detail');
  }

  /** Consumes a click suppressed by a long-press inspection on touch. */
  consumeSuppressedClick() {
    if (!this.suppressClick) return false;
    this.suppressClick = false;
    return true;
  }

  /** Binds hover, focus, long-press, and enemy card hover events on `panel`. */
  bind(
    signal: AbortSignal,
    hooks: {
      inBattle(): boolean;
      onHoverEnemy(id: string | null): void;
    },
  ) {
    const opts = { signal };
    this.panel.addEventListener(
      'pointerover',
      (e) => {
        if (e.pointerType === 'touch') return;
        this.pinnedDetail = false;
        const target = e.target as HTMLElement;
        this.showDetail(target);
        const card = target.closest<HTMLElement>('.target-button');
        if (card) hooks.onHoverEnemy(card.dataset.value ?? null);
      },
      opts,
    );
    this.panel.addEventListener(
      'pointerout',
      (e) => {
        const target = e.target as Element;
        const card = target.closest('.target-button');
        if (card && !card.contains(e.relatedTarget as Node))
          hooks.onHoverEnemy(null);
        if (e.pointerType === 'touch' || this.pinnedDetail) return;
        if (
          !(e.relatedTarget as HTMLElement | null)?.closest?.('[data-detail]')
        )
          this.showDetail(null);
      },
      opts,
    );
    this.panel.addEventListener(
      'focusin',
      (e) => this.showDetail(e.target as HTMLElement),
      opts,
    );
    this.panel.addEventListener(
      'focusout',
      (e) => {
        if ((e.target as HTMLElement).closest('[data-float-detail]'))
          this.floatDetail(null);
        if (
          this.pinnedDetail === false &&
          (e.target as HTMLElement).closest('.skill-button') &&
          !(e.relatedTarget as HTMLElement | null)?.closest?.('[data-detail]')
        )
          this.showDetail(null);
      },
      opts,
    );
    this.panel.addEventListener(
      'pointerdown',
      (e) => {
        if (e.pointerType === 'touch') {
          this.suppressClick = false;
          this.pinnedDetail = false;
          this.showDetail(null);
        }
        const el = (e.target as HTMLElement).closest<HTMLElement>(
          '[data-detail]',
        );
        if (e.pointerType !== 'touch' || !el) return;
        // Something that only explains itself opens on a tap, not a hold.
        if (el.hasAttribute('data-tap-detail')) {
          this.showDetail(el);
          this.pinnedDetail = true;
          return;
        }
        this.pressStart = { x: e.clientX, y: e.clientY };
        window.clearTimeout(this.pressTimer);
        this.pressTimer = window.setTimeout(() => {
          this.showDetail(el);
          this.pinnedDetail = true;
          this.suppressClick = true;
          if (hooks.inBattle()) this.dismissCombatHelp();
        }, 450);
      },
      opts,
    );
    this.panel.addEventListener(
      'pointermove',
      (e) => {
        if (
          e.pointerType === 'touch' &&
          Math.hypot(
            e.clientX - this.pressStart.x,
            e.clientY - this.pressStart.y,
          ) > 10
        )
          window.clearTimeout(this.pressTimer);
      },
      opts,
    );
    for (const type of ['pointerup', 'pointercancel', 'pointerleave'])
      this.panel.addEventListener(
        type,
        () => window.clearTimeout(this.pressTimer),
        opts,
      );
  }

  hideFloat() {
    this.floatInfo?.classList.remove('showing-detail');
  }

  clearInlineDetail() {
    this.onInspect?.(null);
    const detail = this.panel.querySelector('.last-log');
    detail?.classList.remove('showing-detail');
    detail?.replaceChildren();
  }

  /** Shows or clears the detail box for `el`. */
  showDetail(el: HTMLElement | null) {
    // Nothing explains itself under a drag.
    if (document.querySelector('.bottle-ghost, .gear-ghost')) el = null;
    this.onInspect?.(el);
    // Shop tiles in a scrolling panel use a box on the page itself.
    const float = el?.closest<HTMLElement>('[data-float-detail]') ?? null;
    this.floatDetail(float);
    if (float) return;
    // The potion seller has its own info box; elsewhere it is the log line.
    const line =
      this.panel.querySelector<HTMLElement>('.shop-info') ??
      this.panel.querySelector<HTMLElement>('.last-log');
    if (!line) return;
    const tile = el?.closest<HTMLElement>('[data-detail]');
    const detail = tile?.dataset.detail;
    line.innerHTML = detail
      ? detailMarkup(JSON.parse(detail) as CombatDetail)
      : '';
    line.classList.toggle('showing-detail', !!detail);
    // An enemy's move plaque sits high on the field, so its box goes
    // beside it, clear of the buttons in the top corner.
    if (detail && tile?.closest('.intent-spots')) {
      const at = tile.getBoundingClientRect(),
        box = this.panel.getBoundingClientRect();
      this.placeBeside(line, {
        left: at.left - box.left,
        right: at.right - box.left,
        top: at.top - box.top,
        bottom: at.bottom - box.top,
      });
    } else if (detail && tile) {
      const at = tile.getBoundingClientRect(),
        box = this.panel.getBoundingClientRect(),
        shop = line.classList.contains('shop-info');
      // Your slots sit at the top, so their box hangs below them.
      const below = tile.classList.contains('carried-slot');
      this.placeTag(
        line,
        at.left + at.width / 2 - box.left,
        below ? at.bottom - box.top + 10 : at.top - box.top - 10,
        shop,
        below,
      );
    }
  }

  /**
   * Stats for a hovered shop or HUD tile, in a floating box on the page
   * itself: above the tile, or below it near the top of the screen.
   */
  floatDetail(tile: HTMLElement | null) {
    const detail = tile?.dataset.detail;
    if (!tile || !detail) {
      this.floatInfo?.classList.remove('showing-detail');
      return;
    }
    if (!this.floatInfo) {
      this.floatInfo = document.createElement('div');
      this.floatInfo.className = 'float-info';
      this.floatInfo.setAttribute('aria-hidden', 'true');
    }
    const box = this.floatInfo;
    if (!box.isConnected) document.body.append(box);
    box.classList.toggle('hud-detail', !!tile.closest('.player-hud'));
    box.innerHTML = detailMarkup(JSON.parse(detail) as CombatDetail);
    box.classList.add('showing-detail');
    const at = tile.getBoundingClientRect(),
      width = box.offsetWidth,
      height = box.offsetHeight;
    const hud = tile.closest('.player-hud')?.getBoundingClientRect();
    if (hud) {
      // Under the whole HUD, so it never hides the bars and bottles; beside
      // it when a short screen leaves no room below.
      const below = hud.bottom + 6 + height <= innerHeight - 8;
      box.style.left = `${Math.max(8, Math.min(innerWidth - width - 8, below ? hud.left : hud.right + 6))}px`;
      box.style.top = `${below ? hud.bottom + 6 : Math.max(8, hud.top)}px`;
      return;
    }
    box.style.left = `${Math.max(8, Math.min(innerWidth - width - 8, at.left + at.width / 2 - width / 2))}px`;
    box.style.top = `${at.top - height - 10 < 8 ? at.bottom + 10 : at.top - height - 10}px`;
  }

  /**
   * Names the pointed-at enemy's next move in the detail line: a tag beside
   * its intent badge where the actions float, above it otherwise.
   */
  describeHovered(
    session: Session,
    hoveredId: string | null,
    canvas: HTMLCanvasElement,
    live?: LiveIntent,
  ) {
    if (hoveredId) this.onInspect?.(null);
    const line = this.panel.querySelector<HTMLElement>('.last-log'),
      fight = session.battle,
      index = fight?.enemies.findIndex((v) => v.id === hoveredId) ?? -1,
      enemy = fight?.enemies[index];
    if (!line) return;
    const intent = enemy && (live?.intent ?? fight!.intents[enemy.id]);
    line.innerHTML = intent
      ? detailMarkup(intentDetail(session, enemy!, intent))
      : '';
    line.classList.toggle('showing-detail', !!intent);
    if (!intent) return;
    const field = canvas.getBoundingClientRect(),
      box = this.panel.getBoundingClientRect(),
      unit = field.width / 1600,
      x = field.left - box.left + enemyX(index, fight!.enemies.length) * unit,
      y = field.top - box.top + INTENT_Y * unit,
      half = (INTENT_BADGE_SIZE[intentBadge(intent, enemy!).weight] / 2) * unit;
    if (floatingUi())
      this.placeBeside(line, {
        left: x - half,
        right: x + half,
        top: y - half,
        bottom: y + half,
      });
    else this.placeTag(line, x, field.top - box.top + (INTENT_Y - 66) * unit);
  }

  dismissCombatHelp() {
    this._touchHint = false;
    this.panel.querySelector('.combat-touch-hint')?.remove();
    try {
      localStorage.setItem(COMBAT_HELP_KEY, 'seen');
    } catch {
      /* Help still dismisses if storage is unavailable. */
    }
  }

  destroy() {
    window.clearTimeout(this.pressTimer);
    this.floatInfo?.remove();
    this.floatInfo = null;
  }

  /** With `below`, `y` is where the tag's top goes rather than its foot. */
  private placeTag(
    line: HTMLElement,
    x: number,
    y: number,
    always = false,
    below = false,
  ) {
    if (!always && !floatingUi()) {
      line.style.left = line.style.bottom = '';
      return;
    }
    const host = (line.offsetParent as HTMLElement | null) ?? this.panel,
      scale = host.getBoundingClientRect().width / host.offsetWidth || 1,
      width = host.offsetWidth,
      panelHeight = host.offsetHeight,
      half = line.offsetWidth / 2 + 8;
    x /= scale;
    y /= scale;
    line.style.left = `${Math.max(half, Math.min(width - half, x))}px`;
    const height = line.offsetHeight,
      top = Math.max(
        8,
        Math.min(panelHeight - height - 8, below ? y : y - height),
      );
    line.style.bottom = `${panelHeight - top - height}px`;
  }

  /**
   * Puts the detail box beside `anchor` (panel pixels), on whichever side
   * faces the middle of the screen, level with it and kept on screen.
   */
  private placeBeside(
    line: HTMLElement,
    anchor: { left: number; right: number; top: number; bottom: number },
  ) {
    const host = (line.offsetParent as HTMLElement | null) ?? this.panel,
      scale = host.getBoundingClientRect().width / host.offsetWidth || 1,
      width = host.offsetWidth,
      panelHeight = host.offsetHeight,
      half = line.offsetWidth / 2,
      gap = 14;
    const left = anchor.left / scale,
      right = anchor.right / scale,
      middle = (anchor.top + anchor.bottom) / 2 / scale;
    const toLeft = (left + right) / 2 > width / 2;
    let x = toLeft ? left - gap - half : right + gap + half;
    if (x - half < 8 || x + half > width - 8)
      x = toLeft ? right + gap + half : left - gap - half;
    line.style.left = `${Math.max(half + 8, Math.min(width - half - 8, x))}px`;
    const height = line.offsetHeight,
      top = Math.max(
        8,
        Math.min(panelHeight - height - 8, middle - height / 2),
      );
    line.style.bottom = `${panelHeight - top - height}px`;
  }
}
