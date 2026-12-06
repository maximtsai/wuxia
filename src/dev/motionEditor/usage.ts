import {
  enemyTypes,
  type EnemyMove,
  type EnemyType,
} from '../../content/enemies';
import { activeSkills, skills } from '../../content/phase2';
import { motionForKind } from '../../core/combat/intents';
import type { Intent } from '../../core/types';
import { motionFor } from '../../game/characters/stage/combatMapper';

/** Something in a fight that plays a motion: a player action or an enemy. */
export type Use = {
  /** The enemy type, for switching the figure to it; none for the player. */
  enemy?: string;
  name: string;
  /** The enemy's moves that play it. */
  moves?: string[];
  /** Whether the enemy has a look of its own to show. */
  shown: boolean;
};

/** The motion an enemy move plays, as `enemyActions.ts` picks it. */
function moveMotion(m: EnemyMove) {
  const kind = (
    m.kind === 'strike' ? 'physical' : m.kind === 'qi' ? 'magic' : m.kind
  ) as Intent['kind'];
  return m.motion ?? motionForKind[kind];
}

/** Player actions and enemy types whose blows play `motion`. */
export function usersOf(motion: string): Use[] {
  // Passive skills are never used, so never play anything.
  const player: Use[] = ['attack', ...activeSkills]
    .filter((id) => motionFor(id) === motion)
    .map((id) => ({
      name: id === 'attack' ? 'Attack' : skills[id as keyof typeof skills].name,
      shown: true,
    }));
  const enemies = Object.entries(enemyTypes as Record<string, EnemyType>)
    .map(([id, t]): Use => ({
      enemy: id,
      name: t.name,
      moves: Object.values(t.moves)
        .filter((m) => moveMotion(m) === motion)
        .map((m) => m.name),
      shown: !!t.look,
    }))
    .filter((u) => u.moves!.length);
  return [...player, ...enemies];
}
