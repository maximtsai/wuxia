// Generates sound-effect candidates with ElevenLabs. See docs/tools.md.
//   npm run audio:generate                       3 versions of each sound that has none yet
//   npm run audio:generate -- ui-click coins     only these sounds
//   npm run audio:generate -- --variants 1       versions per sound
//   npm run audio:generate -- door-slide --new 3 three more versions, numbered
//                                                after every earlier one
// Needs ELEVENLABS_API_KEY in .env. Existing files are kept, so a rerun only
// fills gaps. Output: references/audio/candidates/<id>/v<n>.mp3
import { mkdir, writeFile, access, rm, readdir } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { sounds, style } from './sounds.mjs';
import { picks } from './picks.mjs';

const key = process.env.ELEVENLABS_API_KEY;
if (!key) {
  console.log('Add ELEVENLABS_API_KEY to .env first.');
  process.exit(1);
}
const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i < 0 ? fallback : args[i + 1];
};
const variants = Number(flag('variants', 3));
const fresh = Number(flag('new', 0));
/** Highest version number used so far, kept or rejected. */
async function lastVersion(id) {
  let last = 0;
  for (const dir of ['candidates', 'rejected'])
    for (const f of await readdir(`references/audio/${dir}/${id}`).catch(
      () => [],
    ))
      last = Math.max(last, Number(/^v(\d+)\.mp3$/.exec(f)?.[1] ?? 0));
  return last;
}
const only = args.filter(
  (a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'),
);
// With no names given, only sounds with no versions and no pick (a pick may
// borrow another sound's version), so a plain rerun never adds to them.
const chosen = only.length
  ? sounds.filter((s) => only.includes(s.id))
  : (
      await Promise.all(
        sounds.map(async (s) =>
          picks[s.id] || (await lastVersion(s.id)) ? null : s,
        ),
      )
    ).filter(Boolean);
const exists = (path) =>
  access(path).then(
    () => true,
    () => false,
  );
const api = 'https://api.elevenlabs.io/v1';
/** A result whose loudest moment is below this is near-silent: retried. */
const QUIET_DB = -20,
  ATTEMPTS = 3;

/** Peak level in dB, measured with ffmpeg. */
async function peakDb(file) {
  const { stderr } = await promisify(execFile)('ffmpeg', [
    '-hide_banner',
    '-i',
    file,
    '-af',
    'volumedetect',
    '-f',
    'null',
    '-',
  ]);
  return Number(/max_volume: (-?[\d.]+) dB/.exec(stderr)?.[1] ?? -99);
}

/** Credits used so far this period, or null when the key may not read it. */
async function creditsUsed() {
  const r = await fetch(`${api}/user/subscription`, {
    headers: { 'xi-api-key': key },
  });
  return r.ok ? (await r.json()).character_count : null;
}

const before = await creditsUsed();
let made = 0;
for (const sound of chosen) {
  const dir = `references/audio/candidates/${sound.id}`;
  await mkdir(dir, { recursive: true });
  const first = fresh ? (await lastVersion(sound.id)) + 1 : 1,
    last = fresh ? first + fresh - 1 : variants;
  for (let v = first; v <= last; v++) {
    const file = `${dir}/v${v}.mp3`;
    if (await exists(file)) continue;
    for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
      const r = await fetch(
        `${api}/sound-generation?output_format=mp3_44100_128`,
        {
          method: 'POST',
          headers: { 'xi-api-key': key, 'content-type': 'application/json' },
          body: JSON.stringify({
            text: `${sound.prompt} ${sound.style ?? style}`,
            duration_seconds: Math.max(1, sound.seconds),
            prompt_influence: 0.6,
          }),
        },
      );
      if (!r.ok) {
        console.log(
          `${sound.id} v${v}: HTTP ${r.status} ${(await r.text()).slice(0, 300)}`,
        );
        process.exitCode = 1;
        break;
      }
      await writeFile(file, Buffer.from(await r.arrayBuffer()));
      const peak = await peakDb(file);
      if (peak >= QUIET_DB) {
        made++;
        console.log(`${file} (peak ${peak} dB)`);
        break;
      }
      await rm(file);
      console.log(`${sound.id} v${v}: near-silent (peak ${peak} dB), retrying`);
    }
  }
}
const after = await creditsUsed();
console.log(
  `${made} new file(s).` +
    (before !== null && after !== null
      ? ` Credits used: ${after - before}.`
      : ''),
);
