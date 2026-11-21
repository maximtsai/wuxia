import type { ClassId } from '../../content/phase2';
import type { Motion } from './poses';

export type NpcProp = 'hammer' | 'scroll' | 'bowl' | 'bottle' | 'staff';
export const npcPresentation: Record<
  string,
  { pose: Motion; skin: ClassId; prop?: NpcProp }
> = {
  keeper: { pose: 'watch', skin: 'balanced' },
  monk: { pose: 'meditate', skin: 'balanced' },
  merchant: { pose: 'attend', skin: 'balanced' },
  smith: { pose: 'work', skin: 'warrior', prop: 'hammer' },
  archivist: { pose: 'read', skin: 'caster', prop: 'scroll' },
  mentor: { pose: 'instruct', skin: 'balanced' },
  'food-seller': { pose: 'serve', skin: 'shadow', prop: 'bowl' },
  'potion-seller': { pose: 'serve', skin: 'caster', prop: 'bottle' },
  guards: { pose: 'sentry', skin: 'balanced', prop: 'staff' },
};
