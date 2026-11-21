import { sprite } from './ui/atlas';
import type { SkillId } from '../content/phase2';
import type { WeaponId } from '../content/catalog';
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
  | 'shield'
  | 'guard'
  | 'damage-up'
  | 'defense-up';

export const weaponFrames = {
  starter: 'weapon-starter',
  earned: 'weapon-earned',
  swift: 'weapon-swift',
  tempered: 'weapon-tempered',
  focus: 'weapon-focus',
  masterwork: 'weapon-masterwork',
} as const satisfies Record<WeaponId, string>;

export function weaponIcon(id: WeaponId) {
  return sprite(weaponFrames[id], 'item-icon');
}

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
};

const commandIcons: Record<string, IconKind> = {
  'level-up-continue': 'check',
  'level-up-skills': 'tree',
  map: 'map',
  journal: 'journal',
  progression: 'character',
  equipment: 'equipment',
  skills: 'tree',
  ranks: 'rank',
  'fast-combat': 'fast',
  pause: 'pause',
  return: 'return',
  retry: 'return',
  save: 'save',
  load: 'save',
  vendor: 'blade',
  shop: 'refill',
  refill: 'refill',
  food: 'food',
  eat: 'food',
  dialogue: 'talk',
  rest: 'mend',
  encounters: 'orb',
  fight: 'blade',
  'buy-weapon': 'blade',
  buy: 'refill',
  delivery: 'equipment',
  learn: 'rank',
  'respec-preview': 'return',
  'respec-confirm': 'return',
};
export function commandIcon(command: string) {
  return commandIcons[command];
}

export const skillIcons: Record<SkillId, IconKind> = {
  stab: 'blade',
  shuriken: 'shuriken',
  doubleStrike: 'double',
  speedStrike: 'wind',
  energyShot: 'orb',
  blastFire: 'fire',
  verticalStrike: 'cleave',
  manaBomb: 'burst',
  avenger: 'fist',
  split: 'cleave',
  shadowStrike: 'clone',
  annihilate: 'burst',
  execution: 'blade',
  charge: 'meditate',
  heal: 'mend',
  shadowReplicate: 'clone',
  shadowBlend: 'wind',
  energyField: 'ward-field',
  innerStrength: 'fist',
};
