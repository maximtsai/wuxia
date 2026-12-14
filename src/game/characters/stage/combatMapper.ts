import { potions, type ShieldId } from '../../../content/catalog';
import { skills, type SkillId } from '../../../content/phase2';
import type { CombatEvent } from '../../../core/combat/events';
import { slottedBottle } from '../../../core/session';
import type { Battle, Intent, Player } from '../../../core/types';
import type { MaterialBlockSound } from '../../sfx';
import type { Aura, BurstKind } from '../BuffEffects';
import type { Motion } from '../poses/stances';

export type Impact = Extract<
  CombatEvent,
  { type: 'damage' | 'attack-avoided' }
>;

export interface LiveIntent {
  intent: Intent;
  remaining: number;
}

/** Combat moments that make a sound; see src/game/sfx.ts for the files. */
export type CombatCue =
  | 'speed-rise'
  | 'speed-cut'
  | 'swing'
  | 'qi-cast'
  | 'hit'
  | 'hit-heavy'
  | 'qi-hit'
  | 'block'
  | MaterialBlockSound
  | 'dodge'
  | 'status'
  | 'heal'
  | 'fall'
  | 'victory'
  | 'defeat';

/** Damage at or above this lands with the heavy hit sound. */
export const HEAVY_HIT = 40;

/** A blow as it lands on screen, for rumble, camera and slow motion. */
export interface Landed {
  targetId: string;
  amount: number;
  crit: boolean;
  /** The blow that felled the last enemy. */
  final: boolean;
  /** A shield-breaking move meeting the player's shield. */
  shieldBreak?: boolean;
  /** A gunshot finding the player. */
  gunshot?: boolean;
  /** A heavy overhead blow landing on the player. */
  heavyBlow?: boolean;
}

/** How each action looks: player skills by id, enemy intents by name. */
const actionMotions: Record<string, Motion> = {
  attack: 'attack',
  stab: 'thrust',
  shuriken: 'throw',
  doubleStrike: 'attack',
  speedStrike: 'speedStrike',
  energyShot: 'bolt',
  blastFire: 'burst',
  verticalStrike: 'chop',
  manaBomb: 'burst',
  avenger: 'attack',
  split: 'chop',
  shadowStrike: 'bolt',
  annihilate: 'bolt',
  execution: 'attack',
  hiddenKnife: 'throw',
  hiddenPower: 'uppercut',
  borrowedForce: 'gatherForce',
  Strike: 'attack',
  'Retargeted strike': 'attack',
  'Heavy strike': 'chop',
  'Burning bolt': 'bolt',
  'Silencing hex': 'bolt',
  'Mend ally': 'qi',
  'Brace shield': 'guard',
};

export function motionFor(actionId: string): Motion {
  if (actionId.startsWith('potion')) return 'drink';
  if (actionMotions[actionId]) return actionMotions[actionId];
  const kind = skills[actionId as SkillId]?.kind;
  if (kind === 'magic') return 'bolt';
  if (kind === 'support') return 'qi';
  return actionId.toLowerCase().includes('guard') ? 'guard' : 'attack';
}

const guardSounds: Partial<
  Record<ShieldId | 'tower' | 'round', MaterialBlockSound>
> = {
  woodenShield: 'block-wood',
  towerShield: 'block-wood',
  tower: 'block-wood',
  buckler: 'block-iron',
  compositeShield: 'block-iron',
  ironShield: 'block-iron',
  bronzeMirror: 'block-iron',
  jadeShield: 'block-stone',
  riftAegis: 'block-stone',
};

/** A blow the shield took whole sounds like the shield it struck. */
export function impactCue(
  event: Extract<Impact, { type: 'damage' }>,
  shield?: ShieldId | 'tower' | 'round' | null,
): CombatCue {
  if (event.amount <= 0 && event.shieldAbsorbed > 0)
    return (shield && guardSounds[shield]) || 'block';
  if (event.channel === 'qi') return 'qi-hit';
  return event.amount >= HEAVY_HIT ? 'hit-heavy' : 'hit';
}

const PLAYER_SKILL_BURSTS: Record<string, BurstKind> = {
  charge: 'qiVortex',
  burningMeridian: 'qiVortex',
  heal: 'heal',
  bulletTime: 'accelerate',
  stoneSkin: 'ironShirt',
  momentum: 'dance',
  shadowReplicate: 'shadowSplit',
};

const ENEMY_ACTION_BURSTS: Record<string, BurstKind> = {
  'Iron shirt': 'ironShirt',
  'Quickening dance': 'dance',
  'Void blessing': 'blessing',
  // The smash vents the Ogre's anger in a burst of steam at impact.
  'Ground smash': 'enrage',
  'Second wind': 'secondWind',
  'Steady breath': 'steady',
  'Still water': 'stillWater',
  Mend: 'mend',
  'Mend ally': 'mend',
};

/** Maps a combat action-used event to its optional burst VFX specification. */
export function resolveBuffBurst(
  event: Extract<CombatEvent, { type: 'action-used' }>,
  player: Player | null,
  battle: Battle | null,
): { kind: BurstKind; targets: string[]; delay?: number } | null {
  const id = event.actionId,
    actor = event.actorId,
    target = event.targetIds[0];
  let kind: BurstKind | undefined,
    targets: string[] = [],
    delay: number | undefined;
  if (actor === 'player') {
    if (id.startsWith('potion') && player) {
      const bottle = slottedBottle(player, id === 'potion0' ? 0 : 1),
        effect = bottle && potions[bottle.type].effect;
      kind =
        effect === 'vicious' || effect === 'ward' || effect === 'cleanse'
          ? effect
          : effect === 'accelerate'
            ? 'accelerate'
            : undefined;
      delay = 0.7;
    } else kind = PLAYER_SKILL_BURSTS[id];
  } else {
    kind = ENEMY_ACTION_BURSTS[id];
    if (!kind && event.motion === 'guard') kind = 'shield';
    if (kind === 'blessing')
      targets = (battle?.enemies ?? [])
        .filter((e) => e.life > 0 && e.id !== actor)
        .map((e) => e.id);
    else if (kind === 'shield' || kind === 'mend') targets = [target];
  }
  return kind ? { kind, targets, delay } : null;
}

const EMPTY_AURAS = new Map<string, Aura[]>();

/** Extracts lingering visual auras for every living combatant. */
export function collectAuras(
  battle: Battle | null,
  out: Map<string, Aura[]>,
): Map<string, Aura[]> {
  if (!battle) return EMPTY_AURAS;
  out.clear();
  for (const e of battle.enemies) {
    if (e.life <= 0) continue;
    const list: Aura[] = [];
    const stacks = e.stacks;
    if (stacks) {
      if (stacks['Iron shirt'])
        list.push({ kind: 'ironShirt', stacks: stacks['Iron shirt'] });
      if (stacks['Quickening dance'])
        list.push({ kind: 'dance', stacks: stacks['Quickening dance'] });
      if (stacks['Void blessing'])
        list.push({
          kind: 'blessing',
          strength: Math.max(0.2, (e.buffs?.['Void blessing']?.left ?? 2) / 2),
        });
      if (stacks['Anger'])
        list.push({ kind: 'enrage', stacks: stacks['Anger'] });
      if (stacks['Second wind'])
        list.push({
          kind: 'secondWind',
          strength: Math.max(0.2, (e.buffs?.['Second wind']?.left ?? 3) / 3),
        });
    }
    if (e.focused) list.push({ kind: 'reticle' });
    if (e.aiming) list.push({ kind: 'aimLine', at: 'player' });
    if (list.length) out.set(e.id, list);
  }
  const mine: Aura[] = [];
  if (battle.buffs.stoneSkin) mine.push({ kind: 'ironShirt', stacks: 1 });
  if (battle.buffs.momentum) mine.push({ kind: 'dance', stacks: 1 });
  if (battle.vicious) mine.push({ kind: 'vicious' });
  if (battle.ward > 0) mine.push({ kind: 'ward', count: battle.ward });
  if (mine.length) out.set('player', mine);
  return out;
}
