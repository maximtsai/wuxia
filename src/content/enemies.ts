import type { EnemyDefinition } from './phase2';

/**
 * Enemy types: a stat profile that tilts the level baseline, a short move list,
 * and a pattern that picks from it. Design: `docs/enemy-design.md`.
 *
 * Each type has one defining mechanic, so its telegraphs teach the player
 * what to do. Moves are data; combat code has no per-enemy branches.
 */
export interface EnemyMove {
  /** Shown in telegraphs and the log. */
  name: string;
  /**
   * strike: physical hits; qi: magic hits; heal: restores Life; guard: adds
   * shield; buff: a persistent self-buff; drain: takes the player's Qi;
   * rest: does nothing this turn.
   */
  kind: 'strike' | 'qi' | 'heal' | 'guard' | 'buff' | 'drain' | 'rest';
  /**
   * strike/qi: × the enemy's damage per hit. heal: × the mover's max Life.
   * guard: × its starting shield (or 3× damage when it has none). drain: × damage.
   */
  power?: number;
  /** Hits per use; the cost is paid once. */
  hits?: number;
  /** Qi spent. */
  cost?: number;
  /** Status applied to the target after it is hit. */
  status?: 'burn' | 'silence' | 'weaken';
  /** Extra shield-only damage against the player's buckler, × damage. */
  shieldBreak?: number;
  /** Persistent buff to itself: +% damage or + flat defense per stack. */
  buff?: {
    stat: 'damage' | 'defense';
    amount: number;
    cap?: number;
    /** Every living enemy gains it (each tracks its own stacks), not just the user. */
    allies?: boolean;
  };
  /** After the move, regain this share of its starting shield. */
  selfShield?: number;
  /** Usable once per encounter. */
  once?: boolean;
  /** heal: whom it restores (default: the weakest living ally, itself included). */
  target?: 'self';
  /** Overrides the pattern step whenever this holds (checked in move order). */
  when?: {
    /** The weakest living ally (itself included) is below this share of max Life. */
    allyBelow?: number;
    /** It is below this share of its own max Life. */
    selfBelow?: number;
    /** The player has shield up. */
    playerShielded?: boolean;
  };
  /** Animation; defaults from the kind. */
  motion?:
    'attack' | 'thrust' | 'chop' | 'throw' | 'bolt' | 'burst' | 'guard' | 'qi';
}

/**
 * How a type is drawn by the stick-figure rig: its colours, what it holds,
 * its size, one accessory, and for two non-human types a different body.
 */
export interface EnemyLook {
  /** Headband, sash and accessory colour. */
  cloth: number;
  /** Highlights: weapon trails, qi glows, accessory trim. */
  accent: number;
  /** Held at all times, not only mid-strike. */
  weapon?: 'blade' | 'spear' | 'staff' | 'knives' | 'club' | 'none';
  /** × the usual figure size. */
  scale?: number;
  /** 0–1; ghostly types are partly see-through. */
  alpha?: number;
  accessory?:
    'mask' | 'strawhat' | 'cap' | 'hood' | 'topknot' | 'horns' | 'shield';
  /** Non-human bodies; the default is the stick figure. */
  form?: 'crawler' | 'wisp';
}

export interface EnemyType {
  name: string;
  /** Fighting style shown in gate previews; also picks the figure's colours. */
  role: EnemyDefinition['behavior'];
  /** Tilt of the level baseline (see `enemyStats`). Omitted fields are baseline. */
  profile: {
    life?: number;
    damage?: number;
    speed?: number;
    defense?: number;
    qiDefense?: number;
    /** Starting shield, × level. */
    shield?: number;
    qi?: number;
  };
  moves: Record<string, EnemyMove>;
  /** Move ids used in turn, round after round. */
  pattern: string[];
  /** The first time it would fall, it rises again with this share of its max Life. */
  revive?: number; /** Appearance; generic types use their role's class colours instead. */
  look?: EnemyLook;
}

const strike = (
  name: string,
  power = 1,
  extra: Partial<EnemyMove> = {},
): EnemyMove => ({
  name,
  kind: 'strike',
  power,
  ...extra,
});

export const enemyTypes = {
  // ---- Generic types (Monster Portal, Dark Rift, training, practice) --------
  brawler: {
    name: 'Brawler',
    role: 'striker',
    profile: {},
    moves: {
      strike: strike('Strike'),
      heavy: strike('Heavy strike', 1.7, { motion: 'chop' }),
      brace: { name: 'Brace shield', kind: 'guard', power: 0.5 },
    },
    pattern: ['strike', 'strike', 'heavy', 'brace'],
  },
  qiUser: {
    name: 'Qi user',
    role: 'caster',
    profile: {},
    moves: {
      strike: strike('Strike'),
      bolt: {
        name: 'Burning bolt',
        kind: 'qi',
        power: 1,
        cost: 8,
        status: 'burn',
      },
      hex: {
        name: 'Silencing hex',
        kind: 'qi',
        power: 1,
        cost: 8,
        status: 'silence',
      },
    },
    pattern: ['strike', 'bolt', 'strike', 'hex'],
  },
  mender: {
    name: 'Mender',
    role: 'healer',
    profile: {},
    moves: {
      mend: {
        name: 'Mend ally',
        kind: 'heal',
        power: 0.2,
        cost: 10,
        when: { allyBelow: 0.65 },
      },
      strike: strike('Strike'),
      heavy: strike('Heavy strike', 1.7, { motion: 'chop' }),
    },
    pattern: ['strike', 'strike', 'heavy'],
  },
  ward: {
    name: 'Ward',
    role: 'ward',
    profile: {},
    moves: {
      strike: strike('Strike'),
      heavy: strike('Heavy strike', 1.7, { motion: 'chop' }),
    },
    pattern: ['strike', 'strike', 'heavy'],
  },

  // ---- Human Gateway --------------------------------------------------------
  roadBrigand: {
    name: 'Road Brigand',
    role: 'striker',
    look: {
      cloth: 0x9a6b3f,
      accent: 0xd8ad72,
      weapon: 'club',
      accessory: 'topknot',
    },
    profile: {},
    moves: {
      slash: strike('Slash'),
      haymaker: strike('Haymaker', 1.8, { motion: 'chop' }),
    },
    pattern: ['slash', 'slash', 'haymaker'],
  },
  alleyCutpurse: {
    name: 'Alley Cutpurse',
    role: 'striker',
    look: {
      cloth: 0x5c6b7a,
      accent: 0xa9bccc,
      weapon: 'knives',
      scale: 0.92,
      accessory: 'hood',
    },
    profile: { life: 0.8, speed: 5 },
    moves: {
      twin: strike('Twin cuts', 0.55, { hits: 2 }),
      slash: strike('Slash'),
    },
    pattern: ['twin', 'slash'],
  },
  ironShirt: {
    name: 'Iron-shirt Disciple',
    role: 'ward',
    look: {
      cloth: 0xb88a3e,
      accent: 0xf0c983,
      weapon: 'none',
      scale: 1.08,
      accessory: 'topknot',
    },
    profile: { life: 1.2, speed: -3, defense: 3 },
    moves: {
      palm: strike('Palm strike', 1, { motion: 'thrust' }),
      shirt: {
        name: 'Iron shirt',
        kind: 'buff',
        buff: { stat: 'defense', amount: 3, cap: 3 },
        motion: 'guard',
      },
    },
    pattern: ['palm', 'shirt', 'palm'],
  },
  spearGuard: {
    name: 'Spear Guard',
    role: 'ward',
    look: {
      cloth: 0x7d8f62,
      accent: 0xcdd99d,
      weapon: 'spear',
      accessory: 'shield',
    },
    profile: { shield: 4, defense: 2 },
    moves: {
      thrust: strike('Spear thrust', 1, { motion: 'thrust' }),
      brace: { name: 'Brace shield', kind: 'guard', power: 0.5 },
    },
    pattern: ['thrust', 'thrust', 'brace'],
  },
  inkDiviner: {
    name: 'Ink Diviner',
    role: 'caster',
    look: {
      cloth: 0x3b3f6b,
      accent: 0x9aa0e6,
      weapon: 'staff',
      accessory: 'cap',
    },
    profile: { life: 0.8, qiDefense: 4 },
    moves: {
      ink: { name: 'Ink fire', kind: 'qi', power: 1, cost: 8, status: 'burn' },
      tap: strike('Staff tap', 0.7),
    },
    pattern: ['ink', 'tap'],
  },
  herbalist: {
    name: 'Herbalist',
    role: 'healer',
    look: {
      cloth: 0x6f9a5a,
      accent: 0xc4e7a6,
      weapon: 'none',
      accessory: 'strawhat',
    },
    profile: { life: 0.9, damage: 0.7 },
    moves: {
      mend: {
        name: 'Mend',
        kind: 'heal',
        power: 0.25,
        cost: 10,
        when: { allyBelow: 0.6 },
      },
      needle: strike('Numbing needle', 0.8, {
        status: 'weaken',
        motion: 'throw',
      }),
    },
    pattern: ['needle'],
  },
  swordForHire: {
    name: 'Sword-for-hire',
    role: 'striker',
    look: { cloth: 0xa33b32, accent: 0xef917a, weapon: 'blade' },
    profile: { damage: 1.2 },
    moves: {
      slash: strike('Slash'),
      focus: {
        name: 'Battle focus',
        kind: 'buff',
        buff: { stat: 'damage', amount: 0.15 },
      },
    },
    pattern: ['slash', 'slash', 'focus'],
  },
  silentBlade: {
    name: 'Silent Blade',
    role: 'striker',
    look: {
      cloth: 0x2c2f3a,
      accent: 0x8f7fd0,
      weapon: 'blade',
      scale: 0.95,
      accessory: 'mask',
    },
    profile: { life: 0.75, speed: 6, damage: 1.1 },
    moves: {
      mark: strike('Mark', 0.5, { status: 'weaken', motion: 'thrust' }),
      cut: strike('Execution cut', 2, { motion: 'chop' }),
    },
    pattern: ['mark', 'cut'],
  },
  hexer: {
    name: 'Hexer',
    role: 'caster',
    look: {
      cloth: 0x5a3a6b,
      accent: 0xc29ae0,
      weapon: 'staff',
      accessory: 'hood',
    },
    profile: { qi: 1.4, qiDefense: 3 },
    moves: {
      leech: { name: 'Qi leech', kind: 'drain', power: 1 },
      hex: { name: 'Hex', kind: 'qi', power: 0.8, cost: 8, status: 'silence' },
      tap: strike('Staff tap', 0.7),
    },
    pattern: ['leech', 'hex', 'tap'],
  },
  wanderingMonk: {
    name: 'Wandering Monk',
    role: 'striker',
    look: {
      cloth: 0xd08a3a,
      accent: 0xf6c97f,
      weapon: 'none',
      accessory: 'strawhat',
    },
    profile: { life: 1.1, speed: 2 },
    moves: {
      shatter: strike('Shattering palm', 1, {
        shieldBreak: 2,
        when: { playerShielded: true },
        motion: 'thrust',
      }),
      palm: strike('Palm strike', 1, { motion: 'thrust' }),
      still: { name: 'Still water', kind: 'guard', power: 0.6 },
    },
    pattern: ['palm', 'palm', 'still'],
  },
  maskedDuelist: {
    name: 'Masked Duelist',
    role: 'striker',
    look: {
      cloth: 0x7a2f4a,
      accent: 0xe6a7c0,
      weapon: 'blade',
      accessory: 'mask',
    },
    profile: { speed: 4, damage: 1.1 },
    moves: {
      one: strike('Opening cut'),
      two: strike('Double cut', 0.8, { hits: 2 }),
      three: strike('Triple cut', 0.7, { hits: 3 }),
      rest: { name: 'Catch breath', kind: 'rest' },
    },
    pattern: ['one', 'two', 'three', 'rest'],
  },
  grandmaster: {
    name: 'Grandmaster',
    role: 'striker',
    look: {
      cloth: 0xe8e2cf,
      accent: 0xe2c25a,
      weapon: 'blade',
      scale: 1.1,
      accessory: 'topknot',
    },
    // Set so simple play wins about one fight in eight: the hardest Human stage.
    profile: { life: 1.3, shield: 1.5 },
    moves: {
      wind: {
        name: 'Second wind',
        kind: 'heal',
        power: 0.25,
        target: 'self',
        once: true,
        buff: { stat: 'damage', amount: 0.2 },
        when: { selfBelow: 0.4 },
      },
      strike: strike('Strike'),
      heavy: strike('Falling mountain', 1.6, { motion: 'chop' }),
      brace: { name: 'Brace shield', kind: 'guard', power: 0.4 },
    },
    pattern: ['strike', 'heavy', 'strike', 'brace'],
  },
  // ---- Human Gateway bosses (stages 5, 10 and 15; the Grandmaster is 20) ----
  // Each has one signature to answer, and gives equipment on the first clear.
  /** Braces behind his shield, then sweeps everything off the gate. */
  gateCaptain: {
    name: 'Gate Captain',
    role: 'ward',
    look: {
      cloth: 0x6b4f2e,
      accent: 0xe0b867,
      weapon: 'spear',
      scale: 1.15,
      accessory: 'cap',
    },
    profile: { life: 1.6, shield: 3, defense: 2 },
    moves: {
      jab: strike('Halberd jab', 1, { motion: 'thrust' }),
      brace: { name: 'Brace for the sweep', kind: 'guard', power: 0.6 },
      sweep: strike('Gate-clearing sweep', 2.2, {
        motion: 'chop',
        shieldBreak: 1,
      }),
    },
    pattern: ['jab', 'brace', 'sweep'],
  },
  /** Every dance makes her faster flurries hit harder; end it quickly. */
  fanDancer: {
    name: 'Fan Dancer',
    role: 'striker',
    look: {
      cloth: 0xb2456e,
      accent: 0xf2b6cc,
      weapon: 'knives',
      accessory: 'hood',
    },
    profile: { life: 1.7, speed: 3, damage: 0.9 },
    moves: {
      flurry: strike('Fan flurry', 0.45, { hits: 3 }),
      dance: {
        name: 'Quickening dance',
        kind: 'buff',
        buff: { stat: 'damage', amount: 0.2, cap: 5 },
      },
    },
    pattern: ['flurry', 'dance'],
  },
  /** Rings a bell that Silences you, behind a body that shrugs off blades. */
  ironAbbot: {
    name: 'Iron Abbot',
    role: 'caster',
    look: {
      cloth: 0x8a6a3a,
      accent: 0xd8c17a,
      weapon: 'staff',
      scale: 1.15,
      accessory: 'topknot',
    },
    profile: { life: 1.5, defense: 5, qi: 1.2 },
    moves: {
      bell: {
        name: 'Temple bell',
        kind: 'qi',
        power: 0.8,
        cost: 8,
        status: 'silence',
      },
      palm: strike('Iron palm', 1.3),
    },
    pattern: ['bell', 'palm', 'palm', 'palm'],
  },

  // ---- Monster Portal — beasts and spirits ---------------------------------
  venomCrawler: {
    name: 'Venom Crawler',
    role: 'striker',
    look: { cloth: 0x5f7a3a, accent: 0xa6dc5e, form: 'crawler' },
    profile: { speed: 3, damage: 0.7 },
    moves: {
      bite: strike('Venom bite', 1, { status: 'burn' }),
      lunge: strike('Lunge', 1.4, { status: 'burn', motion: 'thrust' }),
    },
    pattern: ['bite', 'bite', 'lunge'],
  },
  graveRevenant: {
    name: 'Grave Revenant',
    role: 'striker',
    look: {
      cloth: 0x6b7a82,
      accent: 0xa6dcd2,
      weapon: 'none',
      alpha: 0.85,
      accessory: 'hood',
    },
    profile: { life: 1.2 },
    revive: 0.3,
    moves: {
      claw: strike('Grave claw'),
      rend: strike('Rend', 1.5, { motion: 'chop' }),
    },
    pattern: ['claw', 'claw', 'rend'],
  },
  lanternWisp: {
    name: 'Lantern Wisp',
    role: 'caster',
    look: { cloth: 0xe9a23b, accent: 0xffe08a, form: 'wisp' },
    profile: { life: 0.7, qiDefense: 6, defense: -3 },
    moves: {
      leech: { name: 'Lantern draw', kind: 'drain', power: 1 },
      flicker: { name: 'Flicker', kind: 'qi', power: 0.8, cost: 6 },
      hex: { name: 'Hush', kind: 'qi', power: 0.6, cost: 8, status: 'silence' },
    },
    pattern: ['leech', 'flicker', 'hex'],
  },
  mountainOgre: {
    name: 'Mountain Ogre',
    role: 'striker',
    look: {
      cloth: 0x8a5a3a,
      accent: 0xd09464,
      weapon: 'club',
      scale: 1.3,
      accessory: 'horns',
    },
    profile: { life: 1.3, speed: -4 },
    moves: {
      enrage: {
        name: 'Enrage',
        kind: 'buff',
        once: true,
        buff: { stat: 'damage', amount: 0.3, cap: 1 },
        when: { selfBelow: 0.5 },
      },
      club: strike('Club'),
      smash: strike('Ground smash', 1.8, { motion: 'chop' }),
    },
    pattern: ['club', 'smash'],
  },

  // ---- Dark Rift ---------------------------------------------------------------
  riftWarden: {
    name: 'Rift Warden',
    role: 'ward',
    look: {
      cloth: 0x3a4a7a,
      accent: 0x93b4ff,
      weapon: 'none',
      scale: 1.1,
      accessory: 'shield',
    },
    profile: { shield: 2.5, defense: 1 },
    moves: {
      bash: strike('Shield bash', 1, { selfShield: 0.2, motion: 'thrust' }),
      wall: { name: 'Rift wall', kind: 'guard', power: 0.5 },
    },
    pattern: ['bash', 'bash', 'wall'],
  },
  voidOracle: {
    name: 'Void Oracle',
    role: 'caster',
    look: {
      cloth: 0x2a1f3d,
      accent: 0xb586ff,
      weapon: 'staff',
      alpha: 0.9,
      accessory: 'hood',
    },
    profile: { life: 0.8, qi: 1.5 },
    moves: {
      empower: {
        name: 'Void blessing',
        kind: 'buff',
        buff: { stat: 'damage', amount: 0.1, cap: 2, allies: true },
      },
      hex: {
        name: 'Void hex',
        kind: 'qi',
        power: 0.9,
        cost: 8,
        status: 'silence',
      },
      leech: { name: 'Void draw', kind: 'drain', power: 1.2 },
    },
    pattern: ['empower', 'hex', 'leech'],
  },
  riftShade: {
    name: 'Rift Shade',
    role: 'striker',
    look: {
      cloth: 0x1a1426,
      accent: 0x9073ff,
      weapon: 'knives',
      alpha: 0.72,
      scale: 0.95,
    },
    profile: { speed: 6 },
    moves: {
      flurry: strike('Shade flurry', 0.45, { hits: 3 }),
      slash: strike('Slash'),
    },
    pattern: ['flurry', 'slash'],
  },
  riftKeeper: {
    name: 'Rift Keeper',
    role: 'striker',
    look: {
      cloth: 0x241a3a,
      accent: 0xcfa8ff,
      weapon: 'blade',
      scale: 1.25,
      accessory: 'horns',
    },
    profile: { life: 1.2, shield: 2 },
    moves: {
      bash: strike('Shield bash', 1, { selfShield: 0.15, motion: 'thrust' }),
      hex: {
        name: 'Void hex',
        kind: 'qi',
        power: 0.9,
        cost: 8,
        status: 'silence',
      },
      flurry: strike('Shade flurry', 0.45, { hits: 3 }),
      leech: { name: 'Void draw', kind: 'drain', power: 1.2 },
    },
    // Cycles the signature moves of the Rift's other three.
    pattern: ['bash', 'hex', 'flurry', 'leech'],
  },
} satisfies Record<string, EnemyType>;
export type EnemyTypeId = keyof typeof enemyTypes;

/** Generic type for an old-style role, used by generated and hand-written stages. */
export const typeForRole: Record<EnemyDefinition['behavior'], EnemyTypeId> = {
  striker: 'brawler',
  caster: 'qiUser',
  healer: 'mender',
  ward: 'ward',
};

/** Shares each member of a group gets of a solo enemy's Life and damage. */
export const groupShare = {
  life: [1, 1, 0.72, 0.48],
  damage: [1, 1, 0.7, 0.3],
};

/**
 * A typed enemy at a level: the level baseline (an average foe), tilted by the
 * type's profile, with group shares applied. `index` is its place in the group.
 */
export function enemyStats(
  typeId: EnemyTypeId,
  level: number,
  index = 0,
  groupSize = 1,
): EnemyDefinition {
  const t: EnemyType = enemyTypes[typeId],
    p = t.profile;
  return {
    name: t.name,
    type: typeId,
    life: Math.round(
      (45 + level * 9) * groupShare.life[groupSize] * (p.life ?? 1),
    ),
    mana: Math.round((40 + level * 2) * (p.qi ?? 1)),
    speed: 7 + Math.floor(level * 0.9) + index * 2 + (p.speed ?? 0),
    damage: Math.round(
      (6 + Math.floor(level * groupShare.damage[groupSize])) * (p.damage ?? 1),
    ),
    defense: Math.max(0, Math.floor(level / 5) + (p.defense ?? 0)),
    magicDefense: Math.max(0, Math.floor(level / 6) + (p.qiDefense ?? 0)),
    // Shields shrink in groups like Life, or a shielded pair is unbreakable.
    shield: Math.round(level * (p.shield ?? 0) * groupShare.life[groupSize]),
    behavior: t.role,
  };
}
