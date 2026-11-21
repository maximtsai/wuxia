// Prepares sound candidates for listening. See docs/tools.md.
//   npm run audio:review               every candidate
//   npm run audio:review -- --no-ai    skip the Gemini opinions
// For each references/audio/candidates/<id>/v<n>.mp3 it:
//   1. measures length, peak and loudness, and the silence at each end;
//   2. writes a listening copy to references/audio/review/<id>-v<n>.mp3 with
//      the silence trimmed, short fades, and loudness matched across sounds;
//   3. asks Gemini (GEMINI_API_KEY in .env) what it hears and how well it
//      matches the prompt. Gemini can be confidently wrong (it once praised a
//      near-silent file), so its notes are a hint, never a verdict.
// Then writes references/audio/review/index.html, the listening page.
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { sounds } from './sounds.mjs';
import { usedVersions } from './picks.mjs';

const run = promisify(execFile);
const useAi = !process.argv.includes('--no-ai') && !!process.env.GEMINI_API_KEY;
// Earlier notes are reused unless --fresh, so only new versions cost a call.
const fresh = process.argv.includes('--fresh');
const MODEL = 'gemini-2.5-pro';
/** Every listening copy is brought to this average level, with a -1 dB ceiling. */
const TARGET_MEAN_DB = -20;
const root = 'references/audio';
await mkdir(`${root}/review`, { recursive: true });

async function ffmpeg(args) {
  const { stderr } = await run('ffmpeg', ['-hide_banner', ...args], {
    maxBuffer: 1 << 24,
  });
  return stderr;
}
async function measure(file) {
  const vol = await ffmpeg([
    '-i',
    file,
    '-af',
    'volumedetect',
    '-f',
    'null',
    '-',
  ]);
  const sil = await ffmpeg([
    '-i',
    file,
    '-af',
    'silencedetect=noise=-45dB:d=0.02',
    '-f',
    'null',
    '-',
  ]);
  const { stdout } = await run('ffprobe', [
    '-v',
    'error',
    '-show_entries',
    'format=duration',
    '-of',
    'csv=p=0',
    file,
  ]);
  const duration = Number(stdout);
  const starts = [...sil.matchAll(/silence_start: (-?[\d.]+)/g)].map((m) =>
    Number(m[1]),
  );
  const ends = [...sil.matchAll(/silence_end: ([\d.]+)/g)].map((m) =>
    Number(m[1]),
  );
  // ffmpeg ends a silence that runs to the end of the file at the end.
  const lead =
    starts[0] !== undefined && starts[0] <= 0.001 ? (ends[0] ?? duration) : 0;
  const lastStart = starts.at(-1),
    lastEnd = ends.at(-1);
  const tail =
    lastStart !== undefined &&
    lastStart > 0.001 &&
    (lastEnd === undefined ||
      lastEnd >= duration - 0.01 ||
      starts.length > ends.length)
      ? duration - lastStart
      : 0;
  return {
    duration,
    peak: Number(/max_volume: (-?[\d.]+)/.exec(vol)?.[1]),
    mean: Number(/mean_volume: (-?[\d.]+)/.exec(vol)?.[1]),
    lead,
    tail,
  };
}

/** Time of the first 20 ms window whose energy (RMS) is within 8 dB of the loudest. */
async function firstHit(file) {
  const { stdout } = await run(
    'ffmpeg',
    [
      '-hide_banner',
      '-i',
      file,
      '-af',
      'aresample=44100,asetnsamples=n=882:p=0,astats=metadata=1:reset=1,ametadata=print:key=lavfi.astats.Overall.RMS_level:file=-',
      '-f',
      'null',
      '-',
    ],
    { maxBuffer: 1 << 24 },
  );
  const frames = [
    ...stdout.matchAll(
      /pts_time:([\d.]+)\s+lavfi\.astats\.Overall\.RMS_level=(-?[\d.]+|-inf)/g,
    ),
  ].map((m) => ({
    t: Number(m[1]),
    db: m[2] === '-inf' ? -200 : Number(m[2]),
  }));
  const loudest = Math.max(...frames.map((f) => f.db));
  return frames.find((f) => f.db >= loudest - 8)?.t ?? 0;
}

/** Trim silence at both ends and fade, then match loudness on what is left. */
async function prepare(src, out, m, sound) {
  let start = Math.max(0, m.lead - 0.01);
  if (sound.startAtHit !== undefined)
    start = Math.max(start, (await firstHit(src)) - sound.startAtHit);
  // Keep 80 ms of the quiet tail so ringing sounds end naturally.
  const end = Math.max(
    start + 0.05,
    Math.min(m.duration, m.duration - m.tail + 0.08),
  );
  const length = end - start;
  const trimmed = out.replace(/\.mp3$/, '.tmp.wav');
  await ffmpeg([
    '-y',
    '-ss',
    start.toFixed(3),
    '-t',
    length.toFixed(3),
    '-i',
    src,
    '-af',
    `afade=t=in:d=0.005,afade=t=out:st=${Math.max(0, length - 0.04).toFixed(3)}:d=0.04`,
    trimmed,
  ]);
  const level = await ffmpeg([
    '-i',
    trimmed,
    '-af',
    'volumedetect',
    '-f',
    'null',
    '-',
  ]);
  const mean = Number(/mean_volume: (-?[\d.]+)/.exec(level)?.[1]);
  const gain = TARGET_MEAN_DB + (sound.level ?? 0) - mean;
  await ffmpeg([
    '-y',
    '-i',
    trimmed,
    '-af',
    `volume=${gain.toFixed(1)}dB,alimiter=limit=0.89:level=false`,
    '-b:a',
    '160k',
    out,
  ]);
  await rm(trimmed);
  return { start, length, gain };
}

async function ask(file, prompt) {
  const audio = (await readFile(file)).toString('base64');
  const question = `This is a candidate sound effect for a 2D martial-arts game. It was requested as: "${prompt}"
Listen carefully. Reply as JSON only: {"heard": "<what it actually sounds like, under 25 words>", "match": <1-5, how well it fits the request>, "problems": "<clicks, hiss, clipping, cut-off ending, wrong sound, or none>"}`;
  for (let tries = 0; tries < 3; tries++) {
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: 'POST',
        headers: {
          'x-goog-api-key': process.env.GEMINI_API_KEY,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: question },
                { inline_data: { mime_type: 'audio/mpeg', data: audio } },
              ],
            },
          ],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      },
    );
    if (r.ok) {
      const j = await r.json();
      try {
        return JSON.parse(
          j.candidates[0].content.parts.map((p) => p.text).join(''),
        );
      } catch {
        return { heard: '(unreadable reply)', match: null, problems: '' };
      }
    }
    if (r.status !== 429 && r.status < 500)
      return { heard: `(Gemini HTTP ${r.status})`, match: null, problems: '' };
    await new Promise((done) => setTimeout(done, 5000 * (tries + 1)));
  }
  return { heard: '(Gemini unavailable)', match: null, problems: '' };
}

const jobs = [];
for (const sound of sounds) {
  const dir = `${root}/candidates/${sound.id}`;
  const files = (await readdir(dir).catch(() => []))
    .filter((f) => /^v\d+\.mp3$/.test(f))
    .sort();
  for (const f of files)
    jobs.push({ sound, src: `${dir}/${f}`, variant: f.slice(0, -4) });
}

const previous = new Map();
try {
  for (const r of JSON.parse(
    await readFile(`${root}/review/review.json`, 'utf8'),
  ))
    if (r.notes) previous.set(`${r.id}-${r.variant}`, r.notes);
} catch {
  /* first run */
}
const results = [];
const queue = [...jobs];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let job; (job = queue.shift());) {
      const { sound, src, variant } = job;
      const out = `${root}/review/${sound.id}-${variant}.mp3`;
      const m = await measure(src);
      const cut = await prepare(src, out, m, sound);
      const earlier = fresh ? null : previous.get(`${sound.id}-${variant}`);
      const notes = earlier ?? (useAi ? await ask(out, sound.prompt) : null);
      const warnings = [];
      if (m.peak >= -0.1) warnings.push('peaked at 0 dB (limited)');
      if (m.lead > 0.05)
        warnings.push(`${m.lead.toFixed(2)}s silence at start (trimmed)`);
      if (cut.length < 0.12) warnings.push('very short after trimming');
      results.push({
        id: sound.id,
        variant,
        prompt: sound.prompt,
        ...m,
        ...cut,
        notes,
        warnings,
        picked: usedVersions.has(`${sound.id}/${variant}`),
      });
      console.log(
        `${sound.id} ${variant}: ${cut.length.toFixed(2)}s${notes ? `, match ${notes.match}` : ''}`,
      );
    }
  }),
);
results.sort((a, b) =>
  a.id === b.id
    ? a.variant.localeCompare(b.variant)
    : sounds.findIndex((s) => s.id === a.id) -
      sounds.findIndex((s) => s.id === b.id),
);
await writeFile(`${root}/review/review.json`, JSON.stringify(results, null, 2));

const esc = (s) =>
  String(s ?? '').replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const groups = sounds
  .map((s) => ({
    sound: s,
    items: results.filter((r) => r.id === s.id),
    done: results.some((r) => r.id === s.id && r.picked),
  }))
  .filter((g) => g.items.length)
  .sort((a, b) => Number(a.done) - Number(b.done));
/** Picked versions by sound, for the page to start from. */
const kept = {};
for (const r of results) if (r.picked) (kept[r.id] ??= []).push(r.variant);
const page = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sound picks</title>
<style>
:root{color-scheme:dark;--bg:#16110c;--card:#221a12;--line:#4a3a28;--text:#f3e6cc;--muted:#b7a588;--gold:#e2c25a}
body{margin:0;padding:16px;background:var(--bg);color:var(--text);font:14px/1.45 system-ui,sans-serif}
h1{font:400 26px Georgia,serif;margin:0 0 4px}p.lead{color:var(--muted);margin:0 0 16px;max-width:70ch}
section{border:1px solid var(--line);background:var(--card);padding:12px 14px;margin:0 0 12px;border-radius:6px}
h2{font:400 19px Georgia,serif;margin:0}.prompt{color:var(--muted);margin:2px 0 10px}
.row{display:grid;grid-template-columns:auto 1fr auto;gap:4px 12px;align-items:center;padding:8px 0;border-top:1px solid #3a2d1f}
button{font:inherit;color:var(--text);background:#3a2c1c;border:1px solid var(--line);border-radius:4px;padding:6px 12px;cursor:pointer}
button.play{min-width:84px}button.pick[aria-pressed=true]{background:var(--gold);color:#21190e;border-color:var(--gold)}
.notes{color:var(--muted)}.notes b{color:var(--text);font-weight:600}.warn{color:#f1a493}
.kept{color:#a6e3ad;font:600 12px system-ui}.new{color:var(--gold);font:600 12px system-ui}
.bar{position:sticky;top:0;background:var(--bg);padding:8px 0 12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;z-index:1}
#picks{color:var(--muted)}
</style>
<h1>Sound picks</h1>
<p class="lead">Listening copies: silence trimmed and loudness matched, so they compare fairly. Gemini's notes are a hint and can be wrong. Kept sounds are already picked. Pick one or more versions of each new sound, then copy your picks into the chat. Space or Enter replays the focused version.</p>
<div class="bar"><button id="copy">Copy picks</button><span id="picks"></span></div>
${groups
  .map(
    (g) =>
      `<section data-id="${g.sound.id}"><h2>${g.sound.id} ${g.done ? '<small class="kept">kept</small>' : '<small class="new">to pick</small>'}</h2><div class="prompt">${esc(g.sound.prompt)}</div>${g.items
        .map(
          (r) =>
            `<div class="row"><button class="play" data-src="${r.id}-${r.variant}.mp3">▶ ${r.variant}</button><div class="notes">${r.length.toFixed(2)} s${r.notes ? ` · <b>match ${r.notes.match ?? '?'}/5</b> · ${esc(r.notes.heard)}${r.notes.problems && !/^none/i.test(r.notes.problems) ? ` · <span class="warn">${esc(r.notes.problems)}</span>` : ''}` : ''}${r.warnings.length ? ` · <span class="warn">${esc(r.warnings.join('; '))}</span>` : ''}</div><button class="pick" data-id="${r.id}" data-variant="${r.variant}" aria-pressed="false">Pick</button></div>`,
        )
        .join('')}</section>`,
  )
  .join('')}
<script>
const KEY='sound-picks-3';const KEPT=${JSON.stringify(kept)};let picks={};try{picks=JSON.parse(localStorage.getItem(KEY)||'null')??{}}catch{}
for(const [k,v] of Object.entries(KEPT))picks[k]??=v.slice();
function has(id,v){return (picks[id]||[]).includes(v)}
const audio=new Audio();
function show(){document.querySelectorAll('.pick').forEach(b=>b.setAttribute('aria-pressed',String(has(b.dataset.id,b.dataset.variant))));const list=Object.entries(picks).filter(([,v])=>v.length).map(([k,v])=>k+' '+v.join('+'));document.getElementById('picks').textContent=list.length?list.join(', '):'No picks yet';}
document.addEventListener('click',e=>{const p=e.target.closest('.play');if(p){audio.src=p.dataset.src;audio.currentTime=0;audio.play();return}
const k=e.target.closest('.pick');if(k){const a=picks[k.dataset.id]??=[];const i=a.indexOf(k.dataset.variant);if(i>=0)a.splice(i,1);else a.push(k.dataset.variant);try{localStorage.setItem(KEY,JSON.stringify(picks))}catch{}show()}});
document.getElementById('copy').onclick=async()=>{const text='Sound picks: '+Object.entries(picks).filter(([,v])=>v.length).map(([k,v])=>k+' '+v.join('+')).join(', ');try{await navigator.clipboard.writeText(text);document.getElementById('copy').textContent='Copied'}catch{prompt('Copy this:',text)}setTimeout(()=>document.getElementById('copy').textContent='Copy picks',1500)};
show();
</script>`;
await writeFile(`${root}/review/index.html`, page);
console.log(
  `${results.length} sounds reviewed. Open ${root}/review/index.html on the dev server.`,
);
