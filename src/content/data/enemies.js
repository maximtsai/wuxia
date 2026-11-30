// @ts-check
/**
 * Every campaign enemy's stats, fixed per enemy type (no level formula): a
 * `normal` version, the rank and file that also fights in groups, and an
 * `elite` one for types that also fight alone or later at full strength
 * (stronger numbers, and it may also fight differently: its type's
 * `elitePattern`; `null` when it has none). Moves, patterns and looks stay with the type in
 * `content/enemies.ts`; `stages` lists who each gate stage sends, so harder
 * stages simply name stronger types and elites. The practice duel and the
 * training fights have their own named fighters at the end. `validateEnemyData`
 * checks it all as the game loads.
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
/**
 * A one-off fighter of the practice duel, the training wards and the other
 * hand-made fights: its own name, the enemy type whose moves it uses, and its
 * own stats.
 * @typedef {EnemyStats & { name: string, type: string }} NamedFighter
 */

/** Stats by enemy type id. */
export const enemies = /** @satisfies {Record<string, EnemyEntry>} */ ({
  roadBrigand: {
    normal: {
      life: 54,
      qi: 42,
      speed: 7,
      damage: 9,
      physicalDefense: 0,
      qiResistance: 0,
      shield: 0,
    },
    elite: {
      life: 78,
      qi: 54,
      speed: 13,
      damage: 13,
      physicalDefense: 1,
      qiResistance: 1,
      shield: 0,
    },
  },
  alleyCutpurse: {
    normal: {
      life: 40,
      qi: 48,
      speed: 18,
      damage: 10,
      physicalDefense: 0,
      qiResistance: 0,
      shield: 0,
    },
    elite: {
      life: 109,
      qi: 72,
      speed: 29,
      damage: 19,
      physicalDefense: 3,
      qiResistance: 2,
      shield: 0,
    },
  },
  ironShirt: {
    normal: {
      life: 95,
      qi: 46,
      speed: 6,
      damage: 10,
      physicalDefense: 5,
      qiResistance: 0,
      shield: 0,
    },
    elite: {
      life: 145,
      qi: 64,
      speed: 14,
      damage: 15,
      physicalDefense: 7,
      qiResistance: 2,
      shield: 0,
    },
  },
  gateCaptain: {
    normal: {
      life: 144,
      qi: 50,
      speed: 11,
      damage: 12,
      physicalDefense: 4,
      qiResistance: 0,
      shield: 22,
    },
    elite: null,
  },
  inkDiviner: {
    normal: {
      life: 76,
      qi: 74,
      speed: 22,
      damage: 14,
      physicalDefense: 3,
      qiResistance: 8,
      shield: 0,
    },
    elite: null,
  },
  herbalist: {
    normal: {
      life: 77,
      qi: 45,
      speed: 13,
      damage: 8,
      physicalDefense: 1,
      qiResistance: 1,
      shield: 0,
    },
    elite: {
      life: 109,
      qi: 64,
      speed: 17,
      damage: 11,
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
      damage: 22,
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
      speed: 24,
      damage: 19,
      physicalDefense: 1,
      qiResistance: 1,
      shield: 0,
    },
    elite: null,
  },
  fanDancer: {
    normal: {
      life: 253,
      qi: 60,
      speed: 19,
      damage: 15,
      physicalDefense: 2,
      qiResistance: 1,
      shield: 0,
    },
    elite: null,
  },
  hexer: {
    normal: {
      life: 104,
      qi: 136,
      speed: 24,
      damage: 14,
      physicalDefense: 3,
      qiResistance: 6,
      shield: 0,
    },
    elite: {
      life: 144,
      qi: 109,
      speed: 16,
      damage: 22,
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
      damage: 20,
      physicalDefense: 3,
      qiResistance: 3,
      shield: 0,
    },
    elite: null,
  },
  // Frail and slow; the shot is the threat.
  marksman: {
    normal: {
      life: 70,
      qi: 40,
      speed: 12,
      damage: 16,
      physicalDefense: 1,
      qiResistance: 1,
      shield: 0,
    },
    elite: {
      life: 110,
      qi: 50,
      speed: 16,
      damage: 22,
      physicalDefense: 2,
      qiResistance: 2,
      shield: 0,
    },
  },
  ironAbbot: {
    normal: {
      life: 270,
      qi: 84,
      speed: 20,
      damage: 23,
      physicalDefense: 11,
      qiResistance: 2,
      shield: 0,
    },
    elite: null,
  },
  maskedDuelist: {
    normal: {
      life: 104,
      qi: 78,
      speed: 31,
      damage: 14,
      physicalDefense: 3,
      qiResistance: 3,
      shield: 0,
    },
    elite: {
      life: 189,
      qi: 72,
      speed: 28,
      damage: 29,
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
      damage: 12,
      physicalDefense: 6,
      qiResistance: 2,
      shield: 46,
    },
    elite: {
      life: 130,
      qi: 70,
      speed: 20,
      damage: 18,
      physicalDefense: 6,
      qiResistance: 2,
      shield: 60,
    },
  },
  grandmaster: {
    normal: {
      life: 337,
      qi: 80,
      speed: 25,
      damage: 29,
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
      damage: 14,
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
      damage: 12,
      physicalDefense: 0,
      qiResistance: 12,
      shield: 0,
    },
    elite: {
      life: 100,
      qi: 74,
      speed: 22,
      damage: 19,
      physicalDefense: 0,
      qiResistance: 11,
      shield: 0,
    },
  },
  graveRevenant: {
    normal: {
      life: 119,
      qi: 76,
      speed: 23,
      damage: 12,
      physicalDefense: 3,
      qiResistance: 3,
      shield: 0,
    },
    elite: {
      life: 173,
      qi: 62,
      speed: 16,
      damage: 19,
      physicalDefense: 2,
      qiResistance: 1,
      shield: 0,
    },
  },
  mountainOgre: {
    normal: {
      life: 148,
      qi: 76,
      speed: 19,
      damage: 12,
      physicalDefense: 3,
      qiResistance: 3,
      shield: 0,
    },
    elite: {
      life: 229,
      qi: 64,
      speed: 13,
      damage: 20,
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
      damage: 24,
      physicalDefense: 5,
      qiResistance: 4,
      shield: 60,
    },
    elite: null,
  },
  riftShade: {
    normal: {
      life: 175,
      qi: 84,
      speed: 35,
      damage: 23,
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
      damage: 26,
      physicalDefense: 4,
      qiResistance: 3,
      shield: 0,
    },
    elite: null,
  },
  riftKeeper: {
    normal: {
      life: 373,
      qi: 90,
      speed: 29,
      damage: 37,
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
    ['spearGuard', 'marksman'],
    ['elite:ironShirt', 'elite:herbalist'],
    ['wanderingMonk'],
    ['swordForHire', 'hexer'],
    ['ironAbbot'],
    ['elite:maskedDuelist'],
    ['spearGuard', 'elite:herbalist', 'inkDiviner'],
    ['wanderingMonk', 'elite:marksman'],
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

/** Fighters of the hand-made fights, by id. */
export const trainingFighters =
  /** @satisfies {Record<string, NamedFighter>} */ ({
    sentinel: {
      name: 'Sentinel',
      type: 'brawler',
      life: 58,
      qi: 40,
      speed: 8,
      damage: 10,
      physicalDefense: 2,
      qiResistance: 2,
      shield: 0,
    },
    guard: {
      name: 'Guard',
      type: 'brawler',
      life: 105,
      qi: 40,
      speed: 14,
      damage: 16,
      physicalDefense: 2,
      qiResistance: 2,
      shield: 40,
    },
    scout: {
      name: 'Scout',
      type: 'brawler',
      life: 85,
      qi: 40,
      speed: 21,
      damage: 13,
      physicalDefense: 2,
      qiResistance: 2,
      shield: 0,
    },
    invoker: {
      name: 'Invoker',
      type: 'qiUser',
      life: 170,
      qi: 40,
      speed: 23,
      damage: 26,
      physicalDefense: 2,
      qiResistance: 2,
      shield: 45,
    },
    adeptMender: {
      name: 'Mender',
      type: 'mender',
      life: 150,
      qi: 40,
      speed: 18,
      damage: 18,
      physicalDefense: 2,
      qiResistance: 2,
      shield: 30,
    },
    champion: {
      name: 'Champion',
      type: 'brawler',
      life: 330,
      qi: 40,
      speed: 31,
      damage: 42,
      physicalDefense: 2,
      qiResistance: 2,
      shield: 110,
    },
    veteranHexer: {
      name: 'Hexer',
      type: 'qiUser',
      life: 260,
      qi: 40,
      speed: 29,
      damage: 33,
      physicalDefense: 2,
      qiResistance: 2,
      shield: 80,
    },
    warden: {
      name: 'Warden',
      type: 'brawler',
      life: 500,
      qi: 40,
      speed: 40,
      damage: 53,
      physicalDefense: 2,
      qiResistance: 2,
      shield: 170,
    },
    oracle: {
      name: 'Oracle',
      type: 'mender',
      life: 390,
      qi: 40,
      speed: 35,
      damage: 37,
      physicalDefense: 2,
      qiResistance: 2,
      shield: 120,
    },
    basicWard: {
      name: 'Ward',
      type: 'ward',
      life: 80,
      qi: 40,
      speed: 15,
      damage: 8,
      physicalDefense: 2,
      qiResistance: 2,
      shield: 300,
    },
    trainingWard: {
      name: 'Ward',
      type: 'ward',
      life: 180,
      qi: 40,
      speed: 30,
      damage: 15,
      physicalDefense: 2,
      qiResistance: 2,
      shield: 500,
    },
    advancedWard: {
      name: 'Ward',
      type: 'ward',
      life: 300,
      qi: 40,
      speed: 40,
      damage: 25,
      physicalDefense: 2,
      qiResistance: 2,
      shield: 700,
    },
  });

/**
 * Who each hand-made fight sends, by encounter id (its name, level and
 * rewards are in content/phase2.ts).
 */
export const trainingFights = /** @satisfies {Record<string, string[]>} */ ({
  practice: ['sentinel'],
  pair: ['guard', 'scout'],
  adepts: ['invoker', 'adeptMender'],
  veterans: ['champion', 'veteranHexer'],
  mastery: ['warden', 'oracle'],
  basicWard: ['basicWard'],
  ward: ['trainingWard'],
  advancedWard: ['advancedWard'],
});
