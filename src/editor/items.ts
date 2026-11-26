/**
 * The item editor (items.html, `npm run items:edit`): the item value tables
 * with every price and stat as a number box. Estimated values and the price ÷
 * value flags update as you type; Save sends the changed numbers to the dev
 * server (`/__items/save` in vite.config.ts), which checks the whole item
 * data and writes just those numbers into src/content/data/items.js.
 * Names, new items and shop stock are still edited in that file.
 */
import * as itemData from '../content/data/items.js';
import { bands, kinds, valueItems, verdict } from '../content/itemValues.js';
import './items.css';

type Section = 'weapons' | 'shields' | 'armour' | 'headGear';
type Rows = Record<string, Record<string, number | string>>;
interface Change {
  section: Section;
  id: string;
  field: string;
  value: number;
}

const sections: Section[] = ['weapons', 'shields', 'armour', 'headGear'];
/** What is saved now, and what is being edited. */
const saved = snapshot();
const working = snapshot();

function snapshot() {
  return {
    ...(Object.fromEntries(
      sections.map((s) => [s, structuredClone(itemData[s]) as Rows]),
    ) as Record<Section, Rows>),
    shops: itemData.shops,
  };
}

const root = document.getElementById('items')!;
const esc = (s: unknown) =>
  String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const isScaling = (field: string) => /Scaling$/.test(field);

/** Edits that differ from what is saved. */
function changes(): Change[] {
  const list: Change[] = [];
  for (const section of sections)
    for (const [id, row] of Object.entries(working[section]))
      for (const [field, value] of Object.entries(row))
        if (typeof value === 'number' && value !== saved[section][id][field])
          list.push({ section, id, field, value });
  return list;
}

function render() {
  const { rows, fits } = valueItems(working);
  const legend = bands
    .map(
      (b, i) =>
        `<span class="tag ${b.cls}">${i === 0 ? `under ${b.below}` : b.below === Infinity ? `${bands[i - 1].below} and over` : `${bands[i - 1].below}–${b.below}`} · ${b.label.toLowerCase()}</span>`,
    )
    .join('');
  root.innerHTML = `<h1>Item editor</h1><p>Every price and stat is editable. Estimated values and flags update as you type (higher tier items are meant to be less cost efficient, so each kind's price curve is fitted to its shop items). Save writes the changed numbers into <code>src/content/data/items.js</code>, after the same checks the game runs; the game reloads with them. Names, new items and shop stock are edited in that file.</p><div class="legend">${legend}</div><div class="savebar"><button type="button" data-save disabled>Save</button><button type="button" class="secondary" data-revert disabled>Undo all edits</button><span class="status" role="status"></span></div>${kinds
    .map((k) => {
      const head: [string, string][] = [
        ['name', 'Item'],
        ['seller', 'Seller'],
        ['price', 'Price'],
        ['strength', 'Str'],
        ...k.columns,
        ['points', 'Stat points'],
        ['value', 'Est. value'],
        ['ratio', 'Price ÷ value'],
      ];
      const editable = new Set([
        'price',
        'strength',
        ...k.columns.map((c) => c[0]),
      ]);
      return `<section><h2>${k.title}</h2><p class="formula" data-fit="${k.group}">${k.formula}</p><div class="scroll"><table><thead><tr>${head
        .map(
          ([key, label]) =>
            `<th data-key="${key}" class="${key === 'name' || key === 'seller' ? '' : 'num'}">${label}</th>`,
        )
        .join('')}</tr></thead><tbody>${rows
        .filter((r) => r.kind === k)
        .map(
          (r) =>
            `<tr data-id="${r.id}">${head
              .map(([key]) =>
                key === 'name'
                  ? `<td class="name">${esc(r.d.name)}</td>`
                  : key === 'seller'
                    ? `<td>${esc(r.seller || '—')}</td>`
                    : editable.has(key)
                      ? `<td class="num"><input type="number" min="0" step="${isScaling(key) ? 10 : 1}" value="${r.d[key]}" data-section="${k.key}" data-id="${r.id}" data-field="${key}" aria-label="${esc(r.d.name)} ${esc(key)}"></td>`
                      : `<td class="num" data-derived="${key}"></td>`,
              )
              .join('')}</tr>`,
        )
        .join('')}</tbody></table></div></section>`;
    })
    .join('')}`;
  update({ rows, fits });
}

/** Refreshes the computed cells, the fit lines and the save bar. */
function update({ rows, fits } = valueItems(working)) {
  for (const r of rows) {
    const tr = root.querySelector(`tr[data-id="${r.id}"]`);
    if (!tr) continue;
    const set = (key: string, html: string, sort: number | string) => {
      const td = tr.querySelector<HTMLElement>(`[data-derived="${key}"]`)!;
      td.innerHTML = html;
      td.dataset.sort = String(sort);
    };
    const v = verdict(r.ratio);
    set('points', r.points.toFixed(1), r.points);
    set('value', String(r.value), r.value);
    set(
      'ratio',
      r.ratio === null
        ? `<span class="muted">${v.label}</span>`
        : `<span class="tag ${v.cls}">${r.ratio.toFixed(2)} · ${v.label}</span>`,
      r.ratio ?? -1,
    );
  }
  for (const p of root.querySelectorAll<HTMLElement>('[data-fit]')) {
    const k = kinds.find((k) => k.group === p.dataset.fit)!,
      fit = fits[k.group];
    p.innerHTML = `${k.formula} Value = ${fit.rate.toFixed(2)} × points<sup>${fit.curve.toFixed(2)}</sup>, fitted to the shop prices.`;
  }
  for (const input of root.querySelectorAll<HTMLInputElement>('input')) {
    const { section, id, field } = input.dataset as Record<string, string>;
    input.classList.toggle(
      'edited',
      working[section as Section][id][field] !==
        saved[section as Section][id][field],
    );
  }
  const n = changes().length,
    invalid = root.querySelectorAll('input:invalid').length;
  root.querySelector<HTMLButtonElement>('[data-save]')!.disabled =
    !n || invalid > 0;
  root.querySelector<HTMLButtonElement>('[data-revert]')!.disabled = !n;
  status(
    invalid
      ? `${invalid} number${invalid === 1 ? ' is' : 's are'} not valid (whole numbers, 0 or more; scaling in steps of 10).`
      : n
        ? `${n} unsaved change${n === 1 ? '' : 's'}.`
        : 'No unsaved changes.',
    invalid > 0,
  );
}

function status(text: string, error = false) {
  const el = root.querySelector<HTMLElement>('.status')!;
  el.textContent = text;
  el.classList.toggle('error', error);
}

root.addEventListener('input', (e) => {
  const input = e.target as HTMLInputElement;
  if (!input.matches('input[data-field]')) return;
  const { section, id, field } = input.dataset as Record<string, string>;
  const value = Number(input.value);
  const ok =
    input.value !== '' &&
    Number.isInteger(value) &&
    value >= 0 &&
    (!isScaling(field) || value % 10 === 0);
  input.setCustomValidity(ok ? '' : 'Whole number, 0 or more');
  if (ok) working[section as Section][id][field] = value;
  update();
});

root.addEventListener('click', async (e) => {
  const target = e.target as HTMLElement;
  if (target.matches('[data-revert]')) {
    for (const section of sections)
      working[section] = structuredClone(saved[section]);
    render();
    return;
  }
  if (target.matches('th[data-key]')) {
    sortBy(target);
    return;
  }
  if (!target.matches('[data-save]')) return;
  const list = changes();
  (target as HTMLButtonElement).disabled = true;
  status('Saving…');
  try {
    const res = await fetch('/__items/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ changes: list }),
    });
    const body = (await res.json()) as { ok?: boolean; issues?: string[] };
    if (!res.ok) throw new Error((body.issues ?? ['Save failed']).join('; '));
    for (const section of sections)
      saved[section] = structuredClone(working[section]);
    update();
    status(
      `Saved ${list.length} change${list.length === 1 ? '' : 's'} to items.js.`,
    );
  } catch (error) {
    update();
    status(error instanceof Error ? error.message : String(error), true);
  }
});

/** Sorts a table by a column; again reverses it. */
function sortBy(th: HTMLElement) {
  const table = th.closest('table')!,
    heads = [...table.querySelectorAll('th')],
    col = heads.indexOf(th as HTMLTableCellElement),
    desc = th.classList.contains('sorted') && !th.classList.contains('desc');
  heads.forEach((h) => h.classList.remove('sorted', 'desc'));
  th.classList.add('sorted');
  if (desc) th.classList.add('desc');
  const key = (tr: HTMLTableRowElement) => {
    const td = tr.cells[col] as HTMLElement;
    const input = td.querySelector('input');
    return input ? input.value : (td.dataset.sort ?? td.textContent ?? '');
  };
  const body = table.tBodies[0],
    rows = [...body.rows],
    numeric = rows.every((r) => key(r) !== '' && !isNaN(Number(key(r))));
  rows.sort((a, b) => {
    const c = numeric
      ? Number(key(a)) - Number(key(b))
      : key(a).localeCompare(key(b));
    return desc ? -c : c;
  });
  rows.forEach((r) => body.append(r));
}

window.addEventListener('beforeunload', (e) => {
  if (changes().length) e.preventDefault();
});

render();
