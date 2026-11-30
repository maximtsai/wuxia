import { campaign } from './world';
import { enemyTypes, type EnemyType, type EnemyTypeId } from './enemies';
import { trainingFighters, trainingFights } from './data/enemies.js';
import rawSkills from './data/skills.json' with { type: 'json' };
import { validateSkillData, type ClassId, type Skill } from './schema';
import type { ItemId, PotionId } from './catalog';
export type { ClassId, Skill } from './schema';
export const classes = {
  balanced: {
    name: 'Wanderer',
    strength: 15,
    speed: 15,
    life: 75,
    mana: 75,
    physical: 3,
    magic: 2,
    defense: 3,
    magicDefense: 2,
    potion: 'balance',
  },
  warrior: {
    name: 'Warrior',
    strength: 17,
    speed: 13,
    life: 85,
    mana: 65,
    physical: 5,
    magic: 0,
    defense: 5,
    magicDefense: 0,
    potion: 'vigor',
  },
  caster: {
    name: 'Cultivator',
    strength: 15,
    speed: 13,
    life: 75,
    mana: 90,
    physical: 0,
    magic: 5,
    defense: 0,
    magicDefense: 5,
    potion: 'qi',
  },
  shadow: {
    name: 'Windstep',
    strength: 13,
    speed: 17,
    life: 70,
    mana: 80,
    physical: 3,
    magic: 3,
    defense: 2,
    magicDefense: 2,
    potion: 'acceleration',
  },
} as const satisfies Record<
  ClassId,
  { potion: PotionId } & Record<string, unknown>
>;
/** Skill numbers live in `data/skills.json` (editable in editor.html); ids are referenced by code. */
export type SkillId = keyof typeof rawSkills;
export const skills = rawSkills as unknown as Record<SkillId, Skill>;
export const skillIds = Object.keys(skills) as SkillId[];
export const activeSkills = skillIds.filter(
  (id) => skills[id].kind !== 'passive',
);
export const passiveSkills = skillIds.filter(
  (id) => skills[id].kind === 'passive',
);
export type CombatAction = SkillId | 'attack' | 'potion0' | 'potion1';
export interface EnemyDefinition {
  name: string;
  life: number;
  mana: number;
  speed: number;
  damage: number;
  defense: number;
  magicDefense: number;
  shield: number;
  behavior: 'striker' | 'healer' | 'caster' | 'ward';
  /** Move list and pattern (content/enemies.ts). */
  type: EnemyTypeId;
  /** The type's elite version (stronger numbers, same moves). */
  elite?: boolean;
}
export interface EncounterDefinition {
  name: string;
  level: number;
  enemies: EnemyDefinition[];
  xp: number;
  gold: number;
  training?: { cost: number; xp: number };
  /** Equipment given on the first clear (boss stages). */
  reward?: ItemId;
}
/** A hand-made fight's fighters, from `data/enemies.js`. */
const fight = (id: keyof typeof trainingFights): EnemyDefinition[] =>
  trainingFights[id].map((fighter) => {
    const f = trainingFighters[fighter as keyof typeof trainingFighters];
    return {
      name: f.name,
      type: f.type as EnemyTypeId,
      behavior: enemyTypes[f.type as EnemyTypeId].role,
      life: f.life,
      mana: f.qi,
      speed: f.speed,
      damage: f.damage,
      defense: f.physicalDefense,
      magicDefense: f.qiResistance,
      shield: f.shield,
    };
  });
export const encounters: Record<string, EncounterDefinition> = {
  ...campaign,
  practice: {
    name: 'Practice duel',
    level: 1,
    enemies: fight('practice'),
    xp: 30,
    gold: 12,
  },
  pair: {
    name: 'Shielded pair',
    level: 3,
    enemies: fight('pair'),
    xp: 100,
    gold: 24,
  },
  adepts: {
    name: 'Arcane duo',
    level: 7,
    enemies: fight('adepts'),
    xp: 240,
    gold: 40,
  },
  veterans: {
    name: 'Veteran challenge',
    level: 12,
    enemies: fight('veterans'),
    xp: 450,
    gold: 60,
  },
  mastery: {
    name: 'Mastery trial',
    level: 15,
    enemies: fight('mastery'),
    xp: 700,
    gold: 90,
  },
  basicWard: {
    name: 'Basic Training',
    level: 1,
    enemies: fight('basicWard'),
    xp: 0,
    gold: 0,
    training: { cost: 2, xp: 3 },
  },
  ward: {
    name: 'Training',
    level: 5,
    enemies: fight('ward'),
    xp: 0,
    gold: 0,
    training: { cost: 3, xp: 5 },
  },
  advancedWard: {
    name: 'Advanced Training',
    level: 10,
    enemies: fight('advancedWard'),
    xp: 0,
    gold: 0,
    training: { cost: 10, xp: 20 },
  },
};
export const EXPECTED_ACTIVE_SKILLS = 17;
export const EXPECTED_PASSIVE_SKILLS = 3;

export function validateContent() {
  const issues = validateSkillData(skills);
  if (issues.length)
    throw new Error(
      'Invalid skill content: ' + issues.map((i) => i.message).join('; '),
    );
  if (
    activeSkills.length !== EXPECTED_ACTIVE_SKILLS ||
    passiveSkills.length !== EXPECTED_PASSIVE_SKILLS
  )
    throw new Error('Invalid roster');
  // Combat lays out one to three enemies (see game/battleLayout.ts).
  for (const e of Object.values(encounters))
    if (e.enemies.length < 1 || e.enemies.length > 3)
      throw new Error('Invalid encounter');
  for (const e of Object.values(encounters))
    for (const foe of e.enemies)
      if (!Object.hasOwn(enemyTypes, foe.type))
        throw new Error('Unknown enemy type ' + foe.type);
  for (const [id, t] of Object.entries(enemyTypes) as [string, EnemyType][])
    if (!t.pattern.length || t.pattern.some((m) => !Object.hasOwn(t.moves, m)))
      throw new Error('Invalid pattern for enemy type ' + id);
}
validateContent();
