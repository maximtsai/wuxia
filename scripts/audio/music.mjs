// Generates music candidates with ElevenLabs. See docs/tools.md.
//   npm run audio:music                    every theme that has none yet
//   npm run audio:music -- combat --new 2  more versions of one theme
//   npm run audio:music -- --pick temple-v2 combat-v1
//                                          level the picks into public/audio
// Output: references/audio/music/<id>-v<n>.mp3; picks go to
// public/audio/music/<id>.mp3 with public/audio/music.json (loop points).
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';

/** Instrumental loops; every prompt shares the same instruments and mood. */
const style =
  'Instrumental only, no vocals. Traditional Chinese instruments: guzheng, dizi flute, erhu, soft hand drums. Hand-drawn wuxia game soundtrack, seamless loop.';
export const themes = [
  {
    id: 'temple',
    seconds: 75,
    prompt:
      'Calm, warm and unhurried temple theme for exploring an old wooden temple: gentle guzheng plucks, a soft dizi melody, light wood block.',
  },
  {
    id: 'combat',
    seconds: 60,
    prompt:
      'Driving martial-arts battle theme: urgent hand drums and taiko, fast guzheng runs, a bold erhu line, steady tension without becoming chaotic.',
  },
];
const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i < 0 ? fallback : args[i + 1];
};
const only = args.filter(
  (a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'),
);
const fresh = Number(flag('new', 0));
const dir = 'references/audio/music';

/** Mean loudness each theme is levelled to, under the sound effects (-20). */
const TARGET = { temple: -24, combat: -22 };
/** Loudness of each half second, in dB. */
function envelope(file) {
  const out = spawnSync(
    'ffmpeg',
    [
      '-hide_banner',
      '-i',
      file,
      '-af',
      'asetnsamples=22050,astats=metadata=1:reset=1,ametadata=print:key=lavfi.astats.Overall.RMS_level',
      '-f',
      'null',
      '-',
    ],
    { encoding: 'utf8' },
  ).stderr;
  return [...out.matchAll(/RMS_level=(-?[\d.]+|-inf)/g)].map((m) =>
    m[1] === '-inf' ? -120 : Number(m[1]),
  );
}
if (args.includes('--pick')) {
  const picks = args.slice(args.indexOf('--pick') + 1);
  const manifest = JSON.parse(
    await readFile('public/audio/music.json', 'utf8').catch(() => '{}'),
  );
  await mkdir('public/audio/music', { recursive: true });
  for (const pick of picks) {
    const id = pick.replace(/-v\d+$/, '');
    const source = `${dir}/${pick}.mp3`;
    const levels = envelope(source);
    const loud = levels.filter((db) => db > -60);
    // Mean of the power, as volumedetect reports it.
    const mean =
      10 *
      Math.log10(
        loud.reduce((sum, db) => sum + 10 ** (db / 10), 0) / loud.length,
      );
    // The loop ends half a second before the last stretch that is still
    // within 10 dB of the mean, so a final hit or fade-out is never heard;
    // the game crossfades into the opening before that point.
    let last = levels.length - 1;
    while (last > 0 && levels[last] < mean - 10) last--;
    const loopEnd = Math.max(10, last * 0.5 - 0.5);
    const gain = (TARGET[id] ?? -23) - mean;
    execFileSync('ffmpeg', [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-i',
      source,
      '-t',
      String(loopEnd + 0.5),
      '-af',
      `volume=${gain.toFixed(1)}dB,alimiter=limit=0.89`,
      '-b:a',
      '112k',
      `public/audio/music/${id}.mp3`,
    ]);
    manifest[id] = { file: `music/${id}.mp3`, loopEnd, source: pick };
    console.log(
      `${id} <- ${pick}: ${gain.toFixed(1)} dB, loops at ${loopEnd}s`,
    );
  }
  await writeFile(
    'public/audio/music.json',
    `${JSON.stringify(manifest, null, 2)}
`,
  );
  process.exit(0);
}
const key = process.env.ELEVENLABS_API_KEY;
if (!key) {
  console.log('Add ELEVENLABS_API_KEY to .env first.');
  process.exit(1);
}
const existing = await readdir(dir).catch(() => []);
for (const theme of themes) {
  if (only.length && !only.includes(theme.id)) continue;
  const versions = existing
    .map((f) => new RegExp(`^${theme.id}-v(\\d+)\\.mp3$`).exec(f)?.[1])
    .filter(Boolean)
    .map(Number);
  const last = versions.length ? Math.max(...versions) : 0;
  const count = fresh || (last ? 0 : 2);
  for (let v = last + 1; v <= last + count; v++) {
    const r = await fetch(
      'https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128',
      {
        method: 'POST',
        headers: { 'xi-api-key': key, 'content-type': 'application/json' },
        body: JSON.stringify({
          prompt: `${theme.prompt} ${style}`,
          music_length_ms: theme.seconds * 1000,
        }),
      },
    );
    if (!r.ok) {
      console.log(
        `${theme.id} v${v}: HTTP ${r.status} ${(await r.text()).slice(0, 300)}`,
      );
      process.exitCode = 1;
      break;
    }
    const file = `${dir}/${theme.id}-v${v}.mp3`;
    await writeFile(file, Buffer.from(await r.arrayBuffer()));
    console.log(file);
  }
}
