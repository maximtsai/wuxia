import {
  enemyTypes,
  type EnemyMove,
  type EnemyType,
  type EnemyTypeId,
} from '../../content/enemies';
import {
  campaign,
  portals,
  type PortalId,
  type WorldState,
} from '../../content/world';
import { button } from './controls';

const moveEffects: Record<EnemyMove['kind'], string> = {
  strike: 'Physical attack',
  qi: 'Qi attack',
  heal: 'Restores Life',
  guard: 'Builds Shield',
  buff: 'Strengthens itself',
  drain: 'Drains your Qi',
  rest: 'Takes a turn to rest',
  aim: 'Takes aim, open to attack',
  focus: 'Makes its next attack a critical hit',
  stance: 'Takes a stance',
};

function moveNote(move: EnemyMove) {
  const { buff, when } = move;
  const percent = (value: number) => Math.round(value * 100) + '%';
  const effect = buff
    ? `${buff.allies ? 'Living enemies gain' : 'Gains'} ${buff.stat === 'damage' ? percent(buff.amount) : buff.amount} ${buff.stat === 'damage' ? 'Damage' : 'Defense'}${move.once ? '' : buff.cap === undefined ? ' per use, with no stack limit' : ` per use, up to ${buff.cap} stacks`}`
    : move.kind === 'heal'
      ? move.target === 'self'
        ? 'Restores its own Life'
        : 'Heals the most wounded enemy'
      : moveEffects[move.kind];
  return [
    effect,
    move.hits && move.hits > 1 ? `${move.hits} hits` : '',
    move.status
      ? `applies ${move.status}${move.statusTurns ? ` for ${move.statusTurns} turns` : ''}`
      : '',
    buff?.turns ? `lasts ${buff.turns} of its turns` : '',
    move.shieldBreak ? 'deals extra damage to your Shield' : '',
    move.selfShield ? 'restores some of its starting Shield' : '',
    move.selfStatus === 'veiled'
      ? 'then fades out of reach until its next turn'
      : move.selfStatus === 'parry'
        ? 'parries until its next turn: a physical blow is turned aside and answered'
        : move.selfStatus
          ? `leaves itself ${move.selfStatus}`
          : '',
    move.throughShield ? 'slips past your Shield' : '',
    move.spendsAnger ? 'spends all its Anger' : '',
    move.finisher
      ? `${percent(move.finisher - 1)} more damage when you are below half Life`
      : '',
    move.kind === 'guard' && move.target === 'ally'
      ? 'shields its weakest ally'
      : '',
    move.once ? 'once per fight' : '',
    move.cost ? `costs ${move.cost} Qi` : '',
    when?.selfBelow !== undefined
      ? `below ${percent(when.selfBelow)} Life`
      : '',
    when?.allyBelow !== undefined
      ? `when an enemy falls below ${percent(when.allyBelow)} Life`
      : '',
    when?.playerShielded ? 'when you have Shield' : '',
  ]
    .filter(Boolean)
    .join(' · ');
}

export function fieldNotes(world: WorldState): string {
  const recorded = new Map<EnemyTypeId, string>();
  for (const portal of Object.keys(portals) as PortalId[])
    for (let stage = 1; stage <= world.cleared[portal]; stage++) {
      const encounter = campaign[`${portal}-${stage}`];
      for (const enemy of encounter.enemies)
        if (!recorded.has(enemy.type)) recorded.set(enemy.type, encounter.name);
    }

  const entries = Array.from(recorded, ([id, encounter]) => {
    const enemy: EnemyType = enemyTypes[id];
    const pattern = enemy.pattern
      .filter((key) => !enemy.moves[key].when)
      .map((key) => enemy.moves[key].name)
      .join(' → ');
    const moves = Object.values(enemy.moves)
      .map(
        (move) => `<li><strong>${move.name}</strong><br>${moveNote(move)}</li>`,
      )
      .join('');
    return `<details class="field-note"><summary>${enemy.name}</summary><small>Recorded at ${encounter}</small>${pattern ? `<p><strong>Usual sequence</strong><br>${pattern}</p>` : ''}${enemy.revive ? `<p>Rises once with ${Math.round(enemy.revive * 100)}% Life.</p>` : ''}${enemy.anger ? `<p>Each hit it takes adds Anger: +${Math.round(enemy.anger.amount * 100)}% Damage, up to ${enemy.anger.cap} stacks.</p>` : ''}<ul>${moves}</ul></details>`;
  }).join('');
  return `<h2>Field Notes</h2><p>${entries ? 'The move shown above an enemy is its next action. These notes show what it usually does and what can make it change course.' : '“Win a trial at a gateway and come back. We’ll write down what you saw.”'}</p>${button('Close notes', 'field-notes')}${entries}`;
}
