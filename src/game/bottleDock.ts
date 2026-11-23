import { potions, type PotionId } from '../content/catalog';
import { potionDescription, slottedBottle } from '../core/session';
import type { Player } from '../core/types';
import { sprite } from './ui/atlas';
import { potionFrames, potionPips } from './icons';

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

/** Read-only preparation status; drinking remains a combat action. */
export function bottleDock(player: Player) {
  return `<div class="potions bottle-dock" aria-label="Equipped potions">${[
    0, 1,
  ]
    .map((slot) => {
      const bottle = slottedBottle(player, slot);
      const def = bottle ? potions[bottle.type] : null;
      const color = bottle ? bottleColors[bottle.type] : '#cc6860';
      const art = bottle ? potionPips[bottle.type] : 'empty';
      return `<div class="bottle-slot ${!bottle || !bottle.charges ? 'depleted' : ''}" style="--bottle-color:${color}" role="img" tabindex="0" aria-label="Slot ${slot + 1}: ${def?.name ?? 'Empty'}${bottle && def ? `, ${bottle.charges} of ${def.charges} charges` : ''}" title="${def && bottle ? `${def.name}: ${potionDescription(bottle.type)}. Bottles refill after gate fights, not training.` : 'Equip a bottle at the potion seller.'}">${sprite(bottle ? potionFrames[bottle.type] : 'potion-empty', 'potion-sprite')}${def ? `<span class="charge-pips" aria-hidden="true">${Array.from({ length: def.charges }, (_, i) => sprite(`pip-${i < bottle!.charges ? art : 'empty'}`, i < bottle!.charges ? 'filled' : '')).join('')}</span>` : '<span class="empty-slot">Empty</span>'}</div>`;
    })
    .join('')}</div>`;
}
