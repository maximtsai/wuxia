/**
 * Every item's stats as tables, straight from `src/content/data/items.js`.
 *
 *   npm run items                     one table per section, in the terminal
 *   npm run items -- weapons shields  only those sections
 *   npm run items -- --csv items.csv  one spreadsheet: a row per item, a
 *                                     `section` and `seller` column, blank
 *                                     cells where a column does not apply
 */
import { writeFileSync } from 'node:fs';
import * as items from '../src/content/data/items.js';

const sections = [
  'weapons',
  'shields',
  'armour',
  'headGear',
  'draughts',
  'food',
];
const args = process.argv.slice(2);
const csvAt = args.indexOf('--csv');
const csvPath = csvAt >= 0 ? args[csvAt + 1] : null;
if (csvAt >= 0 && !csvPath) {
  console.error('Usage: npm run items -- --csv <file>');
  process.exit(1);
}
const wanted = args.filter((a, i) => sections.includes(a) && i !== csvAt + 1);
const shown = wanted.length ? wanted : sections;

/** Who sells each item: gear by its shop's seller id, the rest by stall. */
const sellers = {};
for (const [seller, stock] of Object.entries(items.shops))
  for (const id of stock) sellers[id] = seller;
const sellerOf = (section, id) =>
  sellers[id] ??
  (section === 'draughts'
    ? 'potion-seller'
    : section === 'food'
      ? 'food-seller'
      : '');

const rows = (section) =>
  Object.entries(items[section]).map(([id, row]) => ({
    id,
    seller: sellerOf(section, id),
    ...row,
  }));

if (csvPath) {
  const all = shown.flatMap((section) =>
    rows(section).map((row) => ({ section, ...row })),
  );
  const columns = [...new Set(all.flatMap((row) => Object.keys(row)))];
  const cell = (v) =>
    v === undefined || v === null
      ? ''
      : /[",\n]/.test(String(v))
        ? `"${String(v).replace(/"/g, '""')}"`
        : String(v);
  const csv = [
    columns.join(','),
    ...all.map((row) => columns.map((c) => cell(row[c])).join(',')),
  ].join('\n');
  writeFileSync(csvPath, csv + '\n');
  console.log(`Wrote ${all.length} items to ${csvPath}`);
} else
  for (const section of shown) {
    console.log(`\n${section}`);
    console.table(
      Object.fromEntries(rows(section).map(({ id, ...row }) => [id, row])),
    );
  }
