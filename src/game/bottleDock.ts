import { potions } from '../content/catalog';
import { slottedBottle } from '../core/session';
import type { Player } from '../core/types';
import { sprite } from './ui/atlas';

/** Read-only preparation status; drinking remains a combat action. */
export function bottleDock(player: Player) {
  return `<div class="potions bottle-dock" aria-label="Equipped potions">${[
    0, 1,
  ]
    .map((slot) => {
      const bottle = slottedBottle(player, slot);
      const def = bottle ? potions[bottle.type] : null;
      const color =
        bottle?.type === 'mana'
          ? '#86cddb'
          : bottle?.type === 'hybrid'
            ? '#b494d5'
            : bottle?.type === 'fortify'
              ? '#d9b35a'
              : '#cc6860';
      const art = !bottle
        ? 'empty'
        : bottle.type === 'mana'
          ? 'qi'
          : bottle.type === 'hybrid'
            ? 'hybrid'
            : bottle.type === 'fortify'
              ? 'fortify'
              : 'life';
      return `<div class="bottle-slot ${!bottle || !bottle.charges ? 'depleted' : ''}" style="--bottle-color:${color}" role="img" tabindex="0" aria-label="Slot ${slot + 1}: ${def?.name ?? 'Empty'}${bottle && def ? `, ${bottle.charges} of ${def.charges} charges` : ''}" title="${def ? `${def.name}: ${def.life} Life, ${def.mana} Qi${def.guard ? ', guard buff' : ''}. Used in combat; refill at the tonic station.` : 'Equip a bottle at the potion seller.'}">${sprite(`potion-${art}`, 'potion-sprite')}${def ? `<span class="charge-pips" aria-hidden="true">${Array.from({ length: def.charges }, (_, i) => sprite(`pip-${i < bottle!.charges ? art : 'empty'}`, i < bottle!.charges ? 'filled' : '')).join('')}</span>` : '<span class="empty-slot">Empty</span>'}</div>`;
    })
    .join('')}</div>`;
}
