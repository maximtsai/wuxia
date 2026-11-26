import { createGame } from './game/createGame';
import {
  applyPreferences,
  followDeviceMotion,
  loadPreferences,
} from './platform/preferences';
import { loadUiAtlas } from './game/ui/atlas';
import { setupDevice } from './platform/device';
import './style.css';
import './game/ui/ink-ui.css';
import './game/ui/service-scenes.css';
import './game/ui/combat-modern.css';
import './game/ui/overworld-modern.css';
import './game/ui/dialogue.css';

applyPreferences(loadPreferences(localStorage));
followDeviceMotion();
setupDevice();
// `?outline=off` or `?outline=on` in the address overrides the rim round
// characters for this visit.
const outline = new URLSearchParams(location.search).get('outline');
if (outline === 'on' || outline === 'off')
  document.documentElement.dataset.outline = String(outline === 'on');
document.documentElement.style.setProperty(
  '--service-table-image',
  `url("${import.meta.env.BASE_URL}images/services/table.png")`,
);

document.body.innerHTML = `<main><div id="game" aria-label="Room and battlefield"></div><section id="interface" aria-label="Game controls"></section></main>`;
let game: Awaited<ReturnType<typeof createGame>> | null = null;
try {
  await loadUiAtlas();
  // Canvas labels must be drawn after local fonts load (CSS alone cannot
  // invalidate Phaser text textures when a webfont becomes available).
  await Promise.allSettled([
    document.fonts.load('16px "Noto Sans"'),
    document.fonts.load('26px "Marcellus"'),
  ]);
  game = await createGame();
} catch (error) {
  const panel = document.querySelector<HTMLElement>('#interface')!;
  panel.innerHTML = `<section role="alert"><h2>The game could not start</h2><p>Reload the page. If the problem continues, include this detail in a bug report:</p><pre></pre></section>`;
  panel.querySelector('pre')!.textContent =
    error instanceof Error ? error.message : 'Unknown startup error';
}

window.addEventListener('beforeunload', () => game?.destroy(true), {
  once: true,
});

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    game?.destroy(true);
  });
}
