/**
 * A read-only HTML page of every weapon, shield, armour and head gear with its
 * stats, an estimated gold value and how its price compares, to share or keep.
 * The formulas are in src/content/itemValues.js; `npm run items:edit` opens the
 * same tables as an editor that saves to the data file.
 *
 *   npm run items:report                  writes item-report.html
 *   npm run items:report -- other.html    writes there instead
 */
import { readFileSync, writeFileSync } from 'node:fs';
import * as items from '../src/content/data/items.js';
import {
  bands,
  kinds,
  valueItems,
  verdict,
} from '../src/content/itemValues.js';

const out = process.argv[2] ?? 'item-report.html';
const css = readFileSync(
  new URL('../src/editor/items.css', import.meta.url),
  'utf8',
);
const { rows, fits } = valueItems(items);

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const text = new Set(['name', 'seller']);

const table = (k) => {
  const list = rows.filter((r) => r.kind === k);
  const fit = fits[k.group];
  const head = [
    ['name', 'Item'],
    ['seller', 'Seller'],
    ['price', 'Price'],
    ['strength', 'Str'],
    ...k.columns,
    ['points', 'Stat points'],
    ['value', 'Est. value'],
    ['ratio', 'Price ÷ value'],
  ];
  const cell = (r, key) => {
    if (key === 'name') return esc(r.d.name);
    if (key === 'seller') return esc(r.seller || '—');
    if (key === 'points') return r.points.toFixed(1);
    if (key === 'value') return r.value;
    if (key === 'ratio') {
      const v = verdict(r.ratio);
      return r.ratio === null
        ? `<span class="muted">${v.label}</span>`
        : `<span class="tag ${v.cls}">${r.ratio.toFixed(2)} · ${v.label}</span>`;
    }
    return r.d[key];
  };
  const sortValue = (r, key) =>
    text.has(key)
      ? cell(r, key)
      : key === 'ratio'
        ? (r.ratio ?? -1)
        : key === 'points'
          ? r.points
          : key === 'value'
            ? r.value
            : r.d[key];
  return `<section><h2>${k.title}</h2><p class="formula">${k.formula} Value = ${fit.rate.toFixed(2)} × points<sup>${fit.curve.toFixed(2)}</sup>, fitted to the shop prices: a curve above 1 means stronger items cost more per point.</p><div class="scroll"><table><thead><tr>${head
    .map(
      ([key, label]) =>
        `<th class="${text.has(key) ? '' : 'num'}">${label}</th>`,
    )
    .join('')}</tr></thead><tbody>${list
    .map(
      (r) =>
        `<tr>${head
          .map(
            ([key], i) =>
              `<td data-sort="${esc(sortValue(r, key))}" class="${text.has(key) ? '' : 'num'}${i === 0 ? ' name' : ''}">${cell(r, key)}</td>`,
          )
          .join('')}</tr>`,
    )
    .join('')}</tbody></table></div></section>`;
};

const legend = bands
  .map(
    (b, i) =>
      `<span class="tag ${b.cls}">${i === 0 ? `under ${b.below}` : b.below === Infinity ? `${bands[i - 1].below} and over` : `${bands[i - 1].below}–${b.below}`} · ${b.label.toLowerCase()}</span>`,
  )
  .join('');

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Item Values</title>
<style>
${css}
</style>
</head>
<body>
<main>
<h1>Item values</h1>
<p>Every weapon, shield, armour and head gear from <code>src/content/data/items.js</code>, with an estimated gold value from its stats alone. Special effects are ignored. Higher tier items are meant to be less cost efficient, so each kind's price curve is fitted to its shop items and its middle item scores 1.0. A flag means an item is off that trend, not just expensive. This only catches outliers; it is not a price list. Click a column to sort. Regenerate with <code>npm run items:report</code>; edit with <code>npm run items:edit</code>.</p>
<div class="legend">${legend}</div>
${kinds.map(table).join('\n')}
</main>
<script>
for (const table of document.querySelectorAll('table')) {
  const heads = [...table.querySelectorAll('th')];
  heads.forEach((th, col) => th.addEventListener('click', () => {
    const desc = th.classList.contains('sorted') && !th.classList.contains('desc');
    heads.forEach((h) => h.classList.remove('sorted', 'desc'));
    th.classList.add('sorted');
    if (desc) th.classList.add('desc');
    const body = table.tBodies[0];
    const rows = [...body.rows];
    const key = (r) => r.cells[col].dataset.sort;
    const numeric = rows.every((r) => key(r) === '' || !isNaN(Number(key(r))));
    rows.sort((a, b) => {
      const x = key(a), y = key(b);
      const c = numeric ? Number(x) - Number(y) : x.localeCompare(y);
      return desc ? -c : c;
    });
    rows.forEach((r) => body.append(r));
  }));
}
</script>
</body>
</html>
`;
writeFileSync(out, html);
console.log(`Wrote ${rows.length} items to ${out}`);
for (const r of rows.filter(
  (r) => r.ratio !== null && (r.ratio < 0.5 || r.ratio > 2),
))
  console.log(
    `  outlier: ${r.d.name} (${r.kind.title}) price ${r.d.price}, est. ${r.value}, ratio ${r.ratio.toFixed(2)}`,
  );
