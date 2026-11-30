import { itemName, itemSummary, type ItemId } from '../../content/catalog';
import { itemIcon } from '../icons';
import { t } from '../../text';
import { button } from './controls';
import { escapeText } from './combatDetails';

/**
 * An item given as a reward (the Resting Swordsman's sword): its picture, what
 * it does and the choice to wear it now, over turning rays of light behind the
 * panel (its backdrop, in ink-ui.css). Shares the level-up dialog's frame,
 * focus and closing. Continue has the focus, so Enter keeps the item in the bag
 * rather than wearing it.
 */
export function giftPopup(id: ItemId, canWear: boolean) {
  const name = escapeText(itemName(id));
  return `<dialog class="level-up-dialog gift-dialog" data-close="gift-continue" data-gift="${id}" aria-labelledby="gift-title" aria-describedby="gift-summary">
    <div class="gift-art" aria-hidden="true">${itemIcon(id)}</div>
    <p class="gift-kicker">${t('gift.received')}</p>
    <h2 id="gift-title">${name}</h2>
    <p id="gift-summary">${escapeText(itemSummary(id))}.</p>
    <div class="level-up-actions">${canWear ? button('Equip', 'gift-equip', id, false, undefined, `Equip ${name}`) : ''}${button('Continue', 'gift-continue').replace('<button', '<button autofocus')}</div>
  </dialog>`;
}
