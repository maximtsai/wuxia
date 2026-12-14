import { sprite } from './ui/atlas';
import type { SkillId } from '../content/phase2';
import {
  itemKind,
  type ArmourId,
  type FoodId,
  type HeadId,
  type ItemId,
  type PotionId,
  type ShieldId,
  type WeaponId,
} from '../content/catalog';
import type { Carried } from '../content/world';
import type { Intent } from '../core/types';

export type IconKind =
  | 'life'
  | 'qi'
  | 'energy'
  | 'gold'
  | 'blade'
  | 'mend'
  | 'ward'
  | 'map'
  | 'journal'
  | 'character'
  | 'equipment'
  | 'tree'
  | 'fast'
  | 'pause'
  | 'play'
  | 'settings'
  | 'music'
  | 'sound'
  | 'return'
  | 'close'
  | 'food'
  | 'refill'
  | 'save'
  | 'talk'
  | 'rank'
  | 'plus'
  | 'check'
  | 'fist'
  | 'fire'
  | 'wind'
  | 'orb'
  | 'burst'
  | 'double'
  | 'cleave'
  | 'clone'
  | 'meditate'
  | 'ward-field'
  | 'shuriken'
  | 'mouse'
  | 'tap'
  | 'stamp'
  | 'burn'
  | 'silence'
  | 'weaken'
  | 'vulnerable'
  | 'veiled'
  | 'parry'
  | 'focus'
  | 'shield'
  | 'guard'
  | 'damage-up'
  | 'cleanse'
  | 'defense-up'
  | 'thrust'
  | 'speed-strike'
  | 'shield-break'
  | 'reprisal'
  | 'cut-down'
  | 'shadow-strike'
  | 'triple-qi'
  | 'execution';

export const weaponFrames = {
  starter: 'weapon-starter',
  earned: 'weapon-earned',
  swift: 'weapon-swift',
  tempered: 'weapon-tempered',
  focus: 'weapon-focus',
  masterwork: 'weapon-masterwork',
  captainSabre: 'weapon-captain-sabre',
  sealCutter: 'weapon-seal-cutter',
  swordsmanBlade: 'weapon-swordsman-blade',
  oakCudgel: 'weapon-oak-cudgel',
  ironMace: 'weapon-iron-mace',
  templeMaul: 'weapon-temple-maul',
  spiritOrb: 'weapon-spirit-orb',
  scholarFan: 'weapon-scholar-fan',
  shieldbreaker: 'weapon-shieldbreaker',
  willowStaff: 'weapon-willow-staff',
  talismanBrush: 'weapon-talisman-brush',
} as const satisfies Record<WeaponId, string>;

export const shieldFrames = {
  woodenShield: 'equipment-wooden-shield',
  buckler: 'equipment-buckler',
  compositeShield: 'equipment-composite-shield',
  spiritWard: 'equipment-spirit-ward',
  towerShield: 'equipment-tower-shield',
  bronzeMirror: 'equipment-bronze-mirror',
  silkVeil: 'equipment-silk-veil',
  ironShield: 'equipment-iron-shield',
  riftAegis: 'equipment-rift-aegis',
  jadeShield: 'equipment-jade-shield',
} as const satisfies Record<ShieldId, string>;

export const armourFrames = {
  silkRobe: 'equipment-silk-robe',
  lamellarCoat: 'equipment-lamellar-coat',
  cloudRobe: 'equipment-cloud-robe',
  craneMantle: 'equipment-crane-mantle',
} as const satisfies Record<ArmourId, string>;
export const headFrames = {
  clothHeadband: 'equipment-cloth-headband',
  silkHeadband: 'equipment-silk-headband',
  jadeCirclet: 'equipment-jade-circlet',
} as const satisfies Record<HeadId, string>;
/** Any item's atlas frame. */
export function itemFrame(id: ItemId): string {
  const kind = itemKind(id);
  return kind === 'weapon'
    ? weaponFrames[id as WeaponId]
    : kind === 'shield'
      ? shieldFrames[id as ShieldId]
      : kind === 'armour'
        ? armourFrames[id as ArmourId]
        : headFrames[id as HeadId];
}
/** Any item's icon. */
export function itemIcon(id: ItemId) {
  return sprite(itemFrame(id), 'item-icon');
}

/** Quest items the player carries (`carried` in content/world.ts). */
export const carriedFrames: Record<Carried['id'], string> = {
  supper: 'dish-feast',
  'seal-record': 'journal',
};
export const foodFrames: Record<FoodId, string> = {
  riceBall: 'dish-rice-ball',
  dumplings: 'dish-dumplings',
  noodles: 'dish-noodles',
  fish: 'dish-fish',
  feast: 'dish-feast',
};
export const potionFrames: Record<PotionId, string> = {
  vigor: 'potion-life',
  qi: 'potion-qi',
  balance: 'potion-hybrid',
  vicious: 'potion-vicious',
  fortify: 'potion-fortify',
  cleansing: 'potion-cleansing',
  acceleration: 'potion-acceleration',
  fiery: 'potion-fiery',
};
export const potionPips: Record<PotionId, string> = {
  vigor: 'life',
  qi: 'qi',
  balance: 'hybrid',
  vicious: 'vicious',
  fortify: 'fortify',
  cleansing: 'cleansing',
  acceleration: 'acceleration',
  fiery: 'fiery',
};

export function icon(kind: IconKind, label?: string) {
  return `${sprite(`icon-${kind}`, `ico ico-${kind}`)}${label ? `<span class="visually-hidden">${label}</span>` : ''}`;
}

export const intentIcons: Record<Intent['kind'], IconKind> = {
  physical: 'blade',
  magic: 'orb',
  heal: 'mend',
  guard: 'ward',
  buff: 'rank',
  drain: 'qi',
  rest: 'meditate',
  aim: 'tap',
  focus: 'focus',
  stance: 'parry',
};

const commandIcons: Record<string, IconKind> = {
  'level-up-continue': 'check',
  'level-up-skills': 'tree',
  map: 'map',
  journal: 'journal',
  'field-notes': 'journal',
  progression: 'character',
  equipment: 'equipment',
  skills: 'tree',
  settings: 'settings',
  pause: 'pause',
  resume: 'play',
  return: 'return',
  retry: 'return',
  save: 'save',
  load: 'save',
  vendor: 'blade',
  shop: 'refill',
  food: 'food',
  eat: 'food',
  dialogue: 'talk',
  rest: 'mend',
  encounters: 'orb',
  fight: 'blade',
  buy: 'refill',
  delivery: 'equipment',
};
export function commandIcon(command: string) {
  return commandIcons[command];
}

export const skillIcons: Record<SkillId, IconKind> = {
  stab: 'thrust',
  shuriken: 'shuriken',
  doubleStrike: 'double',
  speedStrike: 'speed-strike',
  energyShot: 'orb',
  blastFire: 'fire',
  verticalStrike: 'shield-break',
  manaBomb: 'burst',
  avenger: 'reprisal',
  split: 'cut-down',
  shadowStrike: 'shadow-strike',
  annihilate: 'triple-qi',
  execution: 'execution',
  charge: 'meditate',
  heal: 'mend',
  shadowReplicate: 'clone',
  energyField: 'ward-field',
  innerStrength: 'fist',
  hiddenKnife: 'focus',
  lethality: 'damage-up',
  bulletTime: 'fast',
  hiddenPower: 'cleave',
  borrowedForce: 'parry',
  burningMeridian: 'burn',
  stoneSkin: 'defense-up',
  momentum: 'wind',
  seaOfQi: 'qi',
};
