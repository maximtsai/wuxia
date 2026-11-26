import { potions, type PotionId } from '../content/catalog';
import { potionDescription, slottedBottle } from '../core/session';
import type { Player } from '../core/types';
import { sprite } from './ui/atlas';
import { potionFrames, potionPips } from './icons';
import { detailAttributes, escapeText } from './ui/combatDetails';

const bottleColors: Record<PotionId, string> = {
  vigor: '#cc6860',
  qi: '#86cddb',
  balance: '#b494d5',
  vicious: '#e0793c',
  fortify: '#d9b35a',
  cleansing: '#cfe6e2',
  acceleration: '#8fcf7e',
  fiery: '#d8432c',
};

/**
 * Shows equipped bottles and their charges. Dragging one onto the other swaps
 * the slots (`bottleDrag`).
 */
export function bottleDock(
  player: Player,
  { opensEquipment = false, disabled = false } = {},
) {
  return `<div class="potions bottle-dock" aria-label="Equipped potions">${[
    0, 1,
  ]
    .map((slot) => {
      const bottle = slottedBottle(player, slot);
      const def = bottle ? potions[bottle.type] : null;
      const color = bottle ? bottleColors[bottle.type] : '#cc6860';
      const art = bottle ? potionPips[bottle.type] : 'empty';
      const charges =
        bottle && def ? `${bottle.charges} of ${def.charges} charges` : '';
      const label = `Slot ${slot + 1}: ${def?.name ?? 'Empty'}${charges ? `, ${charges}` : ''}`;
      const effect = bottle
        ? `${potionDescription(bottle.type)}. Refills after gateway fights.`
        : 'Equip a bottle at the potion seller.';
      const tag = opensEquipment ? 'button' : 'div';
      const action = opensEquipment
        ? `type="button" data-command="equipment" data-value="bottle-${slot}" ${disabled ? 'disabled' : ''}`
        : 'role="img" tabindex="0"';
      return `<${tag} class="bottle-slot${opensEquipment ? ' hud-control' : ''}${bottle ? ' has-bottle' : ''}${!bottle || !bottle.charges ? ' depleted' : ''}" style="--bottle-color:${color}" ${action} data-slot="${slot}" data-float-detail aria-label="${escapeText(opensEquipment ? `Open Equipment. ${label}` : label)}" aria-description="${escapeText(effect)}" ${detailAttributes({ name: def?.name ?? 'Empty potion slot', effect, meta: charges ? [charges] : [] })}>${sprite(bottle ? potionFrames[bottle.type] : 'potion-empty', 'potion-sprite')}${bottle && def ? `<span class="charge-pips" aria-hidden="true">${Array.from({ length: def.charges }, (_, i) => sprite(`pip-${i < bottle.charges ? art : 'empty'}`, i < bottle.charges ? 'filled' : '')).join('')}</span>` : '<span class="empty-slot">Empty</span>'}</${tag}>`;
    })
    .join('')}</div>`;
}
