import {
  icon,
  skillIcons,
  weaponIcon,
  weaponFrames,
  type IconKind,
} from '../icons';
import { sprite } from './atlas';
import { gatePreview, type Danger, type FoeStyle } from '../../core/preview';
import type { EncounterDefinition } from '../../content/phase2';

import {
  rooms,
  portals,
  type RoomId,
  type PortalId,
} from '../../content/world';
import { travelReason, shopStock } from '../../core/world';
import {
  theme,
  weapons,
  potions,
  type PotionId,
  foods,
  type FoodId,
} from '../../content/catalog';
import {
  classes,
  skills,
  activeSkills,
  passiveSkills,
  skillIds,
  encounters,
  type StatChoice,
} from '../../content/phase2';
import {
  actionInfo,
  entryReason,
  slottedBottle,
  potionDescription,
  eatReason,
} from '../../core/session';
import {
  learnReason,
  freeSkillPoints,
  respecPreview,
} from '../../core/progression';
import { treeScreen } from '../treeScreen';
import { button } from './controls';
import type { Session } from '../../core/session';

export type Menu =
  | 'equipment'
  | 'skills'
  | 'shop'
  | 'food'
  | 'progression'
  | 'encounters'
  | 'vendor'
  | 'library'
  | 'map'
  | 'journal'
  | 'dialogue'
  | 'ranks'
  | null;
export interface MenuView {
  session: Session;
  menu: Menu;
  respecOpen: boolean;
  treeSelected: string | null;
}
/** Map grid cells [column, row]; must match `.map-room[data-room]` in style.css. */
const mapCells: Record<RoomId, [number, number]> = {
  rift: [1, 1],
  training: [3, 1],
  riftEntry: [1, 2],
  statue: [2, 2],
  monster: [3, 2],
  library: [1, 3],
  advanced: [2, 3],
  upstairs: [3, 3],
  human: [1, 4],
  potions: [2, 4],
  merchant: [3, 4],
  entry: [2, 5],
  ending: [2, 6],
};
/** The contents of whichever menu panel is open. */
const dangerWord: Record<Danger, string> = {
  easy: 'Easy',
  fair: 'Fair',
  hard: 'Hard',
  deadly: 'Deadly',
};
/** One token per opponent, marked with its fighting style. */
const foeStyle: Record<FoeStyle, [IconKind, string]> = {
  striker: ['blade', 'Brawler'],
  caster: ['qi', 'Qi user'],
  healer: ['mend', 'Mender'],
  ward: ['ward', 'Guardian'],
};
/**
 * A stage in the encounter list: a vague read of what to expect (danger for
 * your level, who you will face, anything that stands out) and the reward.
 */
function gateOffer(view: MenuView, id: string, d: EncounterDefinition) {
  const look = gatePreview(id, view.session.player.level),
    why = entryReason(view.session, id);
  const foes = look.foes
    .map((style) => {
      const [kind, word] = foeStyle[style];
      return `<span class="foe foe-${style}" role="img" aria-label="${word}" title="${word}">${icon(kind)}</span>`;
    })
    .join('');
  const reward = d.training
    ? `${icon('energy', 'Energy ')}${d.training.cost} per hit · ${d.training.xp} EXP per hit, double once its shield breaks`
    : `${icon('energy', 'Energy ')}10 to enter · ${d.xp} EXP · ${icon('gold', 'Gold ')}${d.gold}`;
  return `<div class="potion-offer gate-offer"><div class="gate-head"><strong>${d.name}</strong>${d.training ? '' : `<span class="danger danger-${look.danger}">${dangerWord[look.danger]}</span>`}</div><div class="gate-foes" aria-label="Opponents">${foes}${look.warnings.map((w) => `<span class="gate-warn">${w}</span>`).join('')}</div><p class="gate-reward">${reward}</p>${button('Enter ' + d.name, 'fight', id, !!why)}${why ? `<small>${why}</small>` : ''}</div>`;
}
export function menuMarkup(view: MenuView): string {
  const p = view.session.player,
    w = view.session.world;
  if (view.menu === 'vendor')
    return `<h2>Equipment shop</h2>${(shopStock[w.room] ?? []).map((id) => `<div class="potion-offer"><strong class="offer-heading">${weaponIcon(id)}${theme.weapons[id]}</strong><p>+${weapons[id].damage} damage · Requires ${weapons[id].strength} Strength · ${weapons[id].price} gold<br>Equipped: +${weapons[p.weapon].damage} damage</p>${button(p.inventory.includes(id) ? 'Owned' : 'Buy ' + theme.weapons[id], 'buy-weapon', id, p.inventory.includes(id) || p.gold < weapons[id].price, weaponFrames[id])}</div>`).join('')}${button('Close shop', 'vendor')}`;
  if (view.menu === 'library')
    return `<h2>Library</h2><p>Break all twenty Human Gateway seals to open the way out of the temple.</p><p>Faster fighters act first and land more critical hits. Shields soak up damage until they break.</p>${button(w.delivery ? 'Deliver parcel · 35 gold' : 'No parcel to deliver', 'delivery', '', !w.delivery)}${button('Close library', 'library')}`;
  if (view.menu === 'dialogue')
    return `<h2>${rooms[w.room].name}</h2><p>${w.room === 'statue' || w.room === 'riftEntry' ? '“Break all twenty Human Gateway seals, and we’ll open the Rift.”' : w.room === 'upstairs' ? '“Want to rethink your build? I can refund your stats and skills.”' : w.room === 'merchant' ? '“Take this parcel to the Library and there’s 35 gold in it for you.”' : '“Rest whenever you need. The map shows every room.”'}</p>${button('Close dialogue', 'dialogue')}`;
  if (view.menu === 'journal')
    return `<h2>Journey</h2>${Object.entries(portals)
      .map(
        ([id, d]) =>
          `<p>${d.name}: ${w.cleared[id as PortalId]}/${d.count}</p>`,
      )
      .join('')}<p>${
      w.cleared.human === 20
        ? 'The seals are broken. The way out is below the Entry.'
        : w.cleared.human === 0
          ? 'Twenty seals bar the way out. Begin at the Human Gateway.'
          : `${w.cleared.human} seal${w.cleared.human === 1 ? '' : 's'} broken. ${20 - w.cleared.human} remain${20 - w.cleared.human === 1 ? 's' : ''}.`
    }</p>${w.delivery ? '<p>You are carrying a parcel for the Library.</p>' : ''}${w.deliveries ? `<p>Parcels delivered: ${w.deliveries}</p>` : ''}${w.endingSeen ? '<p>The Monster Portal and the Rift still stand.</p>' : ''}${button('Close journal', 'journal')}`;
  if (view.menu === 'map') {
    const here = w.room,
      exits = Object.values(rooms[here].exits) as RoomId[],
      locked = (id: RoomId) =>
        (id === 'rift' || id === 'ending') && w.cleared.human < 20;
    const seen = new Set<string>(),
      lines = (Object.keys(rooms) as RoomId[])
        .flatMap((a) =>
          (Object.values(rooms[a].exits) as RoomId[]).map((b) => [a, b]),
        )
        .filter(([a, b]) => {
          const key = [a, b].sort().join();
          return !seen.has(key) && !!seen.add(key);
        })
        .map(([a, b]) => {
          const [ax, ay] = mapCells[a as RoomId],
            [bx, by] = mapCells[b as RoomId];
          return `<line x1="${ax - 0.5}" y1="${ay - 0.5}" x2="${bx - 0.5}" y2="${by - 0.5}" class="${locked(a as RoomId) || locked(b as RoomId) ? 'locked' : ''}${exits.includes(b as RoomId) && a === here ? ' near' : exits.includes(a as RoomId) && b === here ? ' near' : ''}" vector-effect="non-scaling-stroke"/>`;
        })
        .join('');
    return `<h2>Temple map</h2><p class="muted">Select a neighbouring room to travel there.</p><div class="temple-map"><svg viewBox="0 0 3 6" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${(
      Object.keys(rooms) as RoomId[]
    )
      .map((id) => {
        const name = rooms[id].name;
        if (id === here)
          return `<div class="map-room here" data-room="${id}"><strong>${name}</strong><small>You are here</small></div>`;
        if (exits.includes(id)) {
          const why = travelReason(view.session, id);
          return `<button class="map-room" data-room="${id}" data-command="travel" data-value="${id}" aria-label="Go to ${name}" ${why ? 'disabled' : ''}><strong>${name}</strong>${why ? `<small>${why}</small>` : ''}</button>`;
        }
        return `<div class="map-room" data-room="${id}"><strong>${name}</strong></div>`;
      })
      .join('')}</div>${button('Close map', 'map')}`;
  }
  if (view.menu === 'equipment')
    return `<h2>Equipment</h2><p class="equipped-summary">${weaponIcon(p.weapon)}<span>Strength ${p.strength}<br>Equipped: ${theme.weapons[p.weapon]}</span></p><div class="controls equipment-items">${p.inventory.map((id) => button(`${theme.weapons[id]} · +${weapons[id].damage} damage${id === p.weapon ? ' · Equipped' : ''}`, 'equip', id, id === p.weapon, weaponFrames[id])).join('')}${button(p.shieldEquipped ? 'Unequip buckler' : 'Equip buckler', 'shield', '', p.strength < 15, 'equipment-buckler')}</div><p>Buckler: ${20 + p.level * 3} shield at the start of each fight. Needs 15 Strength.</p>${button('Close equipment', 'equipment')}`;
  if (view.menu === 'skills') return treeScreen(p, view.treeSelected);
  if (view.menu === 'ranks')
    return `<h2>Technique ranks</h2><p>${freeSkillPoints(p)} Skill Points, shared with the skill tree · Class starter is free; maximum rank 10.</p>${button('Back to skill tree', 'skills')}${[
      ...activeSkills,
      ...passiveSkills,
    ]
      .map((id) => {
        const d = skills[id],
          reason = learnReason(p, id);
        return `<div class="potion-offer"><strong class="offer-heading">${icon(skillIcons[id])}${d.name} · ${p.ranks[id] ?? 0}/10${d.kind === 'passive' ? ' · Passive' : ''}</strong><p>${actionInfo(view.session, id).detail} ${actionInfo(view.session, id).requirements ?? ''}</p>${button('Learn ' + d.name, 'learn', id, !!reason)}<small>${reason ?? 'Spend 1 Skill Point'}</small></div>`;
      })
      .join('')}${button('Close technique ranks', 'ranks')}`;
  if (view.menu === 'progression') {
    const c = classes[p.classId ?? 'balanced'],
      v = respecPreview(p);
    const unspent = p.level - 1 - p.choices.length,
      stats = (['strength', 'speed', 'life', 'mana'] as StatChoice[]).map(
        (id) =>
          [
            id,
            id === 'mana' ? 'Qi' : id[0].toUpperCase() + id.slice(1),
            id === 'life' ? p.maxLife : id === 'mana' ? p.maxMana : p[id],
          ] as const,
      );
    const upstairs = view.session.world.room === 'upstairs';
    // Choices as buttons while some wait; otherwise just the numbers.
    return `<h2>Character</h2>${
      unspent
        ? `<p>${unspent} stat choice${unspent === 1 ? '' : 's'} to make</p><div class="stat-choices">${stats
            .map(
              ([id, name, current]) =>
                `<button data-command="stat" data-value="${id}" aria-label="Increase ${name.toLowerCase()}">${name} ${current} → ${current + c.growth[id]}</button>`,
            )
            .join('')}</div>`
        : `<p class="stat-list">${stats.map(([, name, current]) => `<span>${name} ${current}</span>`).join('')}</p>`
    }${upstairs ? `<hr><h3>Mentor: respec</h3>${button('Preview respec', 'respec-preview')}` : ''}${
      upstairs && view.respecOpen
        ? `<p>Cost ${v.price} gold (you have ${p.gold}). Class and level stay unchanged.<br>Strength ${p.strength} → ${v.strength}<br>Speed ${p.speed} → ${v.speed}<br>Max Life ${p.maxLife} → ${v.maxLife}<br>Max Qi ${p.maxMana} → ${v.maxMana}<br>Refund ${v.statPoints} stat choices and ${v.skillPoints} Skill Points. All skills reset to the class starter at rank 1, and ${v.treeNodes} tree node${v.treeNodes === 1 ? '' : 's'} are refunded. Current Life/Qi are clamped, not refilled.${v.unequip ? ' Weapon will be unequipped.' : ''}${p.shieldEquipped && v.strength < 15 ? ' Buckler will be unequipped.' : ''}</p><ul>${skillIds
            .filter((id) => p.ranks[id])
            .map(
              (id) =>
                `<li>${skills[id].name}: ${p.ranks[id]} → ${id === c.starter ? 1 : 0}</li>`,
            )
            .join(
              '',
            )}</ul>${button('Confirm respec', 'respec-confirm', '', p.gold < v.price || (!p.choices.length && freeSkillPoints(p) === v.skillPoints))}${button('Cancel respec', 'respec-preview')}`
        : ''
    }${button('Close character', 'progression')}`;
  }
  if (view.menu === 'encounters') {
    const training = w.room === 'training',
      portal = w.room as PortalId,
      cleared = training ? 0 : w.cleared[portal],
      stage = (id: string) => Number(id.split('-')[1]);
    // The next stage, then cleared stages where replays are allowed.
    const shown = Object.entries(encounters)
      .filter(([id]) =>
        training
          ? !!encounters[id].training
          : id.startsWith(w.room + '-') &&
            (stage(id) === cleared + 1 ||
              (portal !== 'human' && stage(id) <= cleared)),
      )
      .sort(([a], [b]) =>
        training
          ? 0
          : (stage(a) === cleared + 1 ? -1 : 0) -
            (stage(b) === cleared + 1 ? -1 : 0),
      );
    return `<h2>${training ? 'Training' : portals[portal].name}</h2>${training ? '' : `<p class="muted">Cleared ${cleared}/${portals[portal].count}${portal !== 'human' && cleared ? ' · cleared stages can be replayed' : ''}</p>`}${shown.length ? '' : '<p>Every stage is cleared.</p>'}${shown
      .map(([id, d]) => gateOffer(view, id, d))
      .join('')}${button('Close encounters', 'encounters')}`;
  }
  if (view.menu === 'food')
    return `<h2>Food seller</h2><p>Eaten on the spot. Mostly restores Energy, with a little Life and Qi. You have ${p.gold} gold.</p>${(
      Object.entries(foods) as [FoodId, (typeof foods)[FoodId]][]
    )
      .map(([id, f]) => {
        const why = eatReason(view.session, id);
        return `<div class="potion-offer food-offer"><strong class="offer-heading">${icon('food')}${f.name} · ${f.price} gold</strong><p>+${f.energy} Energy · +${f.life} Life · +${f.mana} Qi</p>${button('Eat ' + f.name, 'eat', id, !!why)}<small>${why ?? ''}</small></div>`;
      })
      .join('')}${button('Close food seller', 'food')}`;
  return `<h2>Potion seller</h2><p>You can carry two bottles. Refill them at the tonic station.</p><p>${[
    0, 1,
  ]
    .map((i) => {
      const b = slottedBottle(p, i);
      return `Slot ${i + 1}: ${b ? potions[b.type].name + ' ' + b.charges + '/' + potions[b.type].charges : 'Empty'}`;
    })
    .join('<br>')}</p>${(Object.keys(potions) as PotionId[])
    .map((type) => {
      const d = potions[type],
        b = p.bottles.find((v) => v.type === type);
      const art =
        type === 'mana'
          ? 'qi'
          : type === 'hybrid'
            ? 'hybrid'
            : type === 'fortify'
              ? 'fortify'
              : 'life';
      return `<div class="potion-offer"><strong class="offer-heading">${sprite(`potion-${art}`)}${d.name}</strong><p>${potionDescription(type)}<br>${d.charges} max charges · ${d.price} gold${b ? ' · Owned: ' + b.charges + ' remaining' : ''}</p>${b ? [0, 1].map((i) => button('Slot ' + (i + 1), 'slot', i + ':' + b.id, p.potionSlots.includes(b.id))).join('') : button('Buy ' + d.name, 'buy', type, p.gold < d.price)}</div>`;
    })
    .join(
      '',
    )}<div class="controls">${button('Clear slot 1', 'slot', '0:empty')}${button('Clear slot 2', 'slot', '1:empty')}${button('Close seller', 'shop')}</div>`;
}
