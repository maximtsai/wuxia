import {
  enemyTypes,
  type EnemyLook,
  type EnemyType,
} from '../../content/enemies';
import { alive } from '../../core/combat/state';
import { livingCycle } from '../../core/combat/turnOrder';
import type { Session } from '../../core/types';
import { sprite } from './atlas';
import { escapeText } from './combatDetails';

const headwear: Partial<Record<NonNullable<EnemyLook['accessory']>, string>> = {
  mask: '<path d="M14 10h8v7l-5 3-3-3z" fill="#e9e2cf"/><path d="M16 13h6" stroke="#14191f"/>',
  strawhat: '<path d="M4 12 14 5l10 7z" fill="#c9a466" stroke="#14191f"/>',
  cap: '<path d="M9 11V6h9v5h4" stroke="#14191f" fill="var(--cloth)"/>',
  hood: '<path d="M6 21V14a8 8 0 1 1 15-3l-5 1-1 7z" fill="var(--cloth)"/>',
  topknot: '<circle cx="13" cy="6" r="3" fill="#14191f"/>',
  horns:
    '<path d="m8 12-2-9 7 7 4 0 5-7-2 9z" fill="#e9e2cf" stroke="#14191f"/>',
  bandana: '<path d="M7 13a7 7 0 0 1 14-2l-14 2-4 3z" fill="var(--cloth)"/>',
  cowl: '<path d="M6 21V14a8 8 0 1 1 15-3l-5 1-1 7z" fill="var(--cloth)"/><path d="m13 15 9-1-2 5-7 1z" fill="var(--accent)"/>',
  ironhat:
    '<path d="M7 12a7 7 0 0 1 14 0zm-2 0h18" fill="#8a9299" stroke="#14191f"/>',
  tallhat:
    '<path d="m9 11 1-8h9l1 8z" fill="var(--cloth)" stroke="#14191f"/><path d="M10 9h9" stroke="var(--accent)"/>',
};

function enemyPortrait(look: EnemyLook) {
  const detail = look.accessory ? headwear[look.accessory] : undefined;
  const figure =
    look.form === 'wisp'
      ? '<path d="M7 24c3-4 0-8 1-12 1-4 4-5 5-9 5 4 9 7 9 12 0 7-8 7-15 9z" fill="var(--cloth)" stroke="#14191f"/><path d="M14 13h5" stroke="var(--accent)" stroke-width="2"/>'
      : look.form === 'crawler'
        ? '<path d="M3 23c0-8 4-12 10-12l4 2 5-1 3 5-3 3-6-1-4 4z" fill="var(--cloth)" stroke="#14191f"/><path d="m19 15 3 1" stroke="var(--accent)" stroke-width="2"/>'
        : `<path d="M4 24c2-5 5-6 8-7h4c4 1 7 3 8 7z" fill="var(--cloth)" stroke="#14191f"/><circle cx="14" cy="13.5" r="7" fill="#14191f"/>${detail ?? '<path d="m7 13 14-2M7 13l-3 3" stroke="var(--accent)" stroke-width="2" stroke-linecap="round"/>'}`;
  const cssColor = (color: number) => `#${color.toString(16).padStart(6, '0')}`;
  return `<svg class="turn-portrait enemy-portrait" viewBox="0 0 28 28" aria-hidden="true" style="--cloth:${cssColor(look.cloth)};--accent:${cssColor(look.accent)}"><rect x="1" y="1" width="26" height="26" rx="2" fill="#dcc99e" stroke="#14191f" stroke-width="2"/>${figure}</svg>`;
}

export function turnStrip(
  session: Session,
  action?: { actorId: string; sequence: number } | null,
) {
  const { battle, player } = session;
  if (!battle) return '';
  const current = action?.actorId ?? battle.actor;
  const living = (id: string) => alive(session, id);
  const upcoming = [
    ...livingCycle(battle.queue, living),
    ...livingCycle(battle.openingOrder, living),
  ];
  const playerAt = upcoming.indexOf('player');
  if (playerAt >= 0)
    for (let i = 0; i < Math.min(2, battle.extraTurns); i++)
      upcoming.splice(playerAt + 1, 0, 'player');
  const newTurn =
    action &&
    battle.events.some(
      (event) =>
        event.type === 'turn-started' && event.sequence > action.sequence,
    );
  if (upcoming[0] === current && !newTurn) upcoming.shift();
  const actors = [current, ...upcoming.slice(0, 2)];
  return `<ol class="turn-strip" aria-label="Combat turn order">${actors
    .map((id, index) => {
      const enemy = battle.enemies.find((actor) => actor.id === id);
      const name =
        id === 'player'
          ? 'You'
          : id === 'shadow'
            ? 'Shadow'
            : (enemy?.name ?? '');
      const look = enemy?.type
        ? (enemyTypes[enemy.type] as EnemyType).look
        : undefined;
      const skin =
        id === 'player'
          ? (player.classId ?? 'warrior')
          : id === 'shadow'
            ? 'shadow'
            : enemy?.behavior === 'caster' || enemy?.behavior === 'healer'
              ? 'caster'
              : enemy?.behavior === 'ward'
                ? 'balanced'
                : 'warrior';
      const portrait = look
        ? enemyPortrait(look)
        : sprite(`portrait-${skin}`, 'turn-portrait');
      return `<li class="turn-strip-slot" data-actor="${id}" ${index === 0 ? 'aria-current="step"' : ''} title="${escapeText(name)}">${portrait}<span>${escapeText(name)}</span></li>`;
    })
    .join('')}</ol>`;
}
