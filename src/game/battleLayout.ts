/**
 * Where enemies stand on the battlefield (scene is 1600×900; the player is at
 * x 325 and a summoned shadow at x 515). Shared by the canvas drawing and the
 * character stage so labels, bars and figures line up. Supports 1–3 enemies.
 */
const ENEMY_X: Record<number, readonly number[]> = {
  1: [1170],
  2: [960, 1320],
  3: [870, 1130, 1390],
};

export function enemyX(index: number, count: number) {
  const row = ENEMY_X[Math.min(Math.max(count, 1), 3)];
  return row[Math.min(index, row.length - 1)];
}

/** Three enemies stand a little smaller so they fit side by side. */
export function enemyScale(count: number) {
  return count >= 3 ? 0.95 : 1.05;
}
