import type { EncounterResult } from '../../core/types';
import { theme } from '../../content/catalog';
import { encounters } from '../../content/phase2';
import { weaponIcon } from '../icons';
import { button } from './controls';
import { goldAmount } from './currency';

export function rewardDetails(result: EncounterResult, includeXP = true) {
  const gains = [
    includeXP && result.xp ? `<span>+${result.xp} EXP</span>` : '',
    result.gold ? `<span>${goldAmount(result.gold, true)}</span>` : '',
    ...result.items.map(
      (id) => `<span>${weaponIcon(id)}${theme.weapons[id]}</span>`,
    ),
  ]
    .filter(Boolean)
    .join('');
  const progress = result.templeUnlocked
    ? '<p>The temple exit and Dark Rift are now open.</p>'
    : result.nextStage
      ? `<p>${encounters[result.nextStage].name} unlocked.</p>`
      : result.cleared
        ? '<p>Portal complete.</p>'
        : '';
  return gains || progress
    ? `<div class="collected-rewards">${gains ? `<div class="reward-gains">${gains}</div>` : ''}${progress}</div>`
    : '';
}

export function encounterSummary(result: EncounterResult) {
  const details = rewardDetails(result);
  return details
    ? `<aside class="return-summary glass" aria-labelledby="return-summary-title"><h2 id="return-summary-title">Rewards collected</h2>${button('Close rewards', 'dismiss-rewards')}<div role="status">${details}</div></aside>`
    : '';
}
