import type { CombatEvent } from '../../core/combat/events';

/**
 * What floats over a fighter when something lands on it: the damage taken, a
 * critical hit, a blow the shield took, an avoided attack or Life restored.
 * Numbers carry the amounts and icons carry the meaning, so nothing here
 * needs a word. Kept free of drawing code so it can be tested.
 */
export type DamageNote = {
  /** The amount; empty when the icon alone says it. */
  text: string;
  tone: 'hit' | 'crit' | 'qi' | 'block' | 'avoid' | 'heal' | 'break';
  /** A frame of the UI atlas (`icon-<name>`) drawn before the text. */
  icon?: 'shield' | 'wind' | 'life' | 'shield-break' | 'parry';
};

export function damageNote(event: CombatEvent): DamageNote | null {
  // An avoided attack is a gust past the fighter: no number, and no "miss".
  if (event.type === 'attack-avoided')
    return event.source === 'parried'
      ? { text: '', tone: 'block', icon: 'parry' }
      : { text: '', tone: 'avoid', icon: 'wind' };
  if (event.type === 'damage') {
    if (event.amount <= 0)
      return event.shieldAbsorbed > 0
        ? { text: String(event.shieldAbsorbed), tone: 'block', icon: 'shield' }
        : null;
    // A critical hit says so even at a glance: bigger, gold, and marked.
    if (event.crit) return { text: `${event.amount}!`, tone: 'crit' };
    return {
      text: String(event.amount),
      tone: event.channel === 'qi' ? 'qi' : 'hit',
    };
  }
  if (event.type === 'resource-changed' && event.resource === 'life') {
    if (event.amount > 0)
      return { text: `+${event.amount}`, tone: 'heal', icon: 'life' };
    if (event.amount < 0 && event.source === 'life-cost')
      return { text: `−${Math.abs(event.amount)}`, tone: 'hit', icon: 'life' };
  }
  return null;
}

/** Type size and colour for each kind of note, in battlefield units. */
export const noteStyle: Record<
  DamageNote['tone'],
  { size: number; color: string }
> = {
  hit: { size: 46, color: '#fff3dc' },
  crit: { size: 70, color: '#ffd257' },
  qi: { size: 46, color: '#a9dcff' },
  block: { size: 36, color: '#d8e2ea' },
  avoid: { size: 44, color: '#d8e2ea' },
  heal: { size: 42, color: '#a6e3a1' },
  // A move's specialty named as it lands (the Monk's shield break).
  break: { size: 44, color: '#ff9a62' },
};
