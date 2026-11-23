import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import console from 'node:console';
import artwork from './ui/ink-art.mjs';
import { emblemSvg } from './ui/service-art.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'public/images/ui');
const source = path.join(root, 'references/ui/atlas');
await Promise.all([
  fs.mkdir(output, { recursive: true }),
  fs.mkdir(source, { recursive: true }),
]);
const width = 1024,
  gutter = 8;
let x = gutter,
  y = gutter,
  rowHeight = 0;
const frames = {},
  groups = [],
  rasterSources = new Map();
for (const art of [...artwork].sort(
  (a, b) => b.h - a.h || b.w - a.w || a.name.localeCompare(b.name),
)) {
  if (x + art.w + gutter > width) {
    x = gutter;
    y += rowHeight + gutter;
    rowHeight = 0;
  }
  frames[art.name] = {
    frame: { x, y, w: art.w, h: art.h },
    rotated: false,
    trimmed: false,
    spriteSourceSize: { x: 0, y: 0, w: art.w, h: art.h },
    sourceSize: { w: art.w, h: art.h },
    ...(art.slice ? { slice: art.slice } : {}),
  };
  // Embed each sprite master once, then frame its crop inside the atlas cell.
  let drawing = art.svg;
  if (art.crop) {
    if (!rasterSources.has(art.png)) {
      rasterSources.set(art.png, {
        id: `raster-${rasterSources.size}`,
        size: art.imageSize,
        png: (await fs.readFile(path.join(root, art.png))).toString('base64'),
      });
    }
    const { id } = rasterSources.get(art.png);
    const [, , cropWidth, cropHeight] = art.crop;
    const scale = Math.min((art.w - 6) / cropWidth, (art.h - 12) / cropHeight);
    const w = cropWidth * scale;
    const h = cropHeight * scale;
    const top = art.center ? (art.h - h) / 2 : art.h - 8 - h;
    drawing = `<svg x="${(art.w - w) / 2}" y="${top}" width="${w}" height="${h}" viewBox="${art.crop.join(' ')}" overflow="hidden"><use href="#${id}"/></svg>`;
  } else if (art.png) {
    const png = (await fs.readFile(path.join(root, art.png))).toString(
      'base64',
    );
    drawing = `<image width="${art.w}" height="${art.h}" preserveAspectRatio="xMidYMid meet" href="data:image/png;base64,${png}"/>`;
  }
  groups.push(
    `<g id="${art.name}" transform="translate(${x} ${y})">${drawing}</g>`,
  );
  x += art.w + gutter;
  rowHeight = Math.max(rowHeight, art.h);
}
const height = Math.ceil((y + rowHeight + gutter) / 16) * 16;
await fs.writeFile(
  path.join(root, 'public/favicon.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">${emblemSvg}</svg>`,
);
const rasters = Array.from(
  rasterSources.values(),
  ({ id, size, png }) =>
    `<image id="${id}" width="${size[0]}" height="${size[1]}" href="data:image/png;base64,${png}"/>`,
);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs>${rasters.join('\n')}</defs>${groups.join('\n')}</svg>`;
await fs.writeFile(path.join(source, 'ink-ui.svg'), svg);
await fs.writeFile(
  path.join(output, 'ink-ui.json'),
  JSON.stringify(
    {
      frames,
      meta: {
        app: 'The Wandering Path UI',
        image: 'ink-ui.png',
        format: 'RGBA8888',
        size: { w: width, h: height },
        scale: '1',
      },
    },
    null,
    2,
  ) + '\n',
);
let browser;
try {
  browser = await chromium.launch({ headless: true });
} catch {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
}
try {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 1,
  });
  await page.setContent(
    `<style>html,body{margin:0;background:transparent}svg{display:block}</style>${svg}`,
  );
  await page.screenshot({
    path: path.join(output, 'ink-ui.png'),
    omitBackground: true,
  });
} finally {
  await browser.close();
}
console.log(
  `Exported ${Object.keys(frames).length} UI sprites to ${width}×${height} ink-ui.png + ink-ui.json`,
);
