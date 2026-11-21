import type { LevelUpSummary, EncounterResult } from '../../core/types';
import { rewardDetails } from './encounterSummary';
import { icon, type IconKind } from '../icons';
import { button } from './controls';

export function levelUpPopup(
  summary: LevelUpSummary,
  result?: EncounterResult | null,
) {
  const stats: [keyof LevelUpSummary['gains'], string, IconKind][] = [
    ['life', 'Max Life', 'life'],
    ['qi', 'Max Qi', 'qi'],
    ['energy', 'Max Energy', 'energy'],
    ['strength', 'Strength', 'fist'],
    ['speed', 'Speed', 'wind'],
  ];
  return `<dialog class="level-up-dialog" aria-labelledby="level-up-title" aria-describedby="level-up-description">
    <div class="level-up-emblem" aria-hidden="true">${icon('rank')}<span class="level-up-spark spark-left">${icon('burst')}</span><span class="level-up-spark spark-right">${icon('burst')}</span></div>
    <h2 id="level-up-title">Level up</h2>
    <p class="level-up-levels"><span>Lv ${summary.previousLevel}</span><strong aria-label="to">→</strong><span>Lv ${summary.level}</span></p>
    <p class="level-up-exp">+${summary.xp} EXP collected</p>
    ${result ? rewardDetails(result, false) : ''}
    <p class="level-up-points">${icon('tree')}<strong>+${summary.skillPoints} Skill Point${summary.skillPoints === 1 ? '' : 's'}</strong></p>
    <div class="level-up-gains">${stats
      .filter(([key]) => summary.gains[key] > 0)
      .map(
        ([key, name, art]) =>
          `<div>${icon(art)}<strong>+${summary.gains[key]}</strong><span>${name}</span></div>`,
      )
      .join('')}</div>
    <p id="level-up-description">Life, Qi and Energy restored.<br>Open the skill tree to unlock techniques and improve your stats.</p>
    <div class="level-up-actions">${button('Continue', 'level-up-continue')}${button('Skill Tree', 'level-up-skills')}</div>
  </dialog>`;
}
