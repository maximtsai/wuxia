/** Editable vector masters. No text is baked into the game artwork. */
const ink = '#101311',
  paper = '#ead7ad',
  red = '#bc4432';
const shapes = [];
const add = (name, w, h, svg, slice) => shapes.push({ name, w, h, svg, slice });

function plate(name, w, h, fill = '#1d1e1a', edge = paper, cut = 25) {
  const d = `M6 5 L${w / 2} 4 L${w - 6} 6 L${w - 5} ${h - cut} L${w - cut} ${h - 5} L5 ${h - 6} Z`;
  add(
    name,
    w,
    h,
    `<path d="${d}" fill="${fill}" stroke="${ink}" stroke-width="11" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${edge}" stroke-width="4.2" stroke-linejoin="round"/>`,
    28,
  );
}
plate('panel', 288, 208);
plate('hud', 384, 240);
plate('menu', 256, 384);
plate('button', 256, 72, '#272820', '#dac69c', 17);
plate('button-hover', 256, 72, '#3a392c', '#f6e5bd', 17);
plate('button-pressed', 256, 72, '#181d18', '#c4ac83', 17);
plate('button-disabled', 256, 72, '#21221e', '#776f5d', 17);
plate('primary', 256, 72, '#ac3c2c', '#edce9a', 17);
plate('primary-hover', 256, 72, '#c74c35', '#ffe4af', 17);
plate('primary-pressed', 256, 72, '#822b23', '#d6b98d', 17);
plate('paper', 288, 64, '#ead7ad', '#171b16', 19);
plate('slot', 176, 64, '#151915', '#cfbc94', 12);
add(
  'resource',
  256,
  40,
  `<rect x="4" y="4" width="248" height="32" rx="10" fill="#111611" stroke="${ink}" stroke-width="9"/><rect x="4" y="4" width="248" height="32" rx="10" fill="none" stroke="${paper}" stroke-width="4"/>`,
  12,
);
add(
  'brush',
  288,
  64,
  `<path d="M8 12 27 8 25 5 61 8 99 6 134 9 165 6 209 9 258 7 281 15 273 19 285 23 276 29 284 34 270 38 282 46 252 50 219 48 177 53 137 49 97 52 52 49 10 52 16 44 5 38 12 32 5 24 15 20Z" fill="${red}"/>`,
  26,
);
add(
  'divider',
  288,
  12,
  `<path d="M4 6 60 5 109 7 163 5 224 6 284 5" fill="none" stroke="${paper}" stroke-width="2.4" stroke-linecap="round"/>`,
  6,
);

const stroke = (body, color = paper) =>
  `<g fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
const glyphs = {
  life: `<path d="M12 21C8 18 2 14 2 8.5 2 3 8 2 12 7c4-5 10-4 10 1.5C22 14 16 18 12 21Z" fill="#cf5443" stroke="${ink}" stroke-width="1.2"/>`,
  qi: `<path d="M12 2a10 10 0 1 1-9.7 12.5C7 17 12 15 12 11c0-3-5-2-5-5 0-2 2-4 5-4Z" fill="#88c8dc"/><circle cx="15" cy="15" r="2" fill="${ink}"/>`,
  energy: `<path d="M14 1 3 14h8L9 23 22 9h-9Z" fill="#e7c367" stroke="${ink}" stroke-width=".6"/>`,
  gold: `<circle cx="12" cy="12" r="10" fill="#e7c367" stroke="${ink}" stroke-width="1.2"/><path d="M9 9h6v6H9Z" fill="${ink}"/>`,
  blade: `<path d="M18 2 22 2 21 6 11 16 8 13Z" fill="${paper}"/>${stroke('<path d="m6 12 7 7M9 16l-6 6"/>')}`,
  mend: `<path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7Z" fill="#9ec79e"/>`,
  ward: `${stroke('<path d="m12 2 9 4v6c0 5-5 9-9 11-4-2-9-6-9-11V6Z"/><path d="M12 5v14"/>', '#a9c79f')}`,
  map: stroke(
    '<path d="m2 5 6-3 8 3 6-3v17l-6 3-8-3-6 3Z"/><path d="M8 2v17M16 5v17"/>',
  ),
  journal: stroke(
    '<path d="M12 5C7 1 4 2 2 3v17c4-2 7-1 10 1 3-2 6-3 10-1V3c-3-1-7-2-10 2Z"/><path d="M12 5v16"/>',
  ),
  character: `<circle cx="12" cy="6" r="4.5" fill="${paper}"/><path d="M3 23c0-8 3-11 9-11s9 3 9 11Z" fill="${paper}"/>`,
  equipment: stroke(
    '<path d="M5 8h14l3 14H2Z"/><path d="M8 8V5c0-4 8-4 8 0v3M5 13h14"/>',
  ),
  tree: stroke(
    '<path d="M12 6v6M12 12 4 19M12 12l8 7"/><circle cx="12" cy="4" r="3"/><circle cx="4" cy="20" r="3"/><circle cx="20" cy="20" r="3"/>',
  ),
  fast: stroke('<path d="m3 4 9 8-9 8m10-16 9 8-9 8"/>'),
  pause: `<path d="M5 3h5v18H5Zm9 0h5v18h-5Z" fill="${paper}"/>`,
  play: `<path d="m6 2 16 10L6 22Z" fill="${paper}"/>`,
  return: stroke('<path d="m8 3-6 6 6 6M3 9h11c11 0 11 12 0 12H8"/>'),
  close: stroke('<path d="m5 5 14 14M19 5 5 19"/>'),
  arrow: stroke('<path d="m7 3 9 9-9 9"/>'),
  food: stroke(
    '<path d="M2 11h20c-1 8-4 10-10 10S3 19 2 11ZM7 23h10M7 7c-4-4 3-3 0-7M16 7c-4-4 3-3 0-7"/>',
  ),
  refill: stroke(
    '<path d="M7 3h10l-1 5c7 7 7 14-4 14S1 15 8 8Z"/><path d="M8 3V1h8v2M17 15h5v4"/>',
  ),
  save: stroke(
    '<path d="M4 2h15l3 3v17H2V2Z"/><path d="M7 2v7h10V2M7 22V13h10v9"/>',
  ),
  talk: stroke('<path d="M2 3h20v14H9l-6 5v-5H2Z"/><path d="M6 8h12M6 12h8"/>'),
  rank: stroke('<path d="m12 2 3 6 7 2-5 5 1 7-6-3-6 3 1-7-5-5 7-2Z"/>'),
  plus: stroke('<path d="M12 3v18M3 12h18"/>'),
  check: stroke('<path d="m3 12 6 7L22 4"/>'),
  fist: `<path d="m4 11-2-3 3-3 3 3V3h4v4h1V2h4v6h1V4h4v10l-5 8H7L3 16Z" fill="${paper}" stroke="${ink}" stroke-width="1"/>`,
  fire: `<path d="M12 1c5 5-2 6 2 10 2-1 3-4 3-4 9 10 3 16-5 16S-2 15 6 7c-1 5 3 7 3 4S8 5 12 1Z" fill="#e28a46"/>`,
  wind: stroke(
    '<path d="M2 7h14c8 0 4-9 0-5M2 12h20M2 17h12c7 0 5 8 1 5"/>',
    '#e2c367',
  ),
  orb: stroke(
    '<circle cx="12" cy="12" r="6"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
    '#94d1e4',
  ),
  burst: `<path d="m12 1 2 7 7-5-4 7 6 2-7 3 4 7-7-5-3 6-1-7-7 4 5-7-6-3 7-1-4-7 7 5Z" fill="#a2cadd"/>`,
  double: stroke('<path d="M3 18 16 3M8 22 21 7M2 14l5 5M7 18l5 5"/>'),
  cleave: stroke('<path d="M2 20C4 9 12 3 22 2 16 7 9 14 7 22M6 15l6 6"/>'),
  clone: `<g opacity=".5"><circle cx="17" cy="5" r="3" fill="${paper}"/><path d="M11 20v-6c0-6 12-6 12 0v6Z" fill="${paper}"/></g><circle cx="8" cy="7" r="4" fill="${paper}"/><path d="M1 23v-6c0-8 14-8 14 0v6Z" fill="${paper}"/>`,
  meditate: `${stroke('<circle cx="12" cy="4" r="3"/><path d="M12 9v6m-3-5-4 5m10-5 4 5M12 15l-8 7h16Z"/>')}`,
  'ward-field': stroke(
    '<circle cx="12" cy="12" r="10"/><path d="m12 5 5 3v5l-5 5-5-5V8Z"/>',
    '#a9c79f',
  ),
  shuriken: `<path d="m12 1 3 7 8 4-7 3-4 8-3-7-8-4 7-3Z" fill="${paper}"/><circle cx="12" cy="12" r="2.5" fill="${ink}"/>`,
  mouse: stroke(
    '<rect x="5" y="1" width="14" height="22" rx="7"/><path d="M12 1v9M5 10h14"/>',
  ),
  tap: stroke(
    '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="11"/>',
  ),
  stamp: `<path d="M3 3 21 2 22 21 2 22Z" fill="${red}"/><path d="m7 7 4-1m5 0v5m-9 6h4m5-2v3" fill="none" stroke="#e8c899" stroke-width="1.6"/>`,
  burn: `<path d="M13 2c3 6-2 7 1 10l3-5c6 8 4 15-5 15C3 22 0 15 6 8l2 5c3-3 1-7 5-11Z" fill="#e5784b"/><path d="M12 14c4 4 3 7 0 7s-5-3 0-7Z" fill="#f2ce7e"/>`,
  silence: `${stroke('<circle cx="12" cy="12" r="9"/><path d="M7 9c4-3 9 0 7 3s-5 0-5 3M4 21 21 4"/>', '#b5b6d6')}`,
  weaken: `${stroke('<path d="M5 3h4v7l-3 3 4 2-5 7M14 4v12m-4-4 4 5 5-5"/>', '#c5a3bc')}`,
  shield: `<path d="m12 2 9 4-1 9-8 7-8-7-1-9Z" fill="#8dbcc9" stroke="${ink}" stroke-width="1.2"/><path d="M12 5v13M6 8h12" fill="none" stroke="${paper}" stroke-width="1.5"/>`,
  guard: `${stroke('<path d="m12 2 9 4v7l-9 9-9-9V6Z"/><path d="m7 13 4-4 6 6M7 17l4-4 6 6"/>', '#e5c16c')}`,
  'damage-up': `${stroke('<path d="m3 20 10-10M3 14l6 6M13 5h9m-5-4 5 4-5 4M14 13l5-6"/>', '#e7886b')}`,
  'defense-up': `${stroke('<path d="m8 6 7 3v6l-7 7-6-7V9Z"/><path d="M19 15V2m-4 4 4-4 4 4"/>', '#a9c79f')}`,
};
for (const [name, svg] of Object.entries(glyphs))
  add(
    `icon-${name}`,
    64,
    64,
    `<g transform="translate(5 5) scale(2.25)">${svg}</g>`,
  );

// Large, distinct silhouettes keep item identification useful at shop size.
const itemShapes = {
  starter: `<path d="m5 19 11-15 4-2-1 5L8 21Z" fill="#c5a272"/><path d="m5 17 5 4M3 22l4-5" stroke="${paper}" stroke-width="2.2"/>`,
  earned: `<path d="m8 16 9-12 4-2-1 5-10 12Z" fill="#dfdfcb"/><path d="m7 14 6 5M4 22l5-6" stroke="#d8b666" stroke-width="2.2"/><path d="m5 20 3-3" stroke="#bd5b49" stroke-width="3"/>`,
  swift: `<path d="M6 17C15 12 17 9 19 2c5 9-2 14-10 18Z" fill="#e3d9b7"/><path d="m5 16 6 5M3 22l4-5" stroke="#d9bb64" stroke-width="2.2"/>`,
  tempered: `<path d="m8 15 8-13 6 4-11 13Z" fill="#aab8b4"/><path d="m16 3 3 3-9 11" fill="none" stroke="#e6e3cb" stroke-width="1.4"/><path d="m6 14 7 5M4 22l5-7" stroke="#c9634d" stroke-width="3"/>`,
  focus: `<path d="m9 16 7-12 5-3-1 6-9 12Z" fill="#c9e0df"/><path d="m11 14 7-9" stroke="#76b9d1" stroke-width="2"/><path d="m6 15 7 4M6 20l3-4" stroke="#8ec6d9" stroke-width="2.5"/><circle cx="4" cy="22" r="2" fill="#8ec6d9"/>`,
  masterwork: `<path d="m7 15 9-12 6-2-2 6-10 12Z" fill="#f0e8ce"/><path d="m12 12 7-8" stroke="#bd5b49" stroke-width="1.8"/><path d="m5 13 8 7M2 23l6-7" stroke="#e3c16e" stroke-width="3"/><path d="m3 21 3-3" stroke="#bd5b49" stroke-width="3"/>`,
  buckler: `<circle cx="12" cy="12" r="10" fill="#9f7750" stroke="#e0cb9c" stroke-width="2"/><path d="M7 5v14M17 5v14" stroke="#4b4438" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="#b6c0b6" stroke="#3b443c" stroke-width="1.6"/><circle cx="12" cy="12" r="1.2" fill="#ead7ad"/>`,
};
for (const [id, svg] of Object.entries(itemShapes))
  add(
    id === 'buckler' ? 'equipment-buckler' : `weapon-${id}`,
    64,
    64,
    `<g transform="translate(5 5) scale(2.25)" stroke="${ink}" stroke-width=".8" stroke-linejoin="round" stroke-linecap="round">${svg}</g>`,
  );

for (const [name, color] of Object.entries({
  life: '#cd5146',
  qi: '#83c6dc',
  hybrid: '#b194d6',
  fortify: '#d8b55a',
  empty: '#63665e',
})) {
  add(
    `potion-${name}`,
    64,
    80,
    `<path d="M23 16h18v15c24 13 20 43-9 43S-1 44 23 31Z" fill="${color}" stroke="${ink}" stroke-width="6"/><path d="M23 16h18v15c24 13 20 43-9 43S-1 44 23 31Z" fill="none" stroke="${paper}" stroke-width="3"/><path d="M21 7h22v10H21Z" fill="#ac855b" stroke="${ink}" stroke-width="3"/><path d="M25 24h14" stroke="${paper}" stroke-width="3"/>`,
  );
  add(
    `pip-${name}`,
    20,
    20,
    `<circle cx="10" cy="10" r="8" fill="${color}" stroke="${name === 'empty' ? '#a4987b' : ink}" stroke-width="1.5"/>`,
  );
}
for (const [name, color] of Object.entries({
  warrior: '#cf5848',
  caster: '#abd9ee',
  shadow: '#e7c15a',
  balanced: '#85b99b',
})) {
  add(
    `portrait-${name}`,
    128,
    144,
    `<path d="M5 6 122 4 124 136 6 139Z" fill="${paper}" stroke="${ink}" stroke-width="5"/><path d="M28 132c2-26 9-41 35-41s33 15 36 41Z" fill="${ink}"/><path d="M55 84h17v22H55Z" fill="${ink}"/><circle cx="64" cy="59" r="29" fill="${ink}"/><path d="m39 62 49-10M39 64 14 74m25-10L22 88" fill="none" stroke="${ink}" stroke-width="12" stroke-linecap="round"/><path d="m39 62 49-10M39 64 14 74m25-10L22 88" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round"/>`,
  );
}
export default shapes;
