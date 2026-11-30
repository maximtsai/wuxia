import { classes, type CombatAction, type Skill } from '../../content/phase2';
import { effectiveSkill, effectiveSpeed, heldWeapon } from '../progression';
import { applyTreeStat, treeModifiers } from '../tree/effects';
import type { Player } from '../types';

// Tuning numbers live in `content/data/balance.js`.
export {
  BASIC_ATTACK_QI_GAIN,
  BURN_SHARE,
  STATUS_TURNS,
  VULNERABLE_FACTOR,
  WEAKEN_FACTOR,
} from '../../content/balance';

export const basicAttack: Skill = {
  name: 'Attack',
  icon: 'A',
  cost: 0,
  level: 1,
  kind: 'physical',
  target: 'single',
  hits: 1,
  power: 10,
  description: '',
};

/** Shared by action previews and resolution so displayed base power cannot drift. */
export function calculateActionPower(
  player: Player,
  skill: Skill,
  id: CombatAction,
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
    // The weapon's flat damage for this kind of attack.
    (qi ? weapon.qi : weapon.physical) +
    (skill.kind === 'magic'
      ? characterClass.magic +
        (tree.grantedSkills.has('energyField')
          ? effectiveSkill(player, 'energyField').power
          : 0) +
        applyTreeStat(tree, 'qiPower', 0)
      : player.strength * 0.6 +
        characterClass.physical +
        (tree.grantedSkills.has('innerStrength')
          ? effectiveSkill(player, 'innerStrength').power
          : 0) +
        applyTreeStat(tree, 'physicalPower', 0));
  if (id === 'speedStrike')
    power += effectiveSpeed(player) - player.strength * 0.6;
  // Percentage effects replace normal scaling; `percent` comes from skill data and tree modifiers.
  const percent = (skill.percent ?? 0) / 100;
  if (skill.effect === 'avenger')
    power = (player.maxLife - player.life) * percent;
  if (skill.effect === 'enemyLife') power = (target?.life ?? 0) * percent;
  if (skill.effect === 'manaBomb') power = (manaBeforeCost * skill.power) / 100;
  // Then the weapon's scaling: a % bonus on the attack's total damage.
  return power * (1 + (qi ? weapon.qiScaling : weapon.physicalScaling) / 100);
}
