// @ts-check
/**
 * A rough gold value for every weapon, shield, armour and head gear from its
 * stats alone, to catch pricing outliers. Shared by `npm run items:report`
 * (scripts/item-report.mjs) and the item editor (items.html). Special effects
 * (shield break) are ignored.
 *
 * Each kind turns its stats into points, and value = rate × points^curve.
 * Higher tier items are meant to be less cost efficient, so the curve is
 * fitted to that kind's shop prices (at least 1: a stronger item costs more
 * per point), and the rate so the middle shop item scores exactly its price
 * (price ÷ value = 1.0). An outlier is an item off that trend, not merely an
 * expensive one.
 */

/** A typical attack's power before the weapon, for valuing flat damage against scaling. */
export const BASE_ATTACK = 20;
/** Bounds on a fitted price curve: never cheaper per point as items get stronger. */
const CURVE_RANGE = [1, 2.5];
/** Points per stat for worn items. */
const WORN = { defense: 8, maxLife: 1, maxMana: 0.6, speed: 6 };
/** A shield's own defense point is worth this many shield points. */
const SHIELD_DEFENSE = 4;

/** @param {number} flat @param {number} scaling */
const gain = (flat, scaling) =>
  (BASE_ATTACK + flat) * (1 + scaling / 100) - BASE_ATTACK;

/** @typedef {Record<string, number | string>} Row */
/**
 * @typedef {object} Kind
 * @property {'weapons' | 'shields' | 'armour' | 'headGear'} key
 * @property {string} title
 * @property {string} group Kinds in one group share a curve and rate.
 * @property {[string, string][]} columns Stat fields and their headings.
 * @property {string} formula How points are counted.
 * @property {(d: any) => number} points
 */
const wornColumns = /** @type {[string, string][]} */ ([
  ['physicalDefense', 'Phys def'],
  ['qiResistance', 'Qi res'],
  ['maxLife', '+Life'],
  ['maxMana', '+Qi'],
  ['speed', '+Speed'],
]);
/** @param {any} d */
const wornPoints = (d) =>
  WORN.defense * (d.physicalDefense + d.qiResistance) +
  WORN.maxLife * d.maxLife +
  WORN.maxMana * d.maxMana +
  WORN.speed * d.speed;
const wornFormula = `${WORN.defense} × (Phys def + Qi res) (taken off every hit you receive) + ${WORN.maxLife} × Life + ${WORN.maxMana} × Qi + ${WORN.speed} × Speed. Armour and head gear share one curve and rate.`;

/** @type {Kind[]} */
export const kinds = [
  {
    key: 'weapons',
    title: 'Weapons',
    group: 'weapons',
    columns: [
      ['physical', 'Phys dmg'],
      ['qi', 'Qi dmg'],
      ['physicalScaling', 'Phys scaling %'],
      ['qiScaling', 'Qi scaling %'],
      ['shieldBreak', 'Shield break %'],
    ],
    formula: `Damage added to a ${BASE_ATTACK}-power attack: (${BASE_ATTACK} + flat) × (1 + scaling) − ${BASE_ATTACK}, for physical and for Qi. The better one counts in full, the other at half. Shield break is ignored.`,
    points: (d) => {
      const p = gain(d.physical, d.physicalScaling),
        q = gain(d.qi, d.qiScaling);
      return Math.max(p, q) + Math.min(p, q) / 2;
    },
  },
  {
    key: 'shields',
    title: 'Shields',
    group: 'shields',
    columns: [['shield', 'Shield'], ...wornColumns],
    formula: `Shield + ${SHIELD_DEFENSE} × (Phys def + Qi res) (each point of its own defense stretches the shield over several hits) + ${WORN.maxLife} × Life + ${WORN.maxMana} × Qi + ${WORN.speed} × Speed.`,
    points: (d) =>
      d.shield +
      SHIELD_DEFENSE * (d.physicalDefense + d.qiResistance) +
      wornPoints({ ...d, physicalDefense: 0, qiResistance: 0 }),
  },
  {
    key: 'armour',
    title: 'Armour',
    group: 'worn',
    columns: wornColumns,
    formula: wornFormula,
    points: wornPoints,
  },
  {
    key: 'headGear',
    title: 'Head gear',
    group: 'worn',
    columns: wornColumns,
    formula: wornFormula,
    points: wornPoints,
  },
];

/** @param {number[]} xs */
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2
    ? s[(s.length - 1) / 2]
    : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

/**
 * @typedef {object} Valued
 * @property {Kind} kind
 * @property {string} id
 * @property {any} d The item's data row.
 * @property {string} seller Who stocks it ('' for rewards and gifts).
 * @property {boolean} sold
 * @property {number} points
 * @property {number} value Estimated gold.
 * @property {number | null} ratio Price ÷ value, for shop items.
 */
/**
 * Values every gear item in `items` (the shape of `data/items.js`).
 * @param {any} items
 * @returns {{ rows: Valued[], fits: Record<string, { curve: number, rate: number }> }}
 */
export function valueItems(items) {
  /** @type {Record<string, string>} */
  const sellers = {};
  for (const [seller, stock] of Object.entries(items.shops))
    for (const id of /** @type {string[]} */ (stock)) sellers[id] = seller;
  /** @type {Valued[]} */
  const rows = kinds.flatMap((kind) =>
    Object.entries(items[kind.key]).map(([id, d]) => ({
      kind,
      id,
      d,
      seller: sellers[id] ?? '',
      sold: !!sellers[id],
      points: kind.points(d),
      value: 0,
      ratio: null,
    })),
  );
  /** @type {Record<string, { curve: number, rate: number }>} */
  const fits = {};
  for (const { group } of kinds) {
    if (fits[group]) continue;
    const sold = rows.filter(
      (r) => r.kind.group === group && r.sold && r.points > 0 && r.d.price > 0,
    );
    // The curve: slope of log(price) against log(points), kept in range.
    const xs = sold.map((r) => Math.log(r.points)),
      ys = sold.map((r) => Math.log(r.d.price)),
      mx = xs.reduce((a, b) => a + b, 0) / xs.length,
      my = ys.reduce((a, b) => a + b, 0) / ys.length,
      spread = xs.reduce((a, x) => a + (x - mx) ** 2, 0),
      slope = spread
        ? xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / spread
        : 1;
    const curve = Math.min(CURVE_RANGE[1], Math.max(CURVE_RANGE[0], slope));
    fits[group] = {
      curve,
      rate: sold.length
        ? median(sold.map((r) => r.d.price / r.points ** curve))
        : 1,
    };
  }
  for (const r of rows) {
    const { curve, rate } = fits[r.kind.group];
    r.value = Math.round(rate * Math.max(0, r.points) ** curve);
    r.ratio = r.sold && r.value > 0 ? r.d.price / r.value : null;
  }
  return { rows, fits };
}

/** Price ÷ value bands: a CSS class and a label. */
export const bands = [
  { below: 0.5, cls: 'far-cheap', label: 'Far too cheap' },
  { below: 0.75, cls: 'cheap', label: 'Cheap' },
  { below: 1.33, cls: 'ok', label: 'In line' },
  { below: 2, cls: 'pricey', label: 'Pricey' },
  { below: Infinity, cls: 'far-pricey', label: 'Far too pricey' },
];
/** @param {number | null} ratio */
export const verdict = (ratio) =>
  ratio === null
    ? { cls: '', label: 'Not sold' }
    : /** @type {{ cls: string, label: string }} */ (
        bands.find((b) => ratio < b.below)
      );
