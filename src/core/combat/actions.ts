import { classes, type CombatAction, type Skill } from '../../content/phase2';
import { effectiveSpeed, heldWeapon, skillRank } from '../progression';
import { applyTreeStat, treeModifiers } from '../tree/effects';
import type { Player } from '../types';

export const BASIC_ATTACK_QI_GAIN = 10;
/** Share of max Life Burn takes at the end of each of the burned fighter's turns. */
export const BURN_SHARE = 0.06;
/** Damage a Weakened fighter still deals: 25% less. */
export const WEAKEN_FACTOR = 0.75;

export const basicAttack: Skill = {
  name: 'Attack',
  icon: 'A',
  cost: 0,
  level: 1,
  requires: [],
  kind: 'physical',
  target: 'single',
  hits: 1,
  power: 7,
  description: '',
};

/** Shared by action previews and resolution so displayed base power cannot drift. */
export function calculateActionPower(
  player: Player,
  skill: Skill,
  id: CombatAction,
  rank: number,
  manaBeforeCost: number,
  target?: { life: number },
) {
  if (skill.kind === 'support' || skill.kind === 'passive') return 0;
  const characterClass = classes[player.classId ?? 'balanced'],
    tree = treeModifiers(player.tree),
    weapon = heldWeapon(player),
    qi = skill.kind === 'magic';
  let power =
    skill.power +
    rank * 3 +
    // The weapon's flat damage for this kind of attack.
    (qi ? weapon.qi : weapon.physical) +
    (skill.kind === 'magic'
      ? characterClass.magic +
        skillRank(player, 'energyField') * 7 +
        applyTreeStat(tree, 'qiPower', 0)
      : player.strength * 0.6 +
        characterClass.physical +
        skillRank(player, 'innerStrength') * 5 +
        applyTreeStat(tree, 'physicalPower', 0));
  if (id === 'speedStrike')
    power += effectiveSpeed(player) - player.strength * 0.6;
  // Percentage effects replace normal scaling; `percent` comes from skill data and tree modifiers.
  const percent = (skill.percent ?? 0) / 100;
  if (skill.effect === 'avenger')
    power = (player.maxLife - player.life) * percent;
  if (skill.effect === 'enemyLife') power = (target?.life ?? 0) * percent;
  if (skill.effect === 'manaBomb')
    power = manaBeforeCost * (0.55 + 0.08 * rank);
  // Then the weapon's scaling: a % bonus on the attack's total damage.
  return power * (1 + (qi ? weapon.qiScaling : weapon.physicalScaling) / 100);
}
