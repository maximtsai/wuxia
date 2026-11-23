// Screenshot every screen for before/after review. See docs/tools.md.
//   npm run shots                      everything, desktop and phone
//   npm run shots -- rooms fights      only some groups
//   npm run shots -- --desktop         one viewport (or --phone)
// Starts its own dev server (jump links need it) and writes
// shots/<date-time>/<viewport>/<name>.png plus an index.html contact sheet.
/* global document, localStorage */
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer, runnerImport } from 'vite';

const args = process.argv.slice(2);
const groups = args.filter((a) => !a.startsWith('--'));
const want = (g) => !groups.length || groups.includes(g);
const viewports = [
  ['desktop', { width: 1600, height: 900 }],
  ['phone', { width: 390, height: 844 }],
].filter(
  ([name]) => !args.includes(`--${name === 'desktop' ? 'phone' : 'desktop'}`),
);

const quiet = { configFile: false, logLevel: 'error' };
const { module: world } = await runnerImport('/src/content/world.ts', quiet);

/** The fewest campaign stages that show every enemy type at least once. */
function fightsCoveringEveryType() {
  const stages = Object.entries(world.campaign),
    seen = new Set(),
    picked = [];
  const all = new Set(stages.flatMap(([, d]) => d.enemies.map((e) => e.type)));
  while (seen.size < all.size) {
    const [id, d] = stages
      .map(([id, d]) => [
        id,
        d,
        d.enemies.filter((e) => !seen.has(e.type)).length,
      ])
      .sort((a, b) => b[2] - a[2])[0];
    d.enemies.forEach((e) => seen.add(e.type));
    picked.push(id);
  }
  return picked;
}

const base = '?class=warrior&level=12&unlock=all';
const shots = [];
if (want('class')) shots.push({ name: 'class-screen', url: '/' });
if (want('rooms'))
  for (const room of Object.keys(world.rooms))
    shots.push({ name: `room-${room}`, url: `/${base}&room=${room}` });
if (want('menus'))
  for (const [key, menu] of Object.entries({
    m: 'map',
    j: 'journal',
    c: 'progression',
    i: 'equipment',
    k: 'skills',
    o: 'options',
  }))
    shots.push({ name: `menu-${menu}`, url: `/${base}&room=entry`, key });
if (want('fights'))
  for (const stage of fightsCoveringEveryType())
    shots.push({
      name: `fight-${stage}`,
      url: `/?fight=${stage}&class=warrior`,
    });
if (want('rig'))
  shots.push({ name: 'rig-enemies', url: '/?rigPreview=1&enemies=1' });

/** Waits until the canvas has fitted the window and stopped resizing. */
async function settle(page) {
  await page.locator('canvas').waitFor();
  let last = '';
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(250);
    const box = await page.locator('canvas').boundingBox();
    const size = `${Math.round(box?.width ?? 0)}x${Math.round(box?.height ?? 0)}`;
    if (i >= 5 && size === last) break;
    last = size;
  }
  await page.waitForTimeout(500);
}

const server = await createServer({
  logLevel: 'error',
  server: { port: 5190, strictPort: false },
});
await server.listen();
const origin = server.resolvedUrls.local[0].replace(/\/$/, '');
const now = new Date(),
  two = (n) => String(n).padStart(2, '0');
const stamp = `${now.getFullYear()}${two(now.getMonth() + 1)}${two(now.getDate())}-${two(now.getHours())}${two(now.getMinutes())}`;
const out = `shots/${stamp}`;
// GPU rendering is about a third faster than headless software WebGL.
const browser = await chromium.launch({
  args: ['--enable-gpu', '--use-angle=gl', '--ignore-gpu-blocklist'],
});
const problems = [];
try {
  for (const [viewport, size] of viewports) {
    await mkdir(`${out}/${viewport}`, { recursive: true });
    const queue = [...shots];
    // Two pages at a time (more starves the game loops). Each worker keeps one
    // context so the dev server's modules stay cached; storage is reset before
    // every page, with fast combat on so fights reach your turn sooner.
    await Promise.all(
      Array.from({ length: 2 }, async () => {
        const context = await browser.newContext({
          viewport: size,
          hasTouch: viewport === 'phone',
        });
        await context.addInitScript(
          (preferences) => {
            localStorage.clear();
            localStorage.setItem('wandering-path.preferences', preferences);
          },
          JSON.stringify({
            music: 0.8,
            soundEffects: 0.8,
            reducedMotion: false,
            screenShake: true,
            fastCombat: true,
          }),
        );
        for (let shot; (shot = queue.shift());) {
          const page = await context.newPage();
          page.on('pageerror', (e) =>
            problems.push(`${viewport}/${shot.name}: ${e.message}`),
          );
          await page.goto(origin + shot.url);
          await settle(page);
          // Fights: wait until it is your turn with nothing animating. Checked
          // twice, since statuses can tick just after your turn starts.
          if (shot.url.includes('fight='))
            for (let i = 0; i < 2; i++)
              await page
                .waitForFunction(
                  () => {
                    const text =
                      document.querySelector('#interface')?.textContent ?? '';
                    return (
                      text.includes('Your turn') &&
                      !!document.querySelector(
                        '[data-command="use"]:not([disabled])',
                      )
                    );
                  },
                  null,
                  { timeout: 20_000 },
                )
                .then(() => page.waitForTimeout(800))
                .catch(() =>
                  problems.push(
                    `${viewport}/${shot.name}: never reached a calm turn`,
                  ),
                );
          if (shot.key) {
            await page.keyboard.press(shot.key);
            await page.waitForTimeout(500);
          }
          await page.screenshot({
            path: `${out}/${viewport}/${shot.name}.png`,
          });
          await page.close();
        }
        await context.close();
      }),
    );
  }
} finally {
  await browser.close();
  await server.close();
}

const sheet = viewports
  .map(
    ([viewport]) =>
      `<h2>${viewport}</h2><div class="grid">${shots
        .map(
          (s) =>
            `<figure><a href="${viewport}/${s.name}.png"><img src="${viewport}/${s.name}.png" loading="lazy"></a><figcaption>${s.name}</figcaption></figure>`,
        )
        .join('')}</div>`,
  )
  .join('');
await writeFile(
  `${out}/index.html`,
  `<!doctype html><meta charset="utf-8"><title>Shots ${stamp}</title><style>body{font:14px sans-serif;background:#1b1510;color:#eee;margin:16px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:12px}figure{margin:0}img{width:100%;border:1px solid #444}figcaption{padding:4px 0}</style><h1>Shots ${stamp}</h1>${sheet}`,
);
console.log(
  `${shots.length * viewports.length} screenshots in ${out}/ (open index.html)`,
);
if (problems.length) {
  console.log('Page errors:\n  ' + problems.join('\n  '));
  process.exitCode = 1;
}
