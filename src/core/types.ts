import type { EnemyTypeId } from '../content/enemies';
import type { WorldState } from '../content/world';
import type {
  ArmourId,
  HeadId,
  ItemId,
  PotionId,
  ShieldId,
  WeaponId,
} from '../content/catalog';
import type { ClassId, SkillId } from '../content/phase2';
import type { CombatEvent } from './combat/events';
import type { TreeProgress } from './tree/allocation';
export interface Bottle {
  id: string;
  type: PotionId;
  charges: number;
}
export interface Player {
  life: number;
  mana: number;
  energy: number;
  gold: number;
  xp: number;
  wins: number;
  strength: number;
  speed: number;
  maxLife: number;
  maxMana: number;
  maxEnergy: number;
  classId: ClassId | null;
  level: number;
  /** The four equipment slots; an empty weapon slot fights bare-handed. */
  weapon: WeaponId | null;
  armour: ArmourId | null;
  shield: ShieldId | null;
  head: HeadId | null;
  /**
   * Owned gear not being worn, in slot order. Shops stop selling at
   * `BAG_SIZE`. Rewards can exceed that limit.
   */
  bag: ItemId[];
  bottles: Bottle[];
  potionSlots: [string | null, string | null];
  tree: TreeProgress;
}
export interface Status {
  kind: 'burn' | 'weaken' | 'silence' | 'vulnerable' | 'veiled' | 'parry';
  turns: number;
  /** A parry: the damage of its riposte. */
  power: number;
}
export interface Fighter {
  id: string;
  name: string;
  life: number;
  maxLife: number;
  mana: number;
  speed: number;
  damage: number;
  defense: number;
  magicDefense: number;
  shield: number;
  maxShield: number;
  statuses: Status[];
  behavior: 'striker' | 'healer' | 'caster' | 'ward' | 'shadow';
  /** Enemy type (content/enemies.ts); absent for the summoned shadow. */
  type?: EnemyTypeId;
  /** Next step of the type's pattern. */
  step?: number;
  /** Stacks of each buff move used this encounter, by move id. */
  stacks?: Record<string, number>;
  /** One-and-done moves already used this encounter. */
  used?: string[];
  /** Damage before damage buffs. */
  baseDamage?: number;
  /** The elite version of its type, which may use its own pattern. */
  elite?: boolean;
  /** Focused: its next attack is a sure critical hit. */
  focused?: boolean;
  /** Took aim on its last turn and holds it until it fires. */
  aiming?: boolean;
  /** Physical Defense before defense buffs. */
  baseDefense?: number;
  /**
   * What each stacked buff (by move name) gives per stack, and for one that
   * wears off, its turns left.
   */
  buffs?: Record<
    string,
    { stat: 'damage' | 'defense'; amount: number; left?: number }
  >;
}
export interface Intent {
  name: string;
  kind:
    | 'physical'
    | 'magic'
    | 'heal'
    | 'guard'
    | 'buff'
    | 'drain'
    | 'rest'
    | 'aim'
    | 'focus'
    | 'stance';
  target: string;
  power: number;
  cost: number;
  status?: 'burn' | 'silence' | 'weaken' | 'vulnerable';
  /** Move id in the enemy's type, when it came from one. */
  move?: string;
  /** Hits for multi-hit moves. */
  hits?: number;
  /** Extra shield-only damage against the player's shield. */
  shieldBreak?: number;
  /** The attack was turned away from the player by Borrowed Force. */
  redirected?: boolean;
  /** A status the mover puts on itself (taking aim leaves it Vulnerable). */
  selfStatus?: 'vulnerable' | 'veiled' | 'parry';
  /** A parry's riposte damage. */
  riposte?: number;
  /** Turns `status` lasts; omitted uses the usual length. */
  statusTurns?: number;
  /** Turns `selfStatus` lasts; omitted uses the usual length. */
  selfStatusTurns?: number;
  /** Its hits go past the target's shield, straight to Life. */
  throughShield?: boolean;
  /** × damage against a target below half its Life. */
  finisher?: number;
}
export interface Battle {
  encounterId: string;
  /** Entry build and resources after the fee and any preparation bonus. */
  preparation: Player | null;
  enemies: Fighter[];
  shadow: Fighter | null;
  turn: 'player' | 'enemy' | 'shadow' | 'victory' | 'defeat' | 'finished';
  openingOrder: string[];
  queue: string[];
  actor: string;
  round: number;
  token: number;
  /** Enemy attacks left that a Fortifying ward softens. */
  ward: number;
  /** A Vicious draught doubles the player's next damaging action. */
  vicious: boolean;
  /**
   * Parries made during the current action, each answered with a riposte
   * once the whole attack is done.
   */
  ripostes?: { id: string; power: number }[];
  /** Own turns left in which a Cleansing draught keeps statuses off. */
  cleansed: number;
  /** Turns the player takes back to back before the queue moves on. */
  extraTurns: number;
  quickDraughtUsed: boolean;
  playerShield: number;
  /** The foe marked to receive the next attack aimed at the player. */
  borrowedForceTarget?: string;
  statuses: Status[];
  intents: Record<string, Intent>;
  selectedTarget: string | null;
  eventSequence: number;
  events: CombatEvent[];
  /** Uses spent this encounter by limited-use techniques. */
  usesSpent: Partial<Record<SkillId, number>>;
  /** Own turns left before each technique on cooldown can be used again. */
  cooldowns: Partial<Record<SkillId, number>>;
  /** Own turns left on each technique buff in play (Momentum, Stone Skin). */
  buffs: Partial<Record<SkillId, number>>;
  /** Actions the player has taken this encounter (Hidden Knife's first turn). */
  playerActions: number;
  /** All rewards and clearance remain pending until returning to the room. */
  earned: { gold: number; xp: number; items: ItemId[]; cleared: boolean };
}
export interface EncounterResult {
  encounterId: string;
  outcome: 'victory' | 'defeat' | 'finished' | 'retreat';
  xp: number;
  gold: number;
  items: ItemId[];
  cleared: boolean;
  nextStage: string | null;
  templeUnlocked: boolean;
}
export interface LevelUpSummary {
  previousLevel: number;
  level: number;
  xp: number;
  skillPoints: number;
  gains: {
    life: number;
    qi: number;
    energy: number;
    strength: number;
    speed: number;
  };
}
export interface Session {
  world: WorldState;
  player: Player;
  battle: Battle | null;
  /** Transient celebration after EXP is applied; never included in a save. */
  levelUp: LevelUpSummary | null;
  /** Collected rewards for presentation only; never included in a save. */
  encounterResult: EncounterResult | null;
  position: { x: number; y: number };
  log: string[];
}
