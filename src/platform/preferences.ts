import { languages, preferredLanguage, setLanguage } from '../text';

export const PREFERENCES_KEY = 'wandering-path.preferences';

export interface Preferences {
  music: number;
  soundEffects: number;
  screenShake: boolean;
  /** Animations and enemy turns at double speed. */
  fastCombat: boolean;
  /** The pale rim round every character. */
  outline: boolean;
  /** Short buzzes on hits and level-ups, where the device can. */
  vibration: boolean;
  /** Multiplies the HUD and panel sizes. */
  uiSize: UiSize;
  /** The language text is shown in (a code in `languages`, src/text). */
  language: string;
}

export type UiSize = 'small' | 'normal' | 'large';
export const UI_SIZES: Record<UiSize, number> = {
  small: 0.85,
  normal: 1,
  large: 1.18,
};

export const defaultPreferences = (): Preferences => ({
  music: 0.8,
  soundEffects: 0.8,
  screenShake: true,
  fastCombat: false,
  outline: true,
  vibration: true,
  uiSize: 'normal',
  // The browser's language when the game has it, else English.
  language: preferredLanguage(
    typeof navigator === 'undefined' ? [] : navigator.languages,
  ),
});

export interface PreferenceStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const volume = (value: unknown) =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value >= 0 &&
  value <= 1;

export function decodePreferences(raw: string): Preferences {
  const value = JSON.parse(raw) as Partial<Preferences>;
  if (
    !value ||
    !volume(value.music) ||
    !volume(value.soundEffects) ||
    typeof value.screenShake !== 'boolean' ||
    (value.fastCombat !== undefined && typeof value.fastCombat !== 'boolean') ||
    (value.outline !== undefined && typeof value.outline !== 'boolean') ||
    (value.vibration !== undefined && typeof value.vibration !== 'boolean') ||
    (value.uiSize !== undefined && !Object.hasOwn(UI_SIZES, value.uiSize))
  )
    throw new Error('Invalid preferences');
  // Reduce motion was a setting; the device's own setting now decides.
  delete (value as { reducedMotion?: unknown }).reducedMotion;
  // A language this build no longer has falls back, rather than failing.
  if (value.language !== undefined && !Object.hasOwn(languages, value.language))
    delete value.language;
  // Settings saved before a field existed keep the rest and use its default.
  return { ...defaultPreferences(), ...value } as Preferences;
}

export function loadPreferences(storage: PreferenceStorage) {
  try {
    const raw = storage.getItem(PREFERENCES_KEY);
    return raw ? decodePreferences(raw) : defaultPreferences();
  } catch {
    return defaultPreferences();
  }
}

export function savePreferences(
  storage: PreferenceStorage,
  preferences: Preferences,
) {
  const normalized = decodePreferences(JSON.stringify(preferences));
  storage.setItem(PREFERENCES_KEY, JSON.stringify(normalized));
}

/**
 * Reduced motion follows the device's own setting: the `reduced-motion` class
 * on the page root, which CSS and the rig read, tracks it as it changes.
 */
export function followDeviceMotion(
  root: HTMLElement = document.documentElement,
) {
  if (typeof matchMedia !== 'function') return;
  const query = matchMedia('(prefers-reduced-motion: reduce)');
  const apply = () => root.classList.toggle('reduced-motion', query.matches);
  apply();
  query.addEventListener('change', apply);
}

/** Puts the look-and-feel settings on the page root, where CSS and the rig read them. */
/** Cached vibration preference so combat impacts do not read localStorage every hit. */
let cachedVibration = true;

export function vibrationEnabled() {
  return cachedVibration;
}

export function applyPreferences(
  preferences: Preferences,
  root: HTMLElement = document.documentElement,
) {
  cachedVibration = preferences.vibration;
  root.dataset.screenShake = String(preferences.screenShake);
  root.dataset.outline = String(preferences.outline);
  root.dataset.uiSize = preferences.uiSize;
  root.lang = setLanguage(preferences.language);
}
