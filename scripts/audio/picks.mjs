// Versions chosen for the game, by game sound name. `npm run audio:finalize`
// copies these listening copies to public/audio/ (several picks become
// <name>-1, <name>-2...). A pick is a version of the same sound ('v5') or of
// another one ('ui-close/v6').
export const picks = {
  'ui-click': ['v1', 'v2', 'v3'],
  // Opening: in-game popups and cards; the top-right menu.
  'ui-open-popup': ['ui-close/v6'],
  'ui-open-menu': ['ui-close/v4'],
  'ui-close': ['v5'],
  'ui-denied': ['v2'],
  coins: ['v1', 'v2', 'v3'],
  'level-up': ['v5', 'v6'],
  'skill-learn': ['v3'],
  save: ['v1'],
  'step-wood': ['v1'],
  'door-slide': ['v8'],
  eat: ['v8'],
  'potion-drink': ['v1', 'v3'],
  refill: ['v3'],
  restore: ['v1'],
  recover: ['v6'],
  portal: ['v1', 'v2'],
  // Combat.
  swing: ['v1'],
  dodge: ['v2'],
  hit: ['v4', 'v5', 'v6'],
  'hit-heavy': ['v1', 'v2', 'v3'],
  'qi-cast': ['v3'],
  'qi-hit': ['v2'],
  block: ['v2'],
  status: ['v2'],
  defeat: ['v2'],
  heal: ['v4'],
  fall: ['v1', 'v4'],
  victory: ['v4'],
};

/** A pick as the candidate it uses: { id, variant }. */
export const source = (name, ref) =>
  ref.includes('/')
    ? { id: ref.split('/')[0], variant: ref.split('/')[1] }
    : { id: name, variant: ref };

/** Every candidate some pick uses, as "<id>/<variant>". */
export const usedVersions = new Set(
  Object.entries(picks).flatMap(([name, refs]) =>
    refs.map((r) => {
      const s = source(name, r);
      return `${s.id}/${s.variant}`;
    }),
  ),
);
