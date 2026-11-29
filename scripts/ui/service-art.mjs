// Generated food, equipment and bottle masters are packed alongside the vector UI.
const ink = '#452d1e';
const outline = (body) =>
  `<g stroke="${ink}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;

export const emblemSvg = `<circle cx="32" cy="32" r="28" fill="#1d211b" stroke="#ead7ad" stroke-width="4"/><path d="M41 10C17 18 47 28 27 38S14 49 24 56" fill="none" stroke="#ead7ad" stroke-width="6" stroke-linecap="round"/><path d="m35 39 14 2-3 13-12-2Z" fill="#bc4432" stroke="#1d211b" stroke-width="2"/>`;

export const serviceArtwork = [
  ...['rice-ball', 'dumplings', 'noodles', 'fish', 'feast'].map((dish) => ({
    name: `dish-${dish}`,
    w: 256,
    h: 200,
    png: `references/art-pass/food-generated-v1/after/dish-${dish}.png`,
  })),
  { name: 'title-emblem', w: 64, h: 64, svg: emblemSvg },
];

const bottleSheet = 'references/service-scenes/potion-bottle-sheet-v3.png';
const fieryMaster = 'references/service-scenes/fiery-draught-sprite-v1.png';

// Alpha bounds plus a few pixels of padding, in source-image coordinates.
const bottleCrops = {
  life: [63, 118, 337, 380],
  qi: [453, 37, 214, 467],
  hybrid: [770, 104, 307, 383],
  vicious: [1150, 109, 307, 376],
  fortify: [237, 547, 305, 429],
  cleansing: [632, 533, 210, 449],
  acceleration: [940, 537, 307, 449],
  fiery: [396, 33, 742, 963],
};

export const potionArtwork = Object.entries(bottleCrops).map(
  ([name, crop]) => ({
    name: `potion-${name}`,
    w: 96,
    h: 144,
    png: name === 'fiery' ? fieryMaster : bottleSheet,
    imageSize: [1536, 1024],
    crop,
  }),
);

const merchantSheet = 'references/ui/atlas/merchant-equipment-sheet-v1.png';
const merchantSheetV2 = 'references/ui/atlas/merchant-equipment-sheet-v2.png';
const merchantItemCrops = {
  'weapon-earned': [108, 43, 390, 449],
  'weapon-oak-cudgel': [1102, 64, 369, 420],
  'equipment-buckler': [574, 569, 378, 384],
};
const revisedMerchantCrops = {
  // The extra transparent margin keeps the dagger shorter than the sword.
  'weapon-swift': [558, 122, 380, 408],
  'equipment-composite-shield': [1084, 527, 365, 463],
};

export const merchantItemArtwork = [
  ...Object.entries(merchantItemCrops).map(([name, crop]) => ({
    name,
    png: merchantSheet,
    crop,
  })),
  ...Object.entries(revisedMerchantCrops).map(([name, crop]) => ({
    name,
    png: merchantSheetV2,
    crop,
  })),
  {
    name: 'weapon-scholar-fan',
    png: 'references/ui/atlas/merchant-scholar-fan-v1.png',
    crop: [14, 76, 1508, 911],
  },
  {
    name: 'equipment-wooden-shield',
    png: 'references/ui/atlas/merchant-wooden-shield-v1.png',
    imageSize: [1254, 1254],
    crop: [108, 120, 1025, 1041],
  },
].map((item) => ({
  w: 64,
  h: 64,
  imageSize: [1536, 1024],
  center: true,
  ...item,
}));

const forgeSheet = 'references/ui/atlas/forge-equipment-sheet-v1.png';
const forgeItemCrops = {
  // Leave a little more margin so the starter knife reads smaller than a sword.
  'weapon-starter': [128, 39, 336, 303],
  'weapon-tempered': [616, 8, 312, 330],
  'weapon-focus': [1128, 14, 282, 318],
  'weapon-iron-mace': [161, 350, 273, 291],
  'weapon-shieldbreaker': [616, 359, 297, 291],
  'equipment-spirit-ward': [152, 661, 264, 354],
  'equipment-tower-shield': [649, 652, 234, 369],
  'equipment-bronze-mirror': [1089, 676, 315, 324],
};

export const forgeItemArtwork = [
  ...Object.entries(forgeItemCrops).map(([name, crop]) => ({
    name,
    png: forgeSheet,
    crop,
  })),
  {
    name: 'weapon-spirit-orb',
    png: 'references/ui/atlas/forge-spirit-orb-v1.png',
    imageSize: [1254, 1254],
    crop: [264, 227, 717, 758],
  },
].map((item) => ({
  w: 64,
  h: 64,
  imageSize: [1536, 1024],
  center: true,
  ...item,
}));

const bossRiftSheet = 'references/ui/atlas/boss-rift-equipment-sheet-v1.png';
const bossRiftCrops = {
  'weapon-captain-sabre': [57, 13, 358, 428],
  'equipment-iron-shield': [514, 19, 301, 411],
  'equipment-jade-shield': [1365, 39, 370, 378],
  'equipment-rift-aegis': [968, 462, 282, 409],
};

export const bossRiftItemArtwork = [
  ...Object.entries(bossRiftCrops).map(([name, crop]) => ({
    name,
    png: bossRiftSheet,
    crop,
    imageSize: [1774, 887],
    center: true,
  })),
  // These were drawn upright and rotated into position after cropping.
  ...['seal-cutter', 'masterwork', 'temple-maul'].map((id) => ({
    name: `weapon-${id}`,
    png: `references/ui/atlas/boss-rift-${id}.png`,
  })),
].map((item) => ({ w: 64, h: 64, ...item }));

// The empty slot uses the original outline and has no generated counterpart.
export const emptyBottle = outline(
  '<path d="M36 29h24v28c42 20 34 77-12 77S-4 77 36 57Z" fill="#63665e" stroke="#1d211b" stroke-width="6"/><path d="M36 29h24v28c42 20 34 77-12 77S-4 77 36 57Z" fill="none" stroke="#e7d5ad" stroke-width="3"/><path d="M33 14h30v15H33Z" fill="#a47a4d" stroke="#30271c" stroke-width="3"/><path d="M36 31h24v8H36Z" fill="#c6b18b" stroke-width="2"/><path d="M28 95q2-17 9-21" fill="none" stroke="#f4debf" stroke-width="4"/>',
);
