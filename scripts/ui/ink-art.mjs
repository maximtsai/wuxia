/** Vector UI masters and generated dish entries; no text is baked into the art. */
import {
  emptyBottle,
  forgeItemArtwork,
  merchantItemArtwork,
  potionArtwork,
  serviceArtwork,
} from './service-art.mjs';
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
  settings: stroke(
    '<path d="M3 6h18M3 12h18M3 18h18"/><circle cx="8" cy="6" r="2.4" fill="#21190e"/><circle cx="16" cy="12" r="2.4" fill="#21190e"/><circle cx="10" cy="18" r="2.4" fill="#21190e"/>',
  ),
  music: `<path d="M9 18V5l12-3v13" fill="none" stroke="${paper}" stroke-width="2.2" stroke-linejoin="round"/><ellipse cx="6" cy="18" rx="3.5" ry="3" fill="${paper}"/><ellipse cx="18" cy="15" rx="3.5" ry="3" fill="${paper}"/>`,
  sound: `<path d="M2 9h4l6-5v16l-6-5H2Z" fill="${paper}"/>${stroke('<path d="M15 8c2 2 2 6 0 8M18 5c4 4 4 10 0 14"/>')}`,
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
  double: stroke(
    '<path d="M3 3c9 1 14 7 17 17M21 3C12 4 7 10 4 21M2 8l3-5 5-1M15 2l6 1 1 5"/>',
  ),
  // Technique silhouettes show motion and purpose, rather than another sword.
  thrust: `${stroke('<path d="M2 6h7M1 18h7M3 12h5M7 8v8M8 12h8"/>')}<path d="m14 8 9 4-9 4Z" fill="${paper}"/>`,
  'speed-strike': `${stroke('<path d="M1 5h11M2 11h7M1 18h10"/>', '#e2c367')}<path d="m12 9 3-6 6 2 2 8-5 8-7-3-1-6Z" fill="${paper}"/>`,
  'shield-break': `${stroke('<path d="M12 1v12m-4-4 4 5 4-5"/>')}<path d="m3 11 6 2 1 8-6-5Zm12 2 6-2-1 5-6 5Z" fill="${paper}"/>`,
  reprisal: `<path d="M11 8C6 0-3 8 5 15l6 5 1-7-3-2Z" fill="#cf5848"/>${stroke('<path d="M15 18c8-2 10-10 2-13m-1-3 1 3 4 1"/>')}`,
  'cut-down': `${stroke('<path d="M3 2v4h18V2M4 19h16M12 8v9m-4-4 4 4 4-4"/>')}<path d="M3 21h6v2H3Z" fill="#cf5848"/>`,
  'shadow-strike': `<circle cx="7" cy="5" r="3" fill="#b6a9cf"/><path d="m4 10 6-1 2 10H2Z" fill="#b6a9cf"/>${stroke('<path d="m12 7 10 5-10 5M13 12h8M4 22h9"/>')}`,
  'triple-qi': `${stroke('<path d="M2 4h7M1 12h5M2 20h7"/>', '#94d1e4')}<g fill="#94d1e4"><circle cx="15" cy="4" r="3"/><circle cx="11" cy="12" r="3"/><circle cx="15" cy="20" r="3"/></g>${stroke('<path d="m20 8 3 4-3 4"/>')}`,
  execution: `${stroke('<path d="m3 2 5 7M10 1l5 7M2 11l6 8M10 11l8 11"/>')}<path d="m14 11 9 3-5 7Z" fill="#cf5848"/>`,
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
  cleanse: `<path d="M11 2c5 6 7 10 7 13a7 7 0 0 1-14 0c0-3 2-7 7-13Z" fill="#cfe6e2" stroke="${ink}" stroke-width="1.2"/><path d="M8 15a3 3 0 0 0 3 3" fill="none" stroke="${ink}" stroke-width="1.6" stroke-linecap="round"/><path d="M19 2v5m-2.5-2.5h5" stroke="#f4ead2" stroke-width="1.8" stroke-linecap="round"/>`,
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
  masterwork: `<path d="m7 15 9-12 6-2-2 6-10 12Z" fill="#f0e8ce"/><path d="m12 12 7-8" stroke="#bd5b49" stroke-width="1.8"/><path d="m5 13 8 7M2 23l6-7" stroke="#e3c16e" stroke-width="3"/><path d="m3 21 3-3" stroke="#bd5b49" stroke-width="3"/>`,
  // Boss rewards.
  captainSabre: `<path d="M5 17C12 14 18 9 21 2c2 7-3 13-12 17Z" fill="#d9dccf"/><path d="m4 15 6 6" stroke="#c9634d" stroke-width="3"/><path d="M2 23l4-5" stroke="#8a5a34" stroke-width="2.6"/><circle cx="3" cy="22" r="1.6" fill="#e3c16e"/>`,
  sealCutter: `<path d="m7 16 10-13 5-1-1 5-11 11Z" fill="#e9e3cf"/><path d="m9 14 9-10" stroke="#bd5b49" stroke-width="1.6"/><path d="m4 13 8 8" stroke="#2f2a22" stroke-width="3"/><path d="M2 23l5-6" stroke="#bd5b49" stroke-width="2.6"/><path d="m4 14 2-2M10 20l2-2" stroke="#e3c16e" stroke-width="2"/>`,
  // The Resting Swordsman's sword, still in its sheath as it lay on his mat.
  swordsmanBlade: `<path d="M20.5 3.5 9 15.5" stroke="#8a5f3c" stroke-width="4.6" stroke-linecap="round"/><path d="m21.6 2.4-2.4 2.5" stroke="#e3c16e" stroke-width="4.8" stroke-linecap="round"/><path d="m12.4 12-1.6 1.7" stroke="#e3c16e" stroke-width="4.8"/><path d="m5.2 12.6 6.2 6.2" stroke="#e3c16e" stroke-width="2.6" stroke-linecap="round"/><path d="M7.6 16.4 3.4 21" stroke="#bd5b49" stroke-width="3.2"/><circle cx="2.9" cy="21.6" r="1.9" fill="#e3c16e"/>`,
  templeMaul: `<path d="M5 22 13 10" stroke="#5c4330" stroke-width="2.8" stroke-linecap="round"/><path d="M9 4.5 16 1l6 9-7 3.5Z" fill="#9aa0a0" stroke="#e3c16e" stroke-width="1.8"/><path d="m12 5 6 8" stroke="#5d6363" stroke-width="1.4"/>`,
  // A folding fan held open: paper between thin ribs, a pivot at the base.
  // A splitting axe: a broad bearded head on a long haft, a spike behind.
  // A round bronze mirror-shield: polished face, a ring of studs, a glint.
  // Armour and head gear (equipment- frames, like shields).
  silkRobe: `<path d="M8 2.5 12 5l4-2.5 5 3.5-2 4-2-1v12H7v-12l-2 1-2-4Z" fill="#6f8fb8" stroke="#dfe6f2" stroke-width="1.4" stroke-linejoin="round"/><path d="m8 2.5 4 8 4-8" fill="none" stroke="#e9eef6" stroke-width="1.3"/><path d="M7 14h10" stroke="#3f5f8a" stroke-width="2"/>`,
  lamellarCoat: `<path d="M7 3h10l3 4-1.5 2H17v12H7V9H5.5L4 7Z" fill="#8a6440" stroke="#e0cb9c" stroke-width="1.5" stroke-linejoin="round"/><path d="M8 10h8M8 13h8M8 16h8M8 19h8" stroke="#4b3826" stroke-width="1.2"/><path d="M10 10v10M14 10v10" stroke="#5e452d" stroke-width=".8"/><path d="M9.5 3c.6 2 4.4 2 5 0" fill="none" stroke="#e0cb9c" stroke-width="1.2"/>`,
  clothHeadband: `<path d="M3.5 12c2-3 15-3 17 0-2 2.6-15 2.6-17 0Z" fill="#c96359" stroke="#f0c2b6" stroke-width="1.4"/><path d="M19 12.4c1.6 1.2 2.6 3.4 2.4 6M19.6 11.6c2.2.4 3.4 2 3.6 3.6" fill="none" stroke="#c96359" stroke-width="2" stroke-linecap="round"/><path d="M6 12h11" stroke="#8f3b33" stroke-width="1"/>`,
  // The Silk Hermit's goods.
  willowStaff: `<path d="M4 22 18.5 4" stroke="#9a7444" stroke-width="2.6" stroke-linecap="round"/><path d="M18.5 4c1.8-1.6 3.4-1 3.5.6.1 1.8-1.6 2.6-3 1.9" fill="none" stroke="#9a7444" stroke-width="2.2" stroke-linecap="round"/><path d="M8.6 16.2c-1.8-.6-3.4.2-4 1.6M12 12c1.6-.2 2.8.8 3 2.2" fill="none" stroke="#7fae6a" stroke-width="1.6" stroke-linecap="round"/><circle cx="20.4" cy="5.4" r="1.3" fill="#8fd0c8"/>`,
  cloudRobe: `<path d="M8 2.5 12 5l4-2.5 5 3.5-2 4-2-1v12H7v-12l-2 1-2-4Z" fill="#4a3a78" stroke="#d9c27a" stroke-width="1.4" stroke-linejoin="round"/><path d="m8 2.5 4 8 4-8" fill="none" stroke="#d9c27a" stroke-width="1.3"/><path d="M8.5 16c1.4-1.4 2.6.6 3.6-.6s2.4.4 3.4-.4" fill="none" stroke="#b9c6f0" stroke-width="1.3" stroke-linecap="round"/><path d="M7 13h10" stroke="#8fd0c8" stroke-width="1.6"/>`,
  silkHeadband: `<path d="M3.5 12c2-3 15-3 17 0-2 2.6-15 2.6-17 0Z" fill="#6f5aa8" stroke="#e2d8f6" stroke-width="1.4"/><path d="M19 12.4c1.6 1.4 2 4 1.4 6.6M19.6 11.6c2.2.8 3 2.8 2.8 4.6" fill="none" stroke="#6f5aa8" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="11.6" r="1.5" fill="#d9c27a"/>`,
  jadeCirclet: `<ellipse cx="12" cy="13" rx="9" ry="4.2" fill="none" stroke="#d9c27a" stroke-width="2.2"/><path d="M12 5.2 14.6 9 12 12.2 9.4 9Z" fill="#5fae8a" stroke="#e8f6ee" stroke-width="1.2" stroke-linejoin="round"/><circle cx="5.4" cy="12" r="1" fill="#5fae8a"/><circle cx="18.6" cy="12" r="1" fill="#5fae8a"/>`,
  talismanBrush: `<path d="M5 21 16.5 7.5" stroke="#5c4330" stroke-width="2.4" stroke-linecap="round"/><path d="m16.5 7.5 2-2.4c1.6-1.4 3.4-.4 3 1.2-.4 1.8-2.4 3-4.4 2.6Z" fill="#2b2620" stroke="#e8e0cc" stroke-width="1"/><path d="M3 9.5h5.6v9H3Z" fill="#e8c65a" stroke="#8a5f3c" stroke-width="1" transform="rotate(-14 5.8 14)"/><path d="M4.6 12.2h2.6M4.4 14.6h2.4" stroke="#b6473c" stroke-width="1.2" transform="rotate(-14 5.8 14)"/>`,
  silkVeil: `<path d="M12 2c5 2 8 2 9 2v8c0 5-4 9-9 10-5-1-9-5-9-10V4c1 0 4 0 9-2Z" fill="#8b7cc4" stroke="#ece6fb" stroke-width="1.6"/><path d="M5 7c3 2 11 2 14 0M5 11c3 2 11 2 14 0M6 15c3 2 9 2 12 0" fill="none" stroke="#d8d0f2" stroke-width="1"/><circle cx="12" cy="10" r="2.4" fill="#e9f0fb" stroke="#6f5aa8" stroke-width="1"/>`,
  craneMantle: `<path d="M7 3h10l4 6-3 2-1-2v12H7V9L6 11 3 9Z" fill="#e9eef0" stroke="#5b6670" stroke-width="1.4" stroke-linejoin="round"/><path d="M8 12c2 1 6 1 8 0M8 15.5c2 1 6 1 8 0M8 19c2 1 6 1 8 0" fill="none" stroke="#9aa6ad" stroke-width="1.1"/><path d="M10 3c.6 2 3.4 2 4 0" fill="none" stroke="#b6473c" stroke-width="1.6"/>`,
  ironShield: `<path d="M12 2 21 5v7c0 6-4 9-9 11-5-2-9-5-9-11V5Z" fill="#8b9294" stroke="#d9dcd2" stroke-width="2"/><path d="M12 5v15M6 10h12" stroke="#4c5254" stroke-width="2"/><circle cx="12" cy="10" r="2.2" fill="#c9cfc7"/>`,
  jadeShield: `<circle cx="12" cy="12" r="10" fill="#5f9e7d" stroke="#e3c16e" stroke-width="2"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#cfe8d4" stroke-width="1.6"/><path d="M12 6.5v11M6.5 12h11" stroke="#2f5a45" stroke-width="1.4"/><circle cx="12" cy="12" r="1.6" fill="#f0e2b0"/>`,
  riftAegis: `<path d="M12 2 21 7l-2 10-7 5-7-5L3 7Z" fill="#6a4f93" stroke="#d8c6f2" stroke-width="2"/><path d="m12 5 5 4-2 7-3 2-3-2-2-7Z" fill="#b99ee6" stroke="#f1e8ff" stroke-width="1"/><path d="M12 8v7" stroke="#f1e8ff" stroke-width="1.4"/>`,
};
const shieldArt = new Set([
  'silkRobe',
  'lamellarCoat',
  'clothHeadband',
  'cloudRobe',
  'silkHeadband',
  'jadeCirclet',
  'silkVeil',
  'craneMantle',
  'ironShield',
  'riftAegis',
  'jadeShield',
]);
// Frame names are kebab-case: ironShield → equipment-iron-shield.
const kebab = (id) => id.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
for (const [id, svg] of Object.entries(itemShapes))
  add(
    `${shieldArt.has(id) ? 'equipment' : 'weapon'}-${kebab(id)}`,
    64,
    64,
    `<g transform="translate(5 5) scale(2.25)" stroke="${ink}" stroke-width=".8" stroke-linejoin="round" stroke-linecap="round">${svg}</g>`,
  );

for (const [name, color] of Object.entries({
  life: '#cd5146',
  qi: '#83c6dc',
  hybrid: '#b194d6',
  vicious: '#e0793c',
  fortify: '#d8b55a',
  cleansing: '#cfe6e2',
  acceleration: '#8fcf7e',
  fiery: '#d8432c',
  empty: '#63665e',
})) {
  add(
    `pip-${name}`,
    20,
    20,
    `<circle cx="10" cy="10" r="8" fill="${color}" stroke="${name === 'empty' ? '#a4987b' : ink}" stroke-width="1.5"/>`,
  );
}
add('potion-empty', 96, 144, emptyBottle);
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
/**
 * The fight's Life and Qi bars (src/game/scenes/inkBar.ts): a leaning frame
 * inked by hand with a clear window, and separately the brushed paint that
 * lies behind it. Generated art: the masters and the prompt that made them
 * are in references/ui/bars. Entered at twice the size they are shown at,
 * keeping each master's proportions; inkBar.ts holds the measurements of the
 * windows, so measure again if a master is regenerated.
 */
for (const [name, file, w, h] of [
  ['bar-life', 'life-frame', 642, 80],
  ['bar-life-paint', 'life-fill', 577, 68],
  ['bar-qi', 'qi-frame', 599, 64],
  ['bar-qi-paint', 'qi-fill', 561, 55],
])
  shapes.push({ name, w, h, png: `references/ui/bars/${file}.png` });
export default [
  ...shapes,
  ...potionArtwork,
  ...merchantItemArtwork,
  ...forgeItemArtwork,
  ...serviceArtwork,
];
