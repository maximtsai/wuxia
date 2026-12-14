import { vibrationEnabled } from './preferences';

/**
 * Phone niceties: full screen and a landscape lock on the first touch, an
 * offline copy once installed, and short vibrations behind the setting.
 * Each is optional; a browser without it simply skips it.
 */
export function setupDevice() {
  // Marks the page while the last press was a finger, for touch-only CSS
  // that a phone's media queries don't always catch (see .walk-hint).
  window.addEventListener(
    'pointerdown',
    (event) =>
      document.documentElement.classList.toggle(
        'touch-input',
        event.pointerType === 'touch',
      ),
    { capture: true, passive: true },
  );
  // Browsers allow full screen only from a gesture, so the first tap asks.
  window.addEventListener('pointerdown', function first(event) {
    if (event.pointerType !== 'touch') return;
    window.removeEventListener('pointerdown', first);
    if (!document.fullscreenEnabled || document.fullscreenElement) return;
    document.documentElement
      .requestFullscreen({ navigationUI: 'hide' })
      .then(() =>
        (
          screen.orientation as ScreenOrientation & {
            lock?: (o: string) => Promise<void>;
          }
        )
          .lock?.('landscape')
          .catch(() => {}),
      )
      .catch(() => {});
  });
  // Production builds keep a copy of the game for offline play.
  if (import.meta.env.PROD && 'serviceWorker' in navigator)
    window.addEventListener('load', () => {
      void navigator.serviceWorker
        .register(`${import.meta.env.BASE_URL}sw.js`)
        .catch(() => {});
    });
}

/** A short vibration (ms, or an on/off pattern) when the setting allows it. */
export function buzz(pattern: number | number[]) {
  if (typeof navigator.vibrate !== 'function') return;
  // Browsers refuse (and log) vibration before the first tap.
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive)
    return;
  if (!vibrationEnabled()) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    /* Some browsers refuse vibration without a recent gesture. */
  }
}
