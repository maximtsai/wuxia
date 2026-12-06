import {
  enemyTypes,
  type EnemyMove,
  type EnemyType,
} from '../../content/enemies';
import type { Fighter, Intent, Session } from '../types';

export const motionForKind: Record<Intent['kind'], string> = {
  physical: 'attack',
  magic: 'bolt',
  heal: 'qi',
  guard: 'guard',
  buff: 'qi',
  drain: 'bolt',
  rest: 'idle',
  aim: 'aim',
  focus: 'qi',
  stance: 'parry',
};

/** Picks the living fighter with the lowest Life share (ties keep roster order). */
function weakestFighter(enemies: Fighter[], excludeId?: string) {
  let best: Fighter | undefined;
  let bestRatio = Infinity;
  for (const v of enemies) {
    if (v.life <= 0 || v.id === excludeId) continue;
    const ratio = v.life / v.maxLife;
    if (ratio < bestRatio) {
      bestRatio = ratio;
      best = v;
    }
  }
  return best;
}

/**
 * The enemy's next move, chosen from its type's data: a move whose condition
 * holds comes first, otherwise the next legal step of its pattern.
 */
export function chooseIntent(s: Session, e: Fighter): Intent {
  const b = s.battle!,
    t: EnemyType = enemyTypes[e.type ?? 'brawler'],
    weakest = weakestFighter(b.enemies)!;
  const legal = (id: string) => {
    const m = t.moves[id];
    if ((m.cost ?? 0) > e.mana) return false;
    if (m.once && e.used?.includes(id)) return false;
    if (m.buff?.cap !== undefined && (e.stacks?.[m.name] ?? 0) >= m.buff.cap)
      return false;
    if (m.kind === 'heal') {
      const target = m.target === 'self' ? e : weakest;
      if (target.life >= target.maxLife) return false;
    }
    return true;
  };
  const holds = (m: EnemyMove) => {
    const w = m.when;
    if (!w) return false;
    if (
      w.allyBelow !== undefined &&
      weakest.life >= weakest.maxLife * w.allyBelow
    )
      return false;
    if (w.selfBelow !== undefined && e.life >= e.maxLife * w.selfBelow)
      return false;
    if (w.playerShielded && b.playerShield <= 0) return false;
    return true;
  };
  let id: string | undefined;
  for (const k in t.moves) {
    if (holds(t.moves[k]) && legal(k)) {
      id = k;
      break;
    }
  }
  if (!id) {
    // An elite may fight to its own pattern.
    const pattern = (e.elite && t.elitePattern) || t.pattern,
      n = pattern.length,
      from = e.step ?? 0;
    for (let i = 0; i < n; i++) {
      const k = pattern[(from + i) % n];
      if (!t.moves[k].when && legal(k)) {
        id = k;
        e.step = from + i + 1;
        break;
      }
    }
  }
  if (!id) {
    for (const k in t.moves) {
      if (t.moves[k].kind === 'strike') {
        id = k;
        break;
      }
    }
  }
  if (!id)
    return {
      name: 'Strike',
      kind: 'physical',
      target: 'player',
      power: e.damage,
      cost: 0,
    };
  const m = t.moves[id],
    power = m.power ?? 1,
    kind: Intent['kind'] =
      m.kind === 'strike' ? 'physical' : m.kind === 'qi' ? 'magic' : m.kind;
  // Heavy blows go for a summoned shadow first. A covering guard goes on
  // the weakest other living ally.
  const covered =
    m.kind === 'guard' && m.target === 'ally'
      ? weakestFighter(b.enemies, e.id)
      : undefined;
  const target =
    m.kind === 'guard' && m.target === 'ally' && covered
      ? covered.id
      : m.kind === 'heal'
        ? m.target === 'self'
          ? e.id
          : weakest.id
        : m.kind === 'guard' ||
            m.kind === 'buff' ||
            m.kind === 'rest' ||
            m.kind === 'aim' ||
            m.kind === 'focus' ||
            m.kind === 'stance'
          ? e.id
          : m.kind === 'strike' && power >= 1.6 && b.shadow && b.shadow.life > 0
            ? 'shadow'
            : 'player';
  return {
    name: m.name,
    kind,
    target,
    power:
      m.kind === 'heal'
        ? Math.round(e.maxLife * power)
        : m.kind === 'guard'
          ? (m.shield ?? Math.max(12, Math.round(e.maxShield * power)))
          : m.kind === 'buff' ||
              m.kind === 'rest' ||
              m.kind === 'aim' ||
              m.kind === 'focus' ||
              m.kind === 'stance'
            ? 0
            : Math.round(e.damage * power),
    cost: m.cost ?? 0,
    move: id,
    hits: m.hits,
    status: m.status,
    statusTurns: m.statusTurns,
    selfStatus: m.selfStatus,
    selfStatusTurns: m.selfStatusTurns,
    riposte: m.riposte ? Math.round(e.damage * m.riposte) : undefined,
    throughShield: m.throughShield,
    finisher: m.finisher,
    shieldBreak: m.shieldBreak
      ? Math.round(e.damage * m.shieldBreak)
      : undefined,
  };
}

/**
 * Updates a chosen attack's damage after its damage changed (an Ogre's
 * anger), so its plaque shows what it will really do.
 */
export function repriceIntent(s: Session, e: Fighter) {
  const intent = s.battle!.intents[e.id],
    t: EnemyType | undefined = e.type ? enemyTypes[e.type] : undefined,
    m = intent?.move ? t?.moves[intent.move] : undefined;
  if (!m || (m.kind !== 'strike' && m.kind !== 'qi')) return;
  intent.power = Math.round(e.damage * (m.power ?? 1));
}

/** Chooses a next move for every living enemy that has none yet. */
export function setIntents(s: Session) {
  const b = s.battle!;
  for (const e of b.enemies)
    if (e.life > 0) b.intents[e.id] ??= chooseIntent(s, e);
}
