// Small, hand-authored barracks props. No baked lighting or ground shadows.
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const output = 'public/images/rooms/shared';
const source = 'references/room-details';
await Promise.all([
  mkdir(output, { recursive: true }),
  mkdir(source, { recursive: true }),
]);
const drawings = [
  {
    name: 'kit-bench',
    width: 320,
    height: 170,
    art: `
      <path fill="#6f492d" d="M29 111 45 111 43 158 29 159ZM273 111 289 111 291 157 276 157Z"/>
      <path fill="#9b683e" d="m14 89 285-2 14 22-298 3Z"/>
      <path fill="#704a2e" d="m15 112 298-3-2 13-294 3Z"/>
      <path fill="#7c8871" d="m64 45 92-2 24 19-9 30-112-1-9-24Z"/>
      <path fill="#929d83" d="m60 57 105-1 10 13-114 3Z"/>
      <path fill="#65745f" d="m91 72 67-1 13 19-113 1 2-18Z"/>
      <path fill="#b4604b" d="m101 44 17-1 4 48-16 1Z"/>
      <path fill="none" stroke="#454a3c" stroke-width="2" d="m67 81 26-2m37-2 26 1"/>
      <path fill="#5d4838" d="m222 39 20 2 4 32 20 9-1 11-51-1 2-14Z"/>
      <path fill="#705844" d="m252 44 19 1 4 30 18 8-1 10-44-1-1-11Z"/>
      <path fill="none" stroke-width="2" d="m221 56 17 1m16 4 13 1m-229 40 74-1m91-2 70 1"/>`,
  },
  {
    name: 'mess-crate',
    width: 190,
    height: 160,
    art: `
      <path fill="#96643d" d="m17 88 147 1 10 52-156 5Z"/>
      <path fill="#b17b47" d="m17 88 12-15 135 1 10 15Z"/>
      <path fill="none" d="m28 99 4 36m42-35 1 35m42-34 1 34m39-34 4 32"/>
      <path fill="#d9c596" d="m36 56 71 1-14 24-43 1Z"/>
      <path fill="#c5b18a" d="m34 46 75 2-13 19-47-1Z"/>
      <path fill="#eee0b9" d="M34 46c8-13 64-12 75 2-15 11-64 10-75-2Z"/>
      <path fill="#b8ab81" d="m130 46 26 1 1 32-26 1Z"/>
      <path fill="none" d="M156 52c19-6 20 22 1 19"/>
      <path fill="#dfca9f" d="M131 46c1-7 24-7 25 1-3 7-23 7-25-1Z"/>
      <path fill="none" stroke="#6a4a2b" d="m30 26 75 20m-67-28 70 24"/>
      <path fill="#a99266" d="m115 86 37 1-9 29-28-8Z"/>`,
  },
  {
    name: 'travel-bundle',
    width: 220,
    height: 145,
    art: `
      <path fill="#9b7953" d="m24 58 115-2 23 11-5 53-128 1-14-20Z"/>
      <path fill="#b39b70" d="m29 67 109-2 16 9-15 14-111 2Z"/>
      <path fill="#7e896e" d="m37 34 104-3c30 0 32 54 2 57L34 90c-27-6-27-51 3-56Z"/>
      <path fill="#96a17e" d="M140 31c-26 2-25 55 3 57 31-5 29-55-3-57Z"/>
      <path fill="none" d="M143 44c-14 0-14 31 0 31 15-1 14-26 1-27"/>
      <path fill="#b7a279" d="m68 33 11-1 3 55-11 1Z"/>
      <path fill="#74543a" d="m180 54 24 3-2 64-40-1 2-44Z"/>
      <path fill="#9c7852" d="m169 77 20-7 14 6-22 10Z"/>
      <path fill="none" stroke-width="2" d="m35 104 23-1m29-1 45 1"/>`,
  },
  {
    name: 'scroll-basket',
    width: 160,
    height: 165,
    art: `
      <path fill="#e2cf9d" d="m38 31 22-6 17 87-22 4Zm48-9 22 3-8 86-24-2Zm29 29 18 6-20 62-19-4Z"/>
      <path fill="#96724a" d="m33 30 27-7 2 9-27 8Zm52-11 27 4-2 9-27-4Zm28 28 25 9-3 8-25-9Z"/>
      <path fill="#a17a48" d="m22 91 118 1-12 58-93 1Z"/>
      <path fill="#bd9458" d="m18 88 124-1-1 13-119 2Z"/>
      <path fill="none" stroke-width="2" d="m34 113 96-1m-92 16 88-1m-72-23 5 43m18-43 1 43m20-43-3 43m18-43-5 43"/>`,
  },
];
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  for (const { name, width, height, art } of drawings) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><g stroke="#392719" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${art}</g></svg>`;
    await writeFile(`${source}/${name}.svg`, svg);
    await page.setViewportSize({ width, height });
    await page.setContent(
      `<style>html,body{margin:0;background:transparent}svg{display:block}</style>${svg}`,
    );
    await page.screenshot({
      path: `${output}/${name}.png`,
      omitBackground: true,
    });
    console.log(`Exported ${name}.png`);
  }
} finally {
  await browser.close();
}
