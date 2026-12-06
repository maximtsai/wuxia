import { readFile, writeFile } from 'node:fs/promises';
import type { IncomingMessage } from 'node:http';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { format, resolveConfig } from 'prettier';
import { defineConfig, type Plugin } from 'vite';
import {
  itemColumns,
  validateItemData,
  validateSkillData,
  validateTreeData,
} from './src/content/schema.ts';

const dataFile = (name: 'skills' | 'tree') =>
  fileURLToPath(new URL(`./src/content/data/${name}.json`, import.meta.url));

function readBody(req: IncomingMessage) {
  return new Promise<string>((resolve, reject) => {
    let body = '';
    req.setEncoding('utf8');
    req.on('data', (chunk: string) => {
      body += chunk;
      if (body.length > 5_000_000) reject(new Error('Request too large'));
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

/** Writes Prettier-formatted JSON, skipping unchanged files so HMR only fires for real edits. */
async function writeJson(name: 'skills' | 'tree', data: unknown) {
  const file = dataFile(name);
  const text = await format(JSON.stringify(data), {
    ...(await resolveConfig(file)),
    parser: 'json',
  });
  if ((await readFile(file, 'utf8')) !== text) await writeFile(file, text);
}

/** Dev-server-only endpoint that lets editor.html save validated content to src/content/data. */
function contentEditor(): Plugin {
  return {
    name: 'content-editor',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__editor/save', (req, res) => {
        const reply = (status: number, body: object) => {
          res.statusCode = status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(body));
        };
        // Requiring a JSON content type forces a CORS preflight for cross-site requests.
        if (
          req.method !== 'POST' ||
          !req.headers['content-type']?.startsWith('application/json')
        )
          return reply(405, { issues: ['POST JSON only'] });
        void (async () => {
          try {
            const { skills, tree } = JSON.parse(await readBody(req)) as {
              skills: unknown;
              tree: unknown;
            };
            const current = JSON.parse(
              await readFile(dataFile('skills'), 'utf8'),
            ) as object;
            const skillIssues = validateSkillData(skills, {
              expectedIds: Object.keys(current),
            });
            const issues = [
              ...skillIssues,
              ...(skillIssues.length
                ? []
                : validateTreeData(tree, {
                    skillIds: Object.keys(skills as object),
                  })),
            ];
            if (issues.length)
              return reply(422, { issues: issues.map((i) => i.message) });
            await writeJson('skills', skills);
            await writeJson('tree', tree);
            reply(200, { ok: true });
          } catch (error) {
            reply(400, {
              issues: [error instanceof Error ? error.message : String(error)],
            });
          }
        })();
      });
    },
  };
}

const itemsFile = fileURLToPath(
  new URL('./src/content/data/items.js', import.meta.url),
);
/** Gear sections items.html edits, and their number columns. */
const editableSections = ['weapons', 'shields', 'armour', 'headGear'] as const;
type ItemChange = {
  section: (typeof editableSections)[number];
  id: string;
  field: string;
  value: number;
};

/**
 * Puts one number into items.js in place: the `field` line inside the `id`
 * entry inside `export const section`. Comments and layout are untouched.
 */
function setItemNumber(text: string, c: ItemChange) {
  const start = text.indexOf(`export const ${c.section} =`);
  if (start < 0) throw new Error(`No section ${c.section}`);
  const next = text.indexOf('export const ', start + 1),
    end = next < 0 ? text.length : next;
  const entry = text.indexOf(`\n  ${c.id}: {`, start);
  if (entry < 0 || entry > end) throw new Error(`No ${c.section}.${c.id}`);
  const close = text.indexOf('\n  },', entry);
  const block = text.slice(entry, close);
  const line = new RegExp(`(\\n    ${c.field}: )\\d+(,)`);
  if (!line.test(block)) throw new Error(`No ${c.section}.${c.id}.${c.field}`);
  return (
    text.slice(0, entry) +
    block.replace(line, `$1${c.value}$2`) +
    text.slice(close)
  );
}

/** Dev-server-only endpoint that lets items.html save item numbers to items.js. */
function itemEditor(): Plugin {
  return {
    name: 'item-editor',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__items/save', (req, res) => {
        const reply = (status: number, body: object) => {
          res.statusCode = status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(body));
        };
        // Requiring a JSON content type forces a CORS preflight for cross-site requests.
        if (
          req.method !== 'POST' ||
          !req.headers['content-type']?.startsWith('application/json')
        )
          return reply(405, { issues: ['POST JSON only'] });
        void (async () => {
          try {
            const { changes } = JSON.parse(await readBody(req)) as {
              changes: ItemChange[];
            };
            if (!Array.isArray(changes) || !changes.length)
              return reply(400, { issues: ['No changes'] });
            // The file as it is now (a fresh import, past the module cache).
            const current = (await import(
              `${pathToFileURL(itemsFile).href}?t=${Date.now()}`
            )) as Record<string, Record<string, Record<string, unknown>>>;
            const next = structuredClone({ ...current });
            for (const c of changes) {
              const columns = itemColumns[c.section] as readonly string[];
              if (
                !editableSections.includes(c.section) ||
                !Object.hasOwn(next[c.section], c.id) ||
                !columns.includes(c.field) ||
                c.field === 'name' ||
                typeof c.value !== 'number'
              )
                return reply(400, {
                  issues: [`Cannot edit ${c.section}.${c.id}.${c.field}`],
                });
              next[c.section][c.id][c.field] = c.value;
            }
            const issues = validateItemData(next);
            if (issues.length)
              return reply(422, { issues: issues.map((i) => i.message) });
            let text = await readFile(itemsFile, 'utf8');
            for (const c of changes) text = setItemNumber(text, c);
            await writeFile(itemsFile, text);
            reply(200, { ok: true, saved: changes.length });
          } catch (error) {
            reply(400, {
              issues: [error instanceof Error ? error.message : String(error)],
            });
          }
        })();
      });
    },
  };
}

const motionsFile = fileURLToPath(
  new URL('./src/content/data/motions.json', import.meta.url),
);
/** One edited value from the motion editor; no `value` removes it. */
type MotionPatch = { path: (string | number)[]; value?: unknown };
/** Names the motion editor may write, besides list indexes. */
const motionFields = new Set([
  ...['x', 'y', 'lean', 'spine', 'head', 'twist', 'wrist', 'squash'],
  ...['aNU', 'aNL', 'aFU', 'aFL', 'stretch', 'near', 'far'],
  ...['fNX', 'fNY', 'fFX', 'fFY', 'toeN', 'toeF'],
  ...['slash', 'glow', 'cloth', 'charge', 'glint', 'at', 'ease'],
  ...['wind', 'snap', 'stop', 'follow', 'interval', 'recover'],
  ...['projectileSpeed', 'duration', 'start', 'end', 'arc', 'steps'],
]);
/** Values that must stay, though they may change. */
const requiredMotionFields = new Set([
  ...['near', 'at', 'duration', 'steps', 'projectileSpeed'],
  ...['wind', 'snap', 'stop', 'follow', 'interval', 'recover'],
  ...['start', 'end', 'arc'],
]);
const finite = (v: unknown) => typeof v === 'number' && Number.isFinite(v);

/** Applies one patch to the parsed file, or says why it cannot. */
function patchMotion(data: unknown, { path, value }: MotionPatch) {
  const where = path.join('.');
  if (
    !Array.isArray(path) ||
    path.length < 3 ||
    !['strikes', 'travel', 'gestures'].includes(String(path[0]))
  )
    return `Cannot edit ${where}`;
  let parent = data as Record<string | number, unknown>;
  for (const part of path.slice(0, -1)) {
    const next = parent[part];
    if (typeof next !== 'object' || next === null) return `No ${where}`;
    parent = next as Record<string | number, unknown>;
  }
  const last = path[path.length - 1];
  if (typeof last !== 'string' || !motionFields.has(last))
    return `Cannot edit ${where}`;
  // Whole poses and keys are never replaced or removed, only their numbers.
  const was = parent[last];
  if (typeof was === 'object' && was !== null && !Array.isArray(was))
    return `Cannot replace ${where}`;
  if (value === undefined) {
    if (requiredMotionFields.has(last)) return `${where} is needed`;
    delete parent[last];
    return null;
  }
  const ok =
    last === 'ease'
      ? ['in', 'out', 'inout'].includes(value as string)
      : last === 'near' || last === 'far'
        ? Array.isArray(value) &&
          value.length >= 2 &&
          value.length <= (last === 'near' ? 3 : 2) &&
          value.every(finite)
        : finite(value);
  if (!ok) return `Bad value for ${where}`;
  parent[last] = value;
  return null;
}

/**
 * Dev-server-only endpoint for the motion editor (`/?motionEditor=1`): applies
 * the edited values to motions.json and writes it as Prettier would.
 */
function motionEditor(): Plugin {
  return {
    name: 'motion-editor',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__motions/save', (req, res) => {
        const reply = (status: number, body: object) => {
          res.statusCode = status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(body));
        };
        // Requiring a JSON content type forces a CORS preflight for cross-site requests.
        if (
          req.method !== 'POST' ||
          !req.headers['content-type']?.startsWith('application/json')
        )
          return reply(405, { issues: ['POST JSON only'] });
        void (async () => {
          try {
            const { patches } = JSON.parse(await readBody(req)) as {
              patches: MotionPatch[];
            };
            if (!Array.isArray(patches) || !patches.length)
              return reply(400, { issues: ['No changes'] });
            const data = JSON.parse(await readFile(motionsFile, 'utf8'));
            const issues = patches
              .map((p) => patchMotion(data, p))
              .filter((issue) => issue !== null);
            if (issues.length) return reply(422, { issues });
            // Indented first, so Prettier keeps every object open as the file has it.
            const text = await format(JSON.stringify(data, null, 2), {
              ...(await resolveConfig(motionsFile)),
              parser: 'json',
            });
            await writeFile(motionsFile, text);
            reply(200, { ok: true, saved: patches.length });
          } catch (error) {
            reply(400, {
              issues: [error instanceof Error ? error.message : String(error)],
            });
          }
        })();
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [contentEditor(), itemEditor(), motionEditor()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    // Phaser changes far less often than the game, so it gets its own file and
    // stays cached between releases. It is one prebuilt module of about
    // 1.3 MB that cannot be split further, so the warning limit sits above it.
    chunkSizeWarningLimit: 1400,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: 'phaser', test: /node_modules[\\/]phaser[\\/]/ }],
        },
      },
    },
  },
});
