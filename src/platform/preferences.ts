export const PREFERENCES_KEY = 'wandering-path.preferences';

export interface Preferences {
  music: number;
  soundEffects: number;
  reducedMotion: boolean;
  screenShake: boolean;
  /** Animations and enemy turns at double speed. */
  fastCombat: boolean;
  /** The pale rim round every character. */
  outline: boolean;
  /** Short buzzes on hits and level-ups, where the device can. */
  vibration: boolean;
  /** Multiplies the HUD and panel sizes. */
  uiSize: UiSize;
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
  reducedMotion: false,
  screenShake: true,
  fastCombat: false,
  outline: true,
  vibration: true,
  uiSize: 'normal',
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
    typeof value.reducedMotion !== 'boolean' ||
    typeof value.screenShake !== 'boolean' ||
    (value.fastCombat !== undefined && typeof value.fastCombat !== 'boolean') ||
    (value.outline !== undefined && typeof value.outline !== 'boolean') ||
    (value.vibration !== undefined && typeof value.vibration !== 'boolean') ||
    (value.uiSize !== undefined && !Object.hasOwn(UI_SIZES, value.uiSize))
  )
    throw new Error('Invalid preferences');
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

/** Puts the look-and-feel settings on the page root, where CSS and the rig read them. */
export function applyPreferences(
  preferences: Preferences,
  root: HTMLElement = document.documentElement,
) {
  root.classList.toggle('reduced-motion', preferences.reducedMotion);
  root.dataset.screenShake = String(preferences.screenShake);
  root.dataset.outline = String(preferences.outline);
  root.dataset.uiSize = preferences.uiSize;
}
