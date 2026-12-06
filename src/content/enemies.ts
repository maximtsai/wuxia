import type { ShieldId } from './catalog';
import type { EnemyDefinition } from './phase2';
import * as enemyFile from './data/enemies.js';
import { validateEnemyData } from './schema';

const enemyData = enemyFile.enemies;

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
   * rest: does nothing this turn; aim: takes aim and does nothing else;
   * focus: its next attack is a sure critical hit; stance: takes up its
   * `selfStatus` (a parry) and does nothing else.
   */
  kind:
    | 'strike'
    | 'qi'
    | 'heal'
    | 'guard'
    | 'buff'
    | 'drain'
    | 'rest'
    | 'aim'
    | 'focus'
    | 'stance';
  /**
   * strike/qi: × the enemy's damage per hit. heal: × the mover's max Life.
   * guard: × its starting shield (at least 12; see `shield`). drain: × damage.
   */
  power?: number;
  /** Hits per use; the cost is paid once. */
  hits?: number;
  /** Qi spent. */
  cost?: number;
  /** A status the mover puts on itself as it moves. */
  selfStatus?: 'vulnerable' | 'veiled' | 'parry';
  /** A parry: × damage of the riposte when it catches a physical hit. */
  riposte?: number;
  /** Turns `status` lasts on its target; omitted uses the usual length. */
  statusTurns?: number;
  /** Turns `selfStatus` lasts; omitted uses the usual length. */
  selfStatusTurns?: number;
  /** Its hits go past the target's shield, straight to Life. */
  throughShield?: boolean;
  /** × damage against a target below half its Life. */
  finisher?: number;
  /** Status applied to the target after it is hit. */
  status?: 'burn' | 'silence' | 'weaken' | 'vulnerable';
  /** guard: this much shield, in place of `power`. */
  shield?: number;
  /** Extra shield-only damage against the player's buckler, × damage. */
  shieldBreak?: number;
  /** Buff to itself: +% damage or + flat defense per stack. */
  buff?: {
    stat: 'damage' | 'defense';
    amount: number;
    cap?: number;
    /**
     * Turns of its own the buff lasts, renewed by each use; when it runs out
     * every stack goes. Omitted, it lasts the rest of the fight.
     */
    turns?: number;
    /** Every living enemy gains it (each tracks its own stacks), not just the user. */
    allies?: boolean;
  };
  /** After the move, regain this share of its starting shield. */
  selfShield?: number;
  /** Usable once per encounter. */
  once?: boolean;
  /** Spends every stack of its type's Anger once the blow lands. */
  spendsAnger?: boolean;
  /**
   * heal: whom it restores (default: the weakest living ally, itself
   * included). guard: `ally` shields the weakest other living ally instead
   * of itself (itself when it fights alone).
   */
  target?: 'self' | 'ally';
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
    | 'attack'
    | 'thrust'
    | 'jab'
    | 'smack'
    | 'slice'
    | 'chop'
    | 'uppercut'
    | 'throw'
    | 'bolt'
    | 'burst'
    | 'shatter'
    | 'fire'
    | 'aim'
    | 'brace'
    | 'roar'
    | 'spin'
    | 'rise'
    | 'parry'
    | 'guard'
    | 'qi';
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
  weapon?:
    | 'blade'
    | 'spear'
    | 'staff'
    | 'knives'
    | 'club'
    | 'gun'
    | 'brush'
    | 'shortsword'
    | 'none';
  /** × the usual figure size. */
  scale?: number;
  /** 0–1; ghostly types are partly see-through. */
  alpha?: number;
  accessory?:
    | 'mask'
    | 'strawhat'
    | 'cap'
    | 'hood'
    | 'topknot'
    | 'horns'
    | 'shield'
    | 'bandana'
    | 'cowl'
    | 'ironhat'
    | 'tallhat';
  /**
   * Clothes on the body (rig/outfits/garb.ts): a ragged hide vest, a short
   * cape with a purse, forearm bands with prayer beads, a breastplate, or a
   * long robe. A few plain shapes each, in the fighter's own colours.
   */
  garb?: 'vest' | 'cloak' | 'bands' | 'plate' | 'robe';
  /**
   * A shield carried on the off-hand while it has shield: a tall one of its
   * own colours, or one of the item shields (`rig/shields.ts`). The round
   * one of its own colours is `accessory: 'shield'`.
   */
  shield?: 'tower' | ShieldId;
  /** How many times its usual size an item shield is drawn (1 if left out). */
  shieldScale?: number;
  /** A thicker chest, neck and limbs. */
  build?: 'burly';
  /**
   * How it stands while it waits its turn (poses/stances.ts `applyStance`):
   * the plain stance with a sword held upright, coiled low, squarely upright
   * with the chest offered, behind its shield, or stooped over a staff. Left
   * out, the usual ready stance.
   */
  stance?: 'basic' | 'crouch' | 'upright' | 'guard' | 'nervous';
  /** Non-human bodies; the default is the stick figure. */
  form?: 'crawler' | 'wisp';
}

export interface EnemyType {
  name: string;
  /** Fighting style shown in gate previews; also picks the figure's colours. */
  role: EnemyDefinition['behavior'];
  /**
   * What stands out about it, for gate previews: it hits hard, acts early, or
   * takes a lot to bring down. Its numbers are in `data/enemies.js`.
   */
  traits?: ('hitsHard' | 'quick' | 'tough')[];
  moves: Record<string, EnemyMove>;
  /** Move ids used in turn, round after round. */
  pattern: string[];
  /** The elite version's own pattern, when it fights differently. */
  elitePattern?: string[];
  /** A boss: its stage is marked on the gate card and opens with its name. */
  boss?: boolean;
  /** The first time it would fall, it rises again with this share of its max Life. */
  revive?: number;
  /**
   * Each hit it takes adds a stack of Anger: +`amount` damage per stack, up
   * to `cap` stacks, until a `spendsAnger` move uses them up.
   */
  anger?: { amount: number; cap: number };
  /** Appearance; generic types use their role's class colours instead. */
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
    moves: {
      strike: strike('Strike'),
      heavy: strike('Heavy strike', 1.7, { motion: 'chop' }),
      brace: { name: 'Brace shield', kind: 'guard', power: 0.5 },
    },
    pattern: ['strike', 'strike', 'heavy', 'brace'],
  },
  qiUser: {
    name: 'Adept',
    role: 'caster',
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
    moves: {
      strike: strike('Strike'),
      heavy: strike('Heavy strike', 1.7, { motion: 'chop' }),
    },
    pattern: ['strike', 'strike', 'heavy'],
  },

  // ---- Human Gateway --------------------------------------------------------
  roadBrigand: {
    name: 'Brigand',
    role: 'striker',
    look: {
      cloth: 0x9a6b3f,
      accent: 0xd8ad72,
      weapon: 'shortsword',
      accessory: 'bandana',
      garb: 'vest',
      stance: 'basic',
    },
    moves: {
      slash: strike('Slash'),
      // A heavy rising cut from low behind him.
      uppercut: strike('Uppercut', 2.2, { motion: 'uppercut' }),
    },
    pattern: ['slash', 'slash', 'uppercut'],
  },
  alleyCutpurse: {
    name: 'Cutpurse',
    role: 'striker',
    look: {
      cloth: 0x5c6b7a,
      accent: 0xa9bccc,
      weapon: 'knives',
      scale: 0.92,
      accessory: 'cowl',
      garb: 'cloak',
      stance: 'crouch',
    },
    traits: ['quick'],
    moves: {
      // Low knife cuts from his crouch.
      twin: strike('Quick cuts', 0.5, { hits: 3, motion: 'slice' }),
      slash: strike('Slash', 1, { motion: 'slice' }),
    },
    pattern: ['twin', 'slash'],
  },
  ironShirt: {
    name: 'Iron Disciple',
    role: 'ward',
    look: {
      cloth: 0xb88a3e,
      accent: 0xf0c983,
      weapon: 'none',
      scale: 1.08,
      garb: 'bands',
      build: 'burly',
      stance: 'upright',
    },
    moves: {
      palm: strike('Palm strike', 1, { motion: 'thrust' }),
      shirt: {
        name: 'Iron shirt',
        kind: 'buff',
        buff: { stat: 'defense', amount: 4, cap: 4 },
        motion: 'brace',
      },
    },
    pattern: ['palm', 'shirt', 'palm'],
  },
  spearGuard: {
    name: 'Guardsman',
    role: 'ward',
    look: {
      cloth: 0x7d8f62,
      accent: 0xcdd99d,
      weapon: 'spear',
      accessory: 'ironhat',
      garb: 'plate',
      shield: 'tower',
      stance: 'guard',
    },
    moves: {
      // A drilled thrust from behind the shield, not a lunge.
      thrust: strike('Spear thrust', 1, { motion: 'jab' }),
      // He guards the others, not himself: kill order matters around him.
      brace: {
        name: 'Shield wall',
        kind: 'guard',
        power: 0.7,
        target: 'ally',
      },
    },
    pattern: ['thrust', 'thrust', 'brace'],
  },
  inkDiviner: {
    name: 'Diviner',
    role: 'caster',
    look: {
      cloth: 0x3b3f6b,
      accent: 0x9aa0e6,
      weapon: 'brush',
      accessory: 'tallhat',
      garb: 'robe',
      stance: 'nervous',
    },
    moves: {
      // His fire lingers, even after he falls.
      ink: {
        name: 'Ink fire',
        kind: 'qi',
        power: 1,
        cost: 8,
        status: 'burn',
        statusTurns: 3,
      },
      // A weak smack: he is no fighter.
      tap: strike('Staff tap', 0.7, { motion: 'smack' }),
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
    moves: {
      mend: {
        name: 'Mend',
        kind: 'heal',
        power: 0.35,
        cost: 15,
        when: { allyBelow: 0.6 },
      },
      // One turn: it lapses whenever she stops needling to mend.
      needle: strike('Numbing needle', 0.8, {
        status: 'weaken',
        statusTurns: 1,
        motion: 'throw',
      }),
    },
    pattern: ['needle'],
  },
  swordForHire: {
    name: 'Mercenary',
    role: 'striker',
    look: { cloth: 0xa33b32, accent: 0xef917a, weapon: 'blade' },
    traits: ['hitsHard'],
    // Paid to finish fights: every blow lands harder on someone already hurt.
    moves: {
      slash: strike('Slash', 1, { finisher: 1.5 }),
      finish: strike('Finishing cut', 1.5, { finisher: 1.5, motion: 'chop' }),
    },
    pattern: ['slash', 'slash', 'finish'],
  },
  fencer: {
    name: 'Fencer',
    role: 'striker',
    look: {
      cloth: 0x2f4a6b,
      accent: 0xb7d3f0,
      weapon: 'blade',
      scale: 0.95,
      accessory: 'topknot',
    },
    traits: ['quick'],
    // Opens on guard, then every third turn: a physical blow into the parry
    // is turned aside and answered. Qi, a guard or a drink pass it safely.
    moves: {
      thrust: strike('Thrust', 1.1, { motion: 'thrust' }),
      parry: {
        name: 'Parry',
        kind: 'stance',
        selfStatus: 'parry',
        // Up until its next turn: one of yours.
        selfStatusTurns: 2,
        riposte: 1.8,
        motion: 'parry',
      },
    },
    pattern: ['parry', 'thrust', 'thrust'],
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
    moves: {
      leech: { name: 'Qi leech', kind: 'drain', power: 1.3 },
      hex: {
        name: 'Hex',
        kind: 'qi',
        power: 0.8,
        cost: 8,
        status: 'silence',
        statusTurns: 1,
      },
      tap: strike('Staff tap', 0.7),
    },
    pattern: ['tap', 'leech', 'hex'],
  },
  wanderingMonk: {
    name: 'Monk',
    role: 'striker',
    look: {
      cloth: 0xd08a3a,
      accent: 0xf6c97f,
      weapon: 'none',
      accessory: 'strawhat',
    },
    moves: {
      shatter: strike('Shattering palm', 1, {
        shieldBreak: 3,
        when: { playerShielded: true },
        motion: 'shatter',
      }),
      palm: strike('Palm strike', 1, { motion: 'thrust' }),
      still: { name: 'Still water', kind: 'guard', shield: 20 },
    },
    pattern: ['palm', 'palm', 'still'],
  },
  // A matchlock marksman: takes aim, open to a counterattack while he does,
  // then fires one shot that hits far harder than he looks. The elite steadies
  // himself first, so that shot is a sure critical hit.
  marksman: {
    name: 'Marksman',
    role: 'striker',
    look: {
      cloth: 0x6b5a3a,
      accent: 0xd9b96a,
      weapon: 'gun',
      accessory: 'topknot',
    },
    traits: ['hitsHard'],
    moves: {
      focus: { name: 'Steady breath', kind: 'focus', motion: 'qi' },
      aim: {
        name: 'Take aim',
        kind: 'aim',
        selfStatus: 'vulnerable',
        motion: 'aim',
      },
      fire: strike('Fire', 2.6, { motion: 'fire' }),
    },
    pattern: ['aim', 'fire'],
    elitePattern: ['focus', 'aim', 'fire'],
  },
  maskedDuelist: {
    name: 'Duelist',
    role: 'striker',
    look: {
      cloth: 0x7a2f4a,
      accent: 0xe6a7c0,
      weapon: 'blade',
      accessory: 'mask',
    },
    traits: ['quick'],
    moves: {
      one: strike('Opening cut'),
      two: strike('Double cut', 0.8, { hits: 2 }),
      three: strike('Triple cut', 0.8, { hits: 3 }),
      rest: { name: 'Catch breath', kind: 'rest' },
    },
    pattern: ['one', 'two', 'three', 'rest'],
  },
  grandmaster: {
    boss: true,
    name: 'Grandmaster',
    role: 'striker',
    look: {
      cloth: 0xe8e2cf,
      accent: 0xe2c25a,
      weapon: 'blade',
      scale: 1.1,
      accessory: 'topknot',
      shield: 'buckler',
    },
    // Set so simple play wins about one fight in eight: the hardest Human stage.
    traits: ['tough'],
    moves: {
      wind: {
        name: 'Second wind',
        kind: 'heal',
        power: 0.3,
        target: 'self',
        once: true,
        // A final fury, not a new fighter: it burns out after 3 turns.
        buff: { stat: 'damage', amount: 0.35, turns: 3 },
        when: { selfBelow: 0.4 },
        motion: 'rise',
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
    boss: true,
    name: 'Captain',
    role: 'ward',
    look: {
      cloth: 0x6b4f2e,
      accent: 0xe0b867,
      weapon: 'spear',
      scale: 1.15,
      accessory: 'cap',
      shield: 'ironShield',
      shieldScale: 1.8,
      stance: 'guard',
    },
    traits: ['tough'],
    moves: {
      jab: strike('Halberd jab', 1, { motion: 'thrust' }),
      brace: { name: 'Brace for the sweep', kind: 'guard', power: 0.6 },
      sweep: strike('Gate-clearing sweep', 2.6, {
        motion: 'chop',
        shieldBreak: 1.5,
      }),
    },
    pattern: ['jab', 'brace', 'sweep'],
  },
  /** Every dance makes her faster flurries hit harder; end it quickly. */
  fanDancer: {
    boss: true,
    name: 'Dancer',
    role: 'striker',
    look: {
      cloth: 0xb2456e,
      accent: 0xf2b6cc,
      weapon: 'knives',
      accessory: 'hood',
    },
    traits: ['tough'],
    moves: {
      flurry: strike('Fan flurry', 0.45, { hits: 3 }),
      dance: {
        name: 'Quickening dance',
        kind: 'buff',
        buff: { stat: 'damage', amount: 0.3, cap: 5 },
        motion: 'spin',
      },
    },
    pattern: ['flurry', 'dance'],
  },
  /** Rings a bell that Silences you, behind a body that shrugs off blades. */
  ironAbbot: {
    boss: true,
    name: 'Iron Abbot',
    role: 'caster',
    look: {
      cloth: 0x8a6a3a,
      accent: 0xd8c17a,
      weapon: 'staff',
      scale: 1.15,
      accessory: 'topknot',
    },
    traits: ['tough'],
    moves: {
      // One turn of Silence per ring: wait it out, then bring Qi.
      bell: {
        name: 'Temple bell',
        kind: 'qi',
        power: 0.8,
        cost: 8,
        status: 'silence',
        statusTurns: 1,
      },
      palm: strike('Iron palm', 1.5),
    },
    pattern: ['bell', 'palm', 'palm', 'palm'],
  },

  // ---- Monster Portal — beasts and spirits ---------------------------------
  venomCrawler: {
    name: 'Crawler',
    role: 'striker',
    look: { cloth: 0x5f7a3a, accent: 0xa6dc5e, form: 'crawler' },
    moves: {
      bite: strike('Venom bite', 1, { status: 'burn' }),
      lunge: strike('Lunge', 1.6, { status: 'burn', motion: 'thrust' }),
    },
    pattern: ['bite', 'bite', 'lunge'],
  },
  graveRevenant: {
    name: 'Revenant',
    role: 'striker',
    look: {
      cloth: 0x6b7a82,
      accent: 0xa6dcd2,
      weapon: 'none',
      alpha: 0.85,
      accessory: 'hood',
    },
    revive: 0.45,
    moves: {
      claw: strike('Grave claw'),
      rend: strike('Rend', 1.7, { motion: 'chop' }),
    },
    pattern: ['claw', 'claw', 'rend'],
  },
  lanternWisp: {
    name: 'Wisp',
    role: 'caster',
    look: { cloth: 0xe9a23b, accent: 0xffe08a, form: 'wisp' },
    // Flickers out of reach after it strikes, so every other turn your
    // attacks pass through it: time your blows for when it glows.
    moves: {
      flicker: { name: 'Flicker', kind: 'qi', power: 1, selfStatus: 'veiled' },
      glare: { name: 'Lantern glare', kind: 'qi', power: 1.3 },
    },
    pattern: ['flicker', 'glare'],
  },
  mountainOgre: {
    name: 'Ogre',
    role: 'striker',
    look: {
      cloth: 0x8a5a3a,
      accent: 0xd09464,
      weapon: 'club',
      scale: 1.3,
      accessory: 'horns',
    },
    traits: ['tough'],
    // Every hit it takes angers it, and the smash spends that anger: a few
    // heavy blows rile it far less than a flurry of light ones.
    anger: { amount: 0.15, cap: 6 },
    moves: {
      club: strike('Club'),
      smash: strike('Ground smash', 1.8, { motion: 'chop', spendsAnger: true }),
    },
    pattern: ['club', 'club', 'smash'],
  },

  // ---- Dark Rift ---------------------------------------------------------------
  riftWarden: {
    name: 'Warden',
    role: 'ward',
    look: {
      cloth: 0x3a4a7a,
      accent: 0x93b4ff,
      weapon: 'none',
      scale: 1.1,
      accessory: 'shield',
    },
    moves: {
      bash: strike('Shield bash', 1, { selfShield: 0.3, motion: 'thrust' }),
      wall: { name: 'Rift wall', kind: 'guard', power: 0.5 },
    },
    pattern: ['bash', 'bash', 'wall'],
  },
  voidOracle: {
    name: 'Oracle',
    role: 'caster',
    look: {
      cloth: 0x2a1f3d,
      accent: 0xb586ff,
      weapon: 'staff',
      alpha: 0.9,
      accessory: 'hood',
    },
    moves: {
      empower: {
        name: 'Void blessing',
        kind: 'buff',
        // Allies surge, then fade before it blesses them again.
        buff: {
          stat: 'damage',
          amount: 0.15,
          cap: 3,
          allies: true,
          turns: 2,
        },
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
    name: 'Shade',
    role: 'striker',
    look: {
      cloth: 0x1a1426,
      accent: 0x9073ff,
      weapon: 'knives',
      alpha: 0.72,
      scale: 0.95,
    },
    traits: ['quick'],
    // Strikes from your own shadow: its blows slip past any shield.
    moves: {
      flurry: strike('Shade flurry', 0.55, { hits: 3, throughShield: true }),
      slash: strike('Shadow cut', 1, { throughShield: true }),
    },
    pattern: ['flurry', 'slash'],
  },
  riftKeeper: {
    boss: true,
    name: 'Rift Keeper',
    role: 'striker',
    look: {
      cloth: 0x241a3a,
      accent: 0xcfa8ff,
      weapon: 'blade',
      scale: 1.25,
      accessory: 'horns',
      shield: 'riftAegis',
    },
    moves: {
      bash: strike('Shield bash', 1, { selfShield: 0.25, motion: 'thrust' }),
      hex: {
        name: 'Void hex',
        kind: 'qi',
        power: 0.9,
        cost: 8,
        status: 'silence',
      },
      flurry: strike('Shade flurry', 0.45, { hits: 3, throughShield: true }),
      leech: { name: 'Void draw', kind: 'drain', power: 1.2 },
    },
    // Cycles the signature moves of the Rift's other three.
    pattern: ['bash', 'hex', 'flurry', 'leech'],
  },
} satisfies Record<string, EnemyType>;
export type EnemyTypeId = keyof typeof enemyTypes;
{
  const issues = validateEnemyData(enemyFile, Object.keys(enemyTypes));
  if (issues.length)
    throw new Error(
      'Invalid enemy content: ' + issues.map((i) => i.message).join('; '),
    );
}

/**
 * A campaign enemy: its type's fixed stats from `data/enemies.js`, normal or
 * elite. An elite is the same fighter with stronger numbers, and says so in
 * its name.
 */
export function enemyStats(
  typeId: EnemyTypeId,
  elite = false,
): EnemyDefinition {
  const t: EnemyType = enemyTypes[typeId],
    entry = enemyData[typeId as keyof typeof enemyData];
  if (!entry) throw new Error(`No stats for enemy type ${typeId}`);
  const d = elite ? entry.elite : entry.normal;
  if (!d) throw new Error(`${typeId} has no elite version`);
  return {
    name: elite ? `Elite ${t.name}` : t.name,
    type: typeId,
    life: d.life,
    mana: d.qi,
    speed: d.speed,
    damage: d.damage,
    defense: d.physicalDefense,
    magicDefense: d.qiResistance,
    shield: d.shield,
    behavior: t.role,
    ...(elite ? { elite: true } : {}),
  };
}
