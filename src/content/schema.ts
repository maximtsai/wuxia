/**
 * Data shapes and validators for editable JSON content (`content/data/*.json`).
 * Pure and dependency-free so the game, the skill tree editor, and the editor's
 * dev-server save endpoint all apply exactly the same rules.
 */

export const classIds = ['balanced', 'warrior', 'caster', 'shadow'] as const;
export type ClassId = (typeof classIds)[number];

export const skillKinds = ['physical', 'magic', 'support', 'passive'] as const;
export const skillTargets = ['single', 'all', 'self'] as const;
export const skillEffects = [
  'burn',
  'weaken',
  'firstStrike',
  'extraTurns',
  'buff',
  'finisher',
  'hiddenPower',
  'attackScale',
  'shield',
  'manaBomb',
  'avenger',
  'heal',
  'charge',
  'burningMeridian',
  'borrowedForce',
  'summon',
  'enemyLife',
] as const;

export interface Skill {
  name: string;
  icon: string;
  cost: number;
  /** Life spent on use. The technique must leave the user alive. */
  lifeCost?: number;
  level: number;
  kind: (typeof skillKinds)[number];
  target: (typeof skillTargets)[number];
  hits: number;
  /** Base damage, recovery amount, percentage for Heal and Qi Burst, or turns gained for `extraTurns`. */
  power: number;
  effect?: (typeof skillEffects)[number];
  description: string;
  /** Uses per encounter; omitted means unlimited. */
  uses?: number;
  /** Life percentage for `avenger` (missing Life) and `enemyLife` (target's current Life) damage; extra critical damage for Lethality; share of a normal attack for `attackScale`; extra damage to a target below half Life for `finisher`. */
  percent?: number;
  /** When true, the skill never critically strikes. */
  noCrit?: boolean;
  /** Turns a status it applies, or the `buff` it gives you, lasts; omitted uses the usual length. */
  turns?: number;
  /** Own turns to wait after using it before it can be used again. */
  cooldown?: number;
}

export const treeNodeKinds = [
  'origin',
  'passive',
  'technique',
  'mastery',
  'discipline',
  'vow',
] as const;
export type TreeNodeKind = (typeof treeNodeKinds)[number];

/** Stats a tree node can modify. Power stats add to action power; defenses reduce damage taken. */
export const treeStats = [
  'strength',
  'speed',
  'maxLife',
  'maxMana',
  'maxEnergy',
  'defense',
  'qiDefense',
  'physicalPower',
  'qiPower',
] as const;
export type TreeStat = (typeof treeStats)[number];
export const treeStatLabels: Record<TreeStat, string> = {
  strength: 'Strength',
  speed: 'Speed',
  maxLife: 'Max Life',
  maxMana: 'Max Qi',
  maxEnergy: 'Max Energy',
  defense: 'Physical Defense',
  qiDefense: 'Qi Resistance',
  physicalPower: 'Physical power',
  qiPower: 'Qi power',
};

export const skillModifierFields = [
  'cost',
  'power',
  'hits',
  'uses',
  'percent',
  'turns',
] as const;
export type SkillModifierField = (typeof skillModifierFields)[number];

export type TreeEffect =
  | { type: 'stat'; stat: TreeStat; amount: number }
  | { type: 'statPercent'; stat: TreeStat; percent: number }
  | { type: 'grantSkill'; skill: string }
  | {
      type: 'skillModifier';
      skill: string;
      field: SkillModifierField;
      amount: number;
    }
  | { type: 'flag'; flag: string };
export type TreeEffectType = TreeEffect['type'];
export const treeEffectTypes: readonly TreeEffectType[] = [
  'stat',
  'statPercent',
  'grantSkill',
  'skillModifier',
  'flag',
];

export interface TreeNodeDefinition {
  id: string;
  name: string;
  description?: string;
  kind: TreeNodeKind;
  region: string;
  position: { x: number; y: number };
  connections: string[];
  origin?: ClassId;
  masteryGroup?: string;
  placeholder?: boolean;
  effects: TreeEffect[];
}

export interface TreeData {
  nodes: TreeNodeDefinition[];
}

export interface TreeIndex {
  data: TreeData;
  nodes: readonly TreeNodeDefinition[];
  byId: Readonly<Record<string, TreeNodeDefinition>>;
  originByClass: Readonly<Record<ClassId, string>>;
  originIds: readonly string[];
  bySkill: Readonly<Record<string, TreeNodeDefinition>>;
}

export interface ContentIssue {
  message: string;
  /** Tree node id or skill id the issue belongs to, for editor navigation. */
  target?: string;
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isFiniteNumber = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v);
const isNonEmptyString = (v: unknown): v is string =>
  typeof v === 'string' && v.trim().length > 0;
const includes = <T extends string>(list: readonly T[], v: unknown): v is T =>
  typeof v === 'string' && (list as readonly string[]).includes(v);

export const ID_PATTERN = /^[A-Za-z0-9_-]+$/;

/** Builds lookups for already-validated tree data. */
export function indexTree(data: TreeData): TreeIndex {
  const byId: Record<string, TreeNodeDefinition> = Object.create(null);
  const originByClass = {} as Record<ClassId, string>;
  const originIds: string[] = [];
  const bySkill: Record<string, TreeNodeDefinition> = Object.create(null);
  for (const node of data.nodes) {
    byId[node.id] = node;
    if (node.kind === 'origin') {
      originIds.push(node.id);
      if (node.origin) originByClass[node.origin] = node.id;
    }
    for (const effect of node.effects)
      if (effect.type === 'grantSkill' && !bySkill[effect.skill])
        bySkill[effect.skill] = node;
  }
  return { data, nodes: data.nodes, byId, originByClass, originIds, bySkill };
}

function validateEffect(
  effect: unknown,
  where: string,
  skillIds: readonly string[],
  issue: (message: string) => void,
) {
  if (!isObject(effect) || !includes(treeEffectTypes, effect.type))
    return issue(`${where}: unknown effect type`);
  switch (effect.type) {
    case 'stat':
    case 'statPercent': {
      if (!includes(treeStats, effect.stat))
        issue(`${where}: unknown stat "${String(effect.stat)}"`);
      const value = effect.type === 'stat' ? effect.amount : effect.percent;
      if (!isFiniteNumber(value)) issue(`${where}: value must be a number`);
      break;
    }
    case 'grantSkill':
      if (!includes(skillIds, effect.skill))
        issue(`${where}: unknown skill "${String(effect.skill)}"`);
      break;
    case 'skillModifier':
      if (!includes(skillIds, effect.skill))
        issue(`${where}: unknown skill "${String(effect.skill)}"`);
      if (!includes(skillModifierFields, effect.field))
        issue(`${where}: unknown skill field "${String(effect.field)}"`);
      if (!isFiniteNumber(effect.amount))
        issue(`${where}: amount must be a number`);
      break;
    case 'flag':
      if (!isNonEmptyString(effect.flag) || !ID_PATTERN.test(effect.flag))
        issue(
          `${where}: flag must be a non-empty id (letters, digits, - or _)`,
        );
      break;
  }
}

export function validateTreeData(
  data: unknown,
  context: { skillIds: readonly string[] },
): ContentIssue[] {
  const issues: ContentIssue[] = [];
  if (!isObject(data) || !Array.isArray(data.nodes))
    return [{ message: 'Tree data must be an object with a "nodes" array' }];
  const nodes = data.nodes as unknown[];
  const ids = new Set<string>();
  for (const [i, raw] of nodes.entries()) {
    if (!isObject(raw)) {
      issues.push({ message: `Node #${i} is not an object` });
      continue;
    }
    const id = typeof raw.id === 'string' ? raw.id : `#${i}`;
    const issue = (message: string) =>
      issues.push({ message: `${id}: ${message}`, target: id });
    if (!isNonEmptyString(raw.id) || !ID_PATTERN.test(raw.id))
      issue('id must use letters, digits, - or _');
    else if (ids.has(raw.id)) issue('duplicate id');
    else ids.add(raw.id);
    if (!isNonEmptyString(raw.name)) issue('name is required');
    if (raw.description !== undefined && typeof raw.description !== 'string')
      issue('description must be text');
    if (!includes(treeNodeKinds, raw.kind)) issue('unknown kind');
    if (!isNonEmptyString(raw.region)) issue('region is required');
    if (
      !isObject(raw.position) ||
      !isFiniteNumber(raw.position.x) ||
      !isFiniteNumber(raw.position.y)
    )
      issue('position needs numeric x and y');
    if (
      !Array.isArray(raw.connections) ||
      raw.connections.some((c) => typeof c !== 'string')
    )
      issue('connections must be a list of node ids');
    if (raw.kind === 'origin') {
      if (!includes(classIds, raw.origin))
        issue('origin nodes must name a class');
    } else if (raw.origin !== undefined)
      issue('only origin nodes may set a class origin');
    if (
      raw.masteryGroup !== undefined &&
      (!isNonEmptyString(raw.masteryGroup) || raw.kind === 'origin')
    )
      issue('mastery group must be non-empty and not on an origin');
    if (raw.placeholder !== undefined && typeof raw.placeholder !== 'boolean')
      issue('placeholder must be true or false');
    if (!Array.isArray(raw.effects)) issue('effects must be a list');
    else
      raw.effects.forEach((effect, n) =>
        validateEffect(effect, `effect ${n + 1}`, context.skillIds, issue),
      );
  }
  if (issues.length) return issues;

  const tree = data as unknown as TreeData;
  const index = indexTree(tree);
  for (const node of tree.nodes) {
    const seen = new Set<string>();
    for (const other of node.connections) {
      const target = node.id;
      if (other === node.id)
        issues.push({ message: `${node.id}: connects to itself`, target });
      else if (seen.has(other))
        issues.push({
          message: `${node.id}: duplicate connection to ${other}`,
          target,
        });
      else if (!index.byId[other])
        issues.push({
          message: `${node.id}: references missing node ${other}`,
          target,
        });
      else if (!index.byId[other].connections.includes(node.id))
        issues.push({
          message: `${node.id} and ${other} must link both ways`,
          target,
        });
      seen.add(other);
    }
  }
  for (const classId of classIds) {
    const origins = tree.nodes.filter((node) => node.origin === classId);
    if (origins.length !== 1) {
      issues.push({
        message: `Class ${classId} needs exactly one origin node (found ${origins.length})`,
      });
      continue;
    }
    const node = origins[0];
    if (classId === 'balanced') continue;
    const radius = Math.hypot(node.position.x, node.position.y);
    const furthest = Math.max(
      ...tree.nodes
        .filter((candidate) => candidate.region === node.region)
        .map((candidate) =>
          Math.hypot(candidate.position.x, candidate.position.y),
        ),
    );
    if (radius >= furthest)
      issues.push({
        message: `${node.id}: specialist origin must sit closer to the center than the outer edge of region ${node.region}`,
        target: node.id,
      });
  }
  if (issues.length) return issues;

  const start = index.originByClass.balanced;
  const seen = new Set<string>([start]);
  const pending = [start];
  while (pending.length) {
    const id = pending.shift()!;
    for (const next of index.byId[id].connections)
      if (!seen.has(next)) {
        seen.add(next);
        pending.push(next);
      }
  }
  for (const node of tree.nodes)
    if (!seen.has(node.id))
      issues.push({
        message: `${node.id}: not connected to the Wanderer origin`,
        target: node.id,
      });
  return issues;
}

export function validateSkillData(
  data: unknown,
  context: { expectedIds?: readonly string[] } = {},
): ContentIssue[] {
  if (!isObject(data))
    return [{ message: 'Skill data must be an object keyed by skill id' }];
  const issues: ContentIssue[] = [];
  const ids = Object.keys(data);
  if (context.expectedIds) {
    const expected = new Set(context.expectedIds);
    for (const id of ids)
      if (!expected.has(id))
        issues.push({
          message: `${id}: skills cannot be added or renamed in data alone; game code references skill ids`,
          target: id,
        });
    for (const id of expected)
      if (!Object.hasOwn(data, id))
        issues.push({ message: `${id}: skill is missing`, target: id });
  }
  for (const [id, raw] of Object.entries(data)) {
    const issue = (message: string) =>
      issues.push({ message: `${id}: ${message}`, target: id });
    if (!ID_PATTERN.test(id)) issue('id must use letters, digits, - or _');
    if (!isObject(raw)) {
      issue('must be an object');
      continue;
    }
    if (!isNonEmptyString(raw.name)) issue('name is required');
    if (typeof raw.icon !== 'string') issue('icon must be text');
    if (typeof raw.description !== 'string') issue('description must be text');
    for (const field of ['cost', 'hits', 'power'] as const)
      if (!isFiniteNumber(raw[field]) || (raw[field] as number) < 0)
        issue(`${field} must be a number of at least 0`);
    if (
      !Number.isInteger(raw.level) ||
      (raw.level as number) < 1 ||
      (raw.level as number) > 99
    )
      issue('level must be an integer from 1 to 99');
    if (!Number.isInteger(raw.hits)) issue('hits must be a whole number');
    if (!includes(skillKinds, raw.kind)) issue('unknown kind');
    if (!includes(skillTargets, raw.target)) issue('unknown target');
    if (raw.effect !== undefined && !includes(skillEffects, raw.effect))
      issue('unknown effect');
    if (
      raw.lifeCost !== undefined &&
      (raw.effect !== 'burningMeridian' ||
        !Number.isInteger(raw.lifeCost) ||
        (raw.lifeCost as number) < 1)
    )
      issue('Life cost is a positive whole number for Burning Meridian');
    if (
      raw.effect === 'burningMeridian' &&
      (raw.kind !== 'support' ||
        raw.target !== 'self' ||
        raw.hits !== 0 ||
        raw.lifeCost === undefined ||
        !Number.isInteger(raw.power) ||
        (raw.power as number) <= 0)
    )
      issue('Burning Meridian needs a Life cost and positive flat Qi recovery');
    if (
      raw.effect === 'borrowedForce' &&
      (raw.kind !== 'support' || raw.target !== 'single' || raw.hits !== 0)
    )
      issue(
        'Borrowed Force must be a support technique that selects one enemy',
      );
    if (
      raw.uses !== undefined &&
      (!Number.isInteger(raw.uses) || (raw.uses as number) < 1)
    )
      issue('uses must be a whole number of at least 1');
    if (
      raw.percent !== undefined &&
      (!isFiniteNumber(raw.percent) || raw.percent < 0)
    )
      issue('percent must be a number of at least 0');
    if (
      (raw.effect === 'avenger' ||
        raw.effect === 'enemyLife' ||
        raw.effect === 'attackScale' ||
        raw.effect === 'finisher') &&
      raw.percent === undefined
    )
      issue(`${raw.effect} skills need a percent`);
    if (raw.noCrit !== undefined && typeof raw.noCrit !== 'boolean')
      issue('noCrit must be true or false');
    if (
      raw.turns !== undefined &&
      (!Number.isInteger(raw.turns) || (raw.turns as number) < 1)
    )
      issue('turns must be a whole number of at least 1');
    if (
      raw.cooldown !== undefined &&
      (!Number.isInteger(raw.cooldown) || (raw.cooldown as number) < 1)
    )
      issue('cooldown must be a whole number of at least 1');
  }
  return issues;
}

/** Stable short hash used to detect saves made against different content. */
export function contentHash(...parts: unknown[]) {
  let hash = 0x811c9dc5;
  const text = JSON.stringify(parts);
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/** The columns every row of each `data/items.js` section must have, in order. */
export const itemColumns = {
  weapons: [
    'name',
    'price',
    'strength',
    'physical',
    'qi',
    'physicalScaling',
    'qiScaling',
    'shieldBreak',
  ],
  shields: [
    'name',
    'price',
    'strength',
    'shield',
    'physicalDefense',
    'qiResistance',
    'maxLife',
    'maxMana',
    'speed',
  ],
  armour: [
    'name',
    'price',
    'strength',
    'physicalDefense',
    'qiResistance',
    'maxLife',
    'maxMana',
    'speed',
  ],
  headGear: [
    'name',
    'price',
    'strength',
    'physicalDefense',
    'qiResistance',
    'maxLife',
    'maxMana',
    'speed',
  ],
  draughts: ['name', 'price', 'charges', 'life', 'mana', 'effect'],
  food: ['name', 'price', 'energy', 'life', 'mana'],
} as const;
export const potionEffects = [
  'vicious',
  'ward',
  'cleanse',
  'accelerate',
  'fire',
] as const;
/** Equipment sections: their ids share one namespace and can be stocked. */
const gearSections = ['weapons', 'shields', 'armour', 'headGear'] as const;

/**
 * Checks `data/items.js`: every row has exactly its section's columns, names
 * are text, numbers are whole and not negative, scaling comes in steps of 10,
 * draught effects are known, gear ids are unique across sections, and every
 * shop stocks known gear once.
 */
export function validateItemData(data: unknown): ContentIssue[] {
  if (!isObject(data)) return [{ message: 'Item data must be an object' }];
  const issues: ContentIssue[] = [];
  const gearIds = new Set<string>();
  for (const [section, columns] of Object.entries(itemColumns)) {
    const rows = data[section];
    if (!isObject(rows)) {
      issues.push({ message: `${section}: missing` });
      continue;
    }
    for (const [id, row] of Object.entries(rows)) {
      const where = `${section}.${id}`;
      if (!isObject(row)) {
        issues.push({ message: `${where}: must be an object`, target: id });
        continue;
      }
      const keys = Object.keys(row);
      for (const c of columns)
        if (!keys.includes(c))
          issues.push({ message: `${where}: missing ${c}`, target: id });
      for (const k of keys)
        if (!(columns as readonly string[]).includes(k))
          issues.push({ message: `${where}: unknown field ${k}`, target: id });
      for (const c of columns) {
        const v = row[c];
        if (c === 'name') {
          if (typeof v !== 'string' || !v.trim())
            issues.push({ message: `${where}: name must be text`, target: id });
        } else if (c === 'effect') {
          if (v !== null && !potionEffects.includes(v as never))
            issues.push({ message: `${where}: unknown effect`, target: id });
        } else if (!Number.isInteger(v) || (v as number) < 0)
          issues.push({
            message: `${where}: ${c} must be a whole number, 0 or more`,
            target: id,
          });
        else if (/Scaling$/.test(c) && (v as number) % 10)
          issues.push({
            message: `${where}: ${c} must be a multiple of 10`,
            target: id,
          });
      }
      if ((gearSections as readonly string[]).includes(section)) {
        if (gearIds.has(id))
          issues.push({ message: `${id}: used in two sections`, target: id });
        gearIds.add(id);
      }
    }
  }
  const shops = data.shops;
  if (!isObject(shops)) issues.push({ message: 'shops: missing' });
  else
    for (const [seller, stock] of Object.entries(shops)) {
      if (!Array.isArray(stock)) {
        issues.push({ message: `shops.${seller}: must be a list` });
        continue;
      }
      if (new Set(stock).size !== stock.length)
        issues.push({ message: `shops.${seller}: an item is listed twice` });
      for (const id of stock)
        if (!gearIds.has(id))
          issues.push({ message: `shops.${seller}: unknown item ${id}` });
    }
  return issues;
}

/** The keys each `data/balance.js` section must have. */
export const balanceKeys = {
  leveling: [
    'expPerLevel',
    'lifePerLevel',
    'qiPerLevel',
    'milestoneLevels',
    'statsPerMilestone',
    'skillPointsPerLevel',
    'skillPointsPerMilestone',
    'baseEnergy',
    'energyPerLevel',
  ],
  combat: [
    'critBasePercent',
    'critPercentPerSpeed',
    'critCapPercent',
    'critMultiplier',
    'burnPercent',
    'weakenPercent',
    'vulnerablePercent',
    'statusTurns',
    'basicAttackQiGain',
    'qiOvercharge',
  ],
  draughtEffects: [
    'viciousMultiplier',
    'wardPercent',
    'wardAttacks',
    'fieryDamage',
    'fieryBurnTurns',
    'cleanseTurns',
  ],
  economy: [
    'entryEnergy',
    'stageExpPerLevel',
    'stageGoldBase',
    'stageGoldPerLevel',
    'sellPercent',
    'fullRecoveryPrice',
    'teaPrice',
    'teaBonus',
    'teaQiBonus',
    'errandFromSeals',
    'errandReward',
    'deliveryPay',
  ],
  movement: ['woundedPacePercent'],
} as const;

/**
 * Checks `data/balance.js`: each section has exactly its keys, every value is
 * a number 0 or more, percentages are at most 100, and a milestone is at least
 * one level apart.
 */
export function validateBalanceData(data: unknown): ContentIssue[] {
  if (!isObject(data)) return [{ message: 'Balance data must be an object' }];
  const issues: ContentIssue[] = [];
  for (const [section, keys] of Object.entries(balanceKeys)) {
    const values = data[section];
    if (!isObject(values)) {
      issues.push({ message: `${section}: missing` });
      continue;
    }
    for (const k of Object.keys(values))
      if (!(keys as readonly string[]).includes(k))
        issues.push({ message: `${section}: unknown key ${k}` });
    for (const k of keys) {
      const v = values[k];
      if (!isFiniteNumber(v) || v < 0)
        issues.push({
          message: `${section}.${k}: must be a number, 0 or more`,
        });
      else if (/Percent$/.test(k) && v > 100)
        issues.push({ message: `${section}.${k}: must be at most 100` });
    }
  }
  const leveling = data.leveling;
  if (isObject(leveling) && isFiniteNumber(leveling.milestoneLevels))
    if (leveling.milestoneLevels < 1)
      issues.push({ message: 'leveling.milestoneLevels: must be at least 1' });
  return issues;
}

/** The stats every enemy version in `data/enemies.js` has. */
export const enemyStatKeys = [
  'life',
  'qi',
  'speed',
  'damage',
  'physicalDefense',
  'qiResistance',
  'shield',
] as const;

/**
 * Checks `data/enemies.js`: every known type (`typeIds`) listed has a normal
 * version and an elite one or `null`, each with exactly the stat keys as whole
 * numbers 0 or more (Life at least 1); every stage names known types, and
 * `elite:` only for types that have an elite version.
 */
export function validateEnemyData(
  data: unknown,
  typeIds: readonly string[],
): ContentIssue[] {
  if (!isObject(data)) return [{ message: 'Enemy data must be an object' }];
  const issues: ContentIssue[] = [];
  const enemies = data.enemies,
    stages = data.stages;
  if (!isObject(enemies)) return [{ message: 'enemies: missing' }];
  const checkStats = (where: string, v: unknown) => {
    if (!isObject(v)) {
      issues.push({ message: `${where}: must be an object` });
      return;
    }
    for (const k of Object.keys(v))
      if (!(enemyStatKeys as readonly string[]).includes(k))
        issues.push({ message: `${where}: unknown stat ${k}` });
    for (const k of enemyStatKeys)
      if (!Number.isInteger(v[k]) || (v[k] as number) < (k === 'life' ? 1 : 0))
        issues.push({
          message: `${where}.${k}: must be a whole number, ${k === 'life' ? 1 : 0} or more`,
        });
  };
  for (const [id, entry] of Object.entries(enemies)) {
    if (!typeIds.includes(id)) issues.push({ message: `${id}: unknown type` });
    if (!isObject(entry)) {
      issues.push({ message: `${id}: must be an object` });
      continue;
    }
    for (const k of Object.keys(entry))
      if (k !== 'normal' && k !== 'elite')
        issues.push({ message: `${id}: unknown field ${k}` });
    checkStats(`${id}.normal`, entry.normal);
    if (entry.elite !== null) checkStats(`${id}.elite`, entry.elite);
  }
  // The hand-made fights' named fighters, and who each fight sends.
  const fighters = data.trainingFighters,
    fights = data.trainingFights;
  if (!isObject(fighters))
    issues.push({ message: 'trainingFighters: missing' });
  else
    for (const [id, f] of Object.entries(fighters)) {
      if (!isObject(f)) {
        issues.push({ message: `trainingFighters.${id}: must be an object` });
        continue;
      }
      const { name, type, ...stats } = f;
      if (typeof name !== 'string' || !name.trim())
        issues.push({ message: `trainingFighters.${id}: name must be text` });
      if (typeof type !== 'string' || !typeIds.includes(type))
        issues.push({ message: `trainingFighters.${id}: unknown type` });
      checkStats(`trainingFighters.${id}`, stats);
    }
  if (!isObject(fights)) issues.push({ message: 'trainingFights: missing' });
  else
    for (const [id, list] of Object.entries(fights))
      if (
        !Array.isArray(list) ||
        !list.length ||
        list.some((f) => !isObject(fighters) || !Object.hasOwn(fighters, f))
      )
        issues.push({
          message: `trainingFights.${id}: must list known fighters`,
        });
  if (!isObject(stages)) issues.push({ message: 'stages: missing' });
  else
    for (const [portal, list] of Object.entries(stages)) {
      if (!Array.isArray(list)) {
        issues.push({ message: `stages.${portal}: must be a list` });
        continue;
      }
      list.forEach((stage, i) => {
        const where = `stages.${portal}[${i + 1}]`;
        if (!Array.isArray(stage) || !stage.length) {
          issues.push({ message: `${where}: must list at least one enemy` });
          return;
        }
        for (const e of stage) {
          const elite = typeof e === 'string' && e.startsWith('elite:'),
            id = typeof e === 'string' ? e.replace(/^elite:/, '') : '',
            entry = enemies[id];
          if (!isObject(entry))
            issues.push({ message: `${where}: unknown enemy ${String(e)}` });
          else if (elite && entry.elite === null)
            issues.push({ message: `${where}: ${id} has no elite version` });
        }
      });
    }
  return issues;
}
