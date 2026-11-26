import { icon, type IconKind } from '../icons';
import type { Preferences, UiSize } from '../../platform/preferences';
import { languages, t, type TextKey } from '../../text';

type Switch = 'fastCombat' | 'screenShake' | 'outline' | 'vibration';

const SWITCHES: [Switch, TextKey, IconKind | null][] = [
  ['fastCombat', 'settings.fastCombat', 'fast'],
  ['screenShake', 'settings.screenShake', null],
  ['outline', 'settings.outline', null],
  ['vibration', 'settings.vibration', null],
];
const SIZES: UiSize[] = ['small', 'normal', 'large'];

export interface SettingsHooks {
  /** Current settings. */
  read(): Preferences;
  /** Save and apply; called on every slider step and toggle. */
  change(next: Preferences): void;
  /** Plays a click at the new sound-effects volume, so the slider is heard. */
  preview(): void;
  closed(): void;
}

/**
 * The settings dialog. It lives beside #interface rather than inside it, so
 * the panel's re-render never rebuilds a slider while it is being dragged.
 */
export class SettingsPanel {
  private root: HTMLElement | null = null;
  private abort: AbortController | null = null;
  private returnFocus: HTMLElement | null = null;

  constructor(
    private host: HTMLElement,
    private hooks: SettingsHooks,
  ) {}

  get isOpen() {
    return !!this.root;
  }

  open() {
    if (this.root) return;
    this.returnFocus = document.activeElement as HTMLElement | null;
    const p = this.hooks.read();
    const canVibrate = typeof navigator.vibrate === 'function';
    const slider = (
      key: 'music' | 'soundEffects',
      kind: IconKind,
      text: TextKey,
    ) => {
      const label = t(text);
      return `<label class="settings-row">${icon(kind)}<span>${label}</span><input type="range" min="0" max="100" step="5" data-pref="${key}" value="${Math.round(p[key] * 100)}" aria-label="${label}"></label>`;
    };
    // The language list shows once there is a second language to pick.
    const codes = Object.keys(languages);
    const languageRow =
      codes.length > 1
        ? `<label class="settings-row"><span></span><span>${t('settings.language')}</span><select data-language aria-label="${t('settings.language')}">${codes
            .map((code) => {
              const name = languages[code]['language.name'];
              return `<option value="${code}" lang="${code}" ${code === p.language ? 'selected' : ''}>${typeof name === 'string' ? name : code}</option>`;
            })
            .join('')}</select></label>`
        : '';
    const root = document.createElement('div');
    root.className = 'settings-scrim';
    root.innerHTML = `<section class="settings-panel fx-enter" role="dialog" aria-modal="true" aria-labelledby="settings-title"><header><h2 id="settings-title">${icon('settings')}${t('settings.title')}</h2><button class="settings-close" data-close aria-label="${t('settings.close')}">${icon('close')}</button></header>${languageRow}${slider('music', 'music', 'settings.music')}${slider('soundEffects', 'sound', 'settings.soundEffects')}${SWITCHES.filter(
      ([key]) => key !== 'vibration' || canVibrate,
    )
      .map(
        ([key, text, kind]) =>
          `<div class="settings-row">${kind ? icon(kind) : '<span></span>'}<span>${t(text)}</span><button class="settings-switch" role="switch" data-switch="${key}" aria-checked="${p[key]}" aria-label="${t(text)}"><i></i></button></div>`,
      )
      .join(
        '',
      )}<div class="settings-row"><span></span><span>${t('settings.uiSize')}</span><div class="settings-sizes" role="radiogroup" aria-label="${t('settings.uiSize')}">${SIZES.map(
      (size) =>
        `<button role="radio" data-size="${size}" aria-checked="${p.uiSize === size}" aria-label="${t(`settings.uiSize.${size}`)}">A</button>`,
    ).join('')}</div></div>${
      document.fullscreenEnabled
        ? `<div class="settings-row"><span></span><span>${t('settings.fullscreen')}</span><button class="settings-switch" role="switch" data-fullscreen aria-checked="${!!document.fullscreenElement}" aria-label="${t('settings.fullscreen')}"><i></i></button></div>`
        : ''
    }</section>`;
    this.host.append(root);
    this.root = root;
    const abort = (this.abort = new AbortController());
    const options = { signal: abort.signal };
    root.addEventListener(
      'input',
      (event) => {
        const input = event.target as HTMLInputElement;
        const key = input.dataset.pref as 'music' | 'soundEffects' | undefined;
        if (!key) return;
        this.hooks.change({
          ...this.hooks.read(),
          [key]: Number(input.value) / 100,
        });
      },
      options,
    );
    root.addEventListener(
      'change',
      (event) => {
        const target = event.target as HTMLElement;
        if (target.dataset.pref === 'soundEffects') this.hooks.preview();
        if (target.matches('[data-language]')) {
          this.hooks.change({
            ...this.hooks.read(),
            language: (target as HTMLSelectElement).value,
          });
          // Redrawn in the new language, keeping the dialog open.
          this.abort?.abort();
          this.root?.remove();
          this.root = null;
          this.open();
          (this.root as HTMLElement | null)
            ?.querySelector<HTMLElement>('[data-language]')
            ?.focus();
        }
      },
      options,
    );
    root.addEventListener(
      'click',
      (event) => {
        const target = event.target as HTMLElement;
        if (target === root || target.closest('[data-close]')) {
          this.close();
          return;
        }
        const toggle = target.closest<HTMLButtonElement>('[data-switch]');
        if (toggle) {
          const key = toggle.dataset.switch as Switch;
          const next = { ...this.hooks.read(), [key]: !this.hooks.read()[key] };
          toggle.setAttribute('aria-checked', String(next[key]));
          this.hooks.change(next);
          if (key === 'vibration' && next.vibration) navigator.vibrate?.(30);
          this.hooks.preview();
          return;
        }
        const size = target.closest<HTMLButtonElement>('[data-size]');
        if (size) {
          root
            .querySelectorAll('[data-size]')
            .forEach((b) => b.setAttribute('aria-checked', String(b === size)));
          this.hooks.change({
            ...this.hooks.read(),
            uiSize: size.dataset.size as UiSize,
          });
          this.hooks.preview();
          return;
        }
        const full = target.closest<HTMLButtonElement>('[data-fullscreen]');
        if (full) {
          const leave = !!document.fullscreenElement;
          void (
            leave
              ? document.exitFullscreen()
              : document.documentElement.requestFullscreen()
          )
            .then(() => full.setAttribute('aria-checked', String(!leave)))
            .catch(() => {});
          this.hooks.preview();
        }
      },
      options,
    );
    root.addEventListener(
      'keydown',
      (event) => {
        // The game's own keys (walking, shortcuts) stay out of the dialog.
        event.stopPropagation();
        if (event.key === 'Escape') this.close();
      },
      options,
    );
    root.querySelector<HTMLElement>('input')?.focus({ preventScroll: true });
  }

  close() {
    if (!this.root) return;
    this.abort?.abort();
    this.root.remove();
    this.root = null;
    this.returnFocus?.focus?.({ preventScroll: true });
    this.hooks.closed();
  }

  toggle() {
    if (this.root) this.close();
    else this.open();
  }

  destroy() {
    this.abort?.abort();
    this.root?.remove();
    this.root = null;
  }
}
