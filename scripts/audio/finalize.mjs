// Copies the picked listening copies into the game. See docs/tools.md.
//   npm run audio:finalize
// Reads scripts/audio/picks.mjs and references/audio/review/ (run
// `npm run audio:review` first). One pick becomes public/audio/<id>.mp3;
// several become <id>-1.mp3, <id>-2.mp3... public/audio/sounds.json lists
// every sound's files, for the game to load and pick between at random.
import {
  copyFile,
  mkdir,
  readdir,
  rm,
  writeFile,
  access,
} from 'node:fs/promises';
import { picks, source } from './picks.mjs';
import { format } from 'prettier';

const from = 'references/audio/review',
  to = 'public/audio';
await mkdir(to, { recursive: true });
// Start clean: everything in public/audio comes from this script.
for (const f of await readdir(to))
  if (f.endsWith('.mp3') || f === 'sounds.json') await rm(`${to}/${f}`);

const manifest = {};
let missing = 0;
for (const [id, variants] of Object.entries(picks)) {
  manifest[id] = [];
  for (const [i, variant] of variants.entries()) {
    const pick = source(id, variant);
    const src = `${from}/${pick.id}-${pick.variant}.mp3`;
    const name = variants.length === 1 ? `${id}.mp3` : `${id}-${i + 1}.mp3`;
    try {
      await access(src);
    } catch {
      console.log(`Missing ${src}: run npm run audio:review first.`);
      missing++;
      continue;
    }
    await copyFile(src, `${to}/${name}`);
    manifest[id].push(name);
  }
}
// Formatted like the rest of the project, so the format check passes.
await writeFile(
  `${to}/sounds.json`,
  await format(JSON.stringify(manifest), { parser: 'json' }),
);
const count = Object.values(manifest).flat().length;
console.log(
  `${count} file(s) in ${to}/ for ${Object.keys(manifest).length} sounds.`,
);
if (missing) process.exitCode = 1;
