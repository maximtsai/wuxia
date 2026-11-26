// @ts-check
/**
 * Every campaign enemy's stats, fixed per enemy type (no level formula): a
 * `normal` version, the rank and file that also fights in groups, and an
 * `elite` one for types that also fight alone or later at full strength (the
 * same fighter with stronger numbers; `null` when it has none). Moves, patterns and looks stay with the type in
 * `content/enemies.ts`; `stages` lists who each gate stage sends, so harder
 * stages simply name stronger types and elites. `validateEnemyData` checks it
 * as the game loads.
 *
 * Plain data a chart or a script can import as it is.
 */

/**
 * @typedef {object} EnemyStats
 * @property {number} life
 * @property {number} qi Qi it starts with, spent by Qi moves.
 * @property {number} speed Turn order, as for the player.
 * @property {number} damage × each move's power.
 * @property {number} physicalDefense Taken off each physical hit to its Life.
 * @property {number} qiResistance Taken off each Qi hit to its Life.
 * @property {number} shield Shield at the start of the fight.
 */
/**
 * @typedef {{ normal: EnemyStats, elite: EnemyStats | null }} EnemyEntry
 */

/** Stats by enemy type id. */
export const enemies = /** @satisfies {Record<string, EnemyEntry>} */ ({
  roadBrigand: {
    normal: {
      life: 54,
      qi: 42,
      speed: 7,
      damage: 7,
      physicalDefense: 0,
      qiResistance: 0,
      shield: 0,
    },
    elite: {
      life: 78,
      qi: 54,
      speed: 13,
      damage: 10,
      physicalDefense: 1,
      qiResistance: 1,
      shield: 0,
    },
  },
  alleyCutpurse: {
    normal: {
      life: 47,
      qi: 48,
      speed: 15,
      damage: 8,
      physicalDefense: 0,
      qiResistance: 0,
      shield: 0,
    },
    elite: {
      life: 109,
      qi: 72,
      speed: 26,
      damage: 17,
      physicalDefense: 3,
      qiResistance: 2,
      shield: 0,
    },
  },
  ironShirt: {
    normal: {
      life: 86,
      qi: 46,
      speed: 6,
      damage: 9,
      physicalDefense: 3,
      qiResistance: 0,
      shield: 0,
    },
    elite: {
      life: 132,
      qi: 64,
      speed: 14,
      damage: 14,
      physicalDefense: 5,
      qiResistance: 2,
      shield: 0,
    },
  },
  gateCaptain: {
    normal: {
      life: 144,
      qi: 50,
      speed: 11,
      damage: 11,
      physicalDefense: 3,
      qiResistance: 0,
      shield: 15,
    },
    elite: null,
  },
  inkDiviner: {
    normal: {
      life: 76,
      qi: 74,
      speed: 22,
      damage: 11,
      physicalDefense: 3,
      qiResistance: 6,
      shield: 0,
    },
    elite: null,
  },
  herbalist: {
    normal: {
      life: 70,
      qi: 54,
      speed: 13,
      damage: 7,
      physicalDefense: 1,
      qiResistance: 1,
      shield: 0,
    },
    elite: {
      life: 99,
      qi: 64,
      speed: 17,
      damage: 10,
      physicalDefense: 2,
      qiResistance: 2,
      shield: 0,
    },
  },
  swordForHire: {
    normal: {
      life: 117,
      qi: 56,
      speed: 14,
      damage: 17,
      physicalDefense: 1,
      qiResistance: 1,
      shield: 0,
    },
    elite: null,
  },
  silentBlade: {
    normal: {
      life: 95,
      qi: 58,
      speed: 21,
      damage: 17,
      physicalDefense: 1,
      qiResistance: 1,
      shield: 0,
    },
    elite: null,
  },
  fanDancer: {
    normal: {
      life: 230,
      qi: 60,
      speed: 19,
      damage: 14,
      physicalDefense: 2,
      qiResistance: 1,
      shield: 0,
    },
    elite: null,
  },
  hexer: {
    normal: {
      life: 104,
      qi: 109,
      speed: 24,
      damage: 11,
      physicalDefense: 3,
      qiResistance: 6,
      shield: 0,
    },
    elite: {
      life: 144,
      qi: 87,
      speed: 16,
      damage: 17,
      physicalDefense: 2,
      qiResistance: 4,
      shield: 0,
    },
  },
  wanderingMonk: {
    normal: {
      life: 164,
      qi: 76,
      speed: 25,
      damage: 18,
      physicalDefense: 3,
      qiResistance: 3,
      shield: 0,
    },
    elite: null,
  },
  ironAbbot: {
    normal: {
      life: 270,
      qi: 84,
      speed: 20,
      damage: 21,
      physicalDefense: 8,
      qiResistance: 2,
      shield: 0,
    },
    elite: null,
  },
  maskedDuelist: {
    normal: {
      life: 104,
      qi: 78,
      speed: 28,
      damage: 12,
      physicalDefense: 3,
      qiResistance: 3,
      shield: 0,
    },
    elite: {
      life: 189,
      qi: 72,
      speed: 25,
      damage: 24,
      physicalDefense: 3,
      qiResistance: 2,
      shield: 0,
    },
  },
  spearGuard: {
    normal: {
      life: 95,
      qi: 74,
      speed: 22,
      damage: 11,
      physicalDefense: 5,
      qiResistance: 2,
      shield: 33,
    },
    elite: {
      life: 130,
      qi: 70,
      speed: 20,
      damage: 16,
      physicalDefense: 5,
      qiResistance: 2,
      shield: 43,
    },
  },
  grandmaster: {
    normal: {
      life: 293,
      qi: 80,
      speed: 25,
      damage: 26,
      physicalDefense: 4,
      qiResistance: 3,
      shield: 30,
    },
    elite: null,
  },
  venomCrawler: {
    normal: {
      life: 117,
      qi: 66,
      speed: 21,
      damage: 11,
      physicalDefense: 2,
      qiResistance: 2,
      shield: 0,
    },
    elite: null,
  },
  lanternWisp: {
    normal: {
      life: 70,
      qi: 76,
      speed: 23,
      damage: 11,
      physicalDefense: 0,
      qiResistance: 9,
      shield: 0,
    },
    elite: {
      life: 100,
      qi: 74,
      speed: 22,
      damage: 17,
      physicalDefense: 0,
      qiResistance: 8,
      shield: 0,
    },
  },
  graveRevenant: {
    normal: {
      life: 119,
      qi: 76,
      speed: 23,
      damage: 11,
      physicalDefense: 3,
      qiResistance: 3,
      shield: 0,
    },
    elite: {
      life: 173,
      qi: 62,
      speed: 16,
      damage: 17,
      physicalDefense: 2,
      qiResistance: 1,
      shield: 0,
    },
  },
  mountainOgre: {
    normal: {
      life: 129,
      qi: 76,
      speed: 19,
      damage: 11,
      physicalDefense: 3,
      qiResistance: 3,
      shield: 0,
    },
    elite: {
      life: 199,
      qi: 64,
      speed: 13,
      damage: 18,
      physicalDefense: 2,
      qiResistance: 2,
      shield: 0,
    },
  },
  riftWarden: {
    normal: {
      life: 188,
      qi: 88,
      speed: 28,
      damage: 22,
      physicalDefense: 5,
      qiResistance: 4,
      shield: 43,
    },
    elite: null,
  },
  riftShade: {
    normal: {
      life: 175,
      qi: 84,
      speed: 32,
      damage: 21,
      physicalDefense: 4,
      qiResistance: 3,
      shield: 0,
    },
    elite: null,
  },
  voidOracle: {
    normal: {
      life: 145,
      qi: 129,
      speed: 27,
      damage: 22,
      physicalDefense: 4,
      qiResistance: 3,
      shield: 0,
    },
    elite: null,
  },
  riftKeeper: {
    normal: {
      life: 324,
      qi: 90,
      speed: 29,
      damage: 31,
      physicalDefense: 5,
      qiResistance: 4,
      shield: 50,
    },
    elite: null,
  },
});

/**
 * Who each stage sends, by portal, stage 1 first. An entry is an enemy type
 * id; `elite:` in front of it sends that type's elite version.
 */
export const stages = /** @satisfies {Record<string, string[][]>} */ ({
  human: [
    ['roadBrigand'],
    ['alleyCutpurse'],
    ['ironShirt'],
    ['roadBrigand', 'alleyCutpurse'],
    ['gateCaptain'],
    ['inkDiviner'],
    ['elite:roadBrigand', 'herbalist'],
    ['swordForHire'],
    ['silentBlade'],
    ['fanDancer'],
    ['elite:hexer'],
    ['elite:ironShirt', 'elite:herbalist'],
    ['wanderingMonk'],
    ['swordForHire', 'hexer'],
    ['ironAbbot'],
    ['elite:maskedDuelist'],
    ['spearGuard', 'elite:herbalist', 'inkDiviner'],
    ['wanderingMonk', 'elite:maskedDuelist'],
    ['maskedDuelist', 'hexer', 'elite:herbalist'],
    ['grandmaster'],
  ],
  monster: [
    ['venomCrawler'],
    ['elite:lanternWisp'],
    ['elite:graveRevenant'],
    ['elite:mountainOgre'],
    ['venomCrawler', 'elite:alleyCutpurse'],
    ['elite:graveRevenant', 'elite:alleyCutpurse'],
    ['elite:lanternWisp', 'elite:spearGuard'],
    ['elite:mountainOgre', 'elite:alleyCutpurse'],
    ['elite:graveRevenant', 'elite:lanternWisp'],
    ['graveRevenant', 'mountainOgre', 'lanternWisp'],
  ],
  rift: [
    ['riftWarden'],
    ['riftShade', 'riftShade'],
    ['voidOracle', 'riftShade'],
    ['voidOracle', 'riftWarden'],
    ['riftKeeper'],
  ],
});
