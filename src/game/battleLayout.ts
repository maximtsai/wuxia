/**
 * Where enemies stand on the battlefield (scene is 1600×900; the player is at
 * x 325 and a summoned shadow at x 515). Shared by the canvas drawing and the
 * character stage so labels, bars and figures line up. Supports 1–3 enemies.
 */
const ENEMY_X: Record<number, readonly number[]> = {
  1: [1170],
  2: [990, 1310],
  3: [895, 1135, 1375],
};

/** Half the room each enemy has on the field, for pointing and bars. */
export function enemyReach(count: number) {
  return count >= 3 ? 118 : 125;
}

export function enemyX(index: number, count: number) {
  const row = ENEMY_X[Math.min(Math.max(count, 1), 3)];
  return row[Math.min(index, row.length - 1)];
}

/**
 * Heights on the battlefield. The fighters stand well above the bottom edge so
 * the lower strip stays empty: on a desktop the action tiles float over it, and
 * everything a turn needs (intents, fighters, marks, Life and Qi bars) is above.
 */
/**
 * How large fighters stand in a fight, × their base size. Heights above the
 * ground that clear their heads (intent badges, the target mark) grow with it.
 */
export const FIGHTER_SCALE = 1.15;
export const PLAYER_QI_BAR = { x: 306, width: 262 };
export const FIGHTER_Y = 560,
  /** Intent badges above the enemies, and below them the mark over the
   * head of the one being targeted. */
  INTENT_Y = FIGHTER_Y - Math.round(322 * FIGHTER_SCALE),
  AIM_Y = FIGHTER_Y - Math.round(231 * FIGHTER_SCALE),
  /** Icon-and-number marks (shield, Qi, statuses) just under the feet. */
  MARKS_Y = FIGHTER_Y + 28,
  /** Life bars below those: the lowest thing a turn needs. */
  BAR_Y = FIGHTER_Y + 60,
  /** The player's Qi bar under their Life bar. */
  QI_Y = BAR_Y + 34,
  /** The lowest point that still counts as pointing at an enemy. */
  NAME_Y = BAR_Y + 40,
  /** An enemy's name, only while it is pointed at: over its head, just
   * under its intent badge. */
  HOVER_NAME_Y = INTENT_Y + 60;

/**
 * The game is 16:9 only (phones play in landscape), so the battlefield always
 * fills the stage with the actions floating over it.
 */
export const floatingUi = () => true;

/**
 * How much larger each fighter's Life and Qi bars and marks are drawn than
 * the field around them. The field shrinks with the screen, so on a phone the
 * read-outs grow back toward a readable size: up to 1.4× below about 790 px.
 */
export function readoutScale() {
  const field =
    typeof document === 'undefined'
      ? 0
      : (document.querySelector('#game canvas')?.getBoundingClientRect()
          .width ?? 0);
  return field ? Math.min(1.4, Math.max(1, 1100 / field)) : 1;
}
/** Where a fighter's read-outs grow from: just above its marks. */
export const READOUT_TOP = FIGHTER_Y + 12;

/** Three enemies stand a little smaller so they fit side by side. */
export function enemyScale(count: number) {
  return (count >= 3 ? 0.95 : 1.05) * FIGHTER_SCALE;
}
