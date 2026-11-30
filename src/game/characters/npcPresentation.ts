import type { ClassId } from '../../content/phase2';
import type { Motion } from './poses/stances';

export type NpcProp =
  | 'hammer'
  | 'scroll'
  | 'brush'
  | 'bowl'
  | 'bottle'
  | 'staff'
  | 'spear'
  | 'sword';
/**
 * A robed figure (HumanoidRig.drawRobe). `cut` is who wears it: a lady with
 * her hands folded in her sleeves, hair down and a flower in it, or a sage
 * in a scholar's cap with a long beard, holding up an elixir gourd. A
 * physician wears a head cloth and a herb satchel, a steaming bowl of
 * medicine held at the chest. A master is an old teacher: both sleeves
 * hanging, his hands behind his back, a grey topknot and a wooden practice
 * sword at his hip. The colours are the top and its sleeves, the
 * skirt and its fold lines, the trim, and the ties or cords.
 */
export interface Robe {
  kind: 'robe';
  cut: 'lady' | 'sage' | 'physician' | 'master';
  top: number;
  skirt: number;
  fold: number;
  trim: number;
  tie: number;
}
/**
 * A round-bellied cook in an apron and cap, a ladle held up
 * (HumanoidRig.drawCook). The cap band and apron ties take the skin's cloth
 * colour.
 */
export interface Cook {
  kind: 'cook';
  apron: number;
  cap: number;
}
/**
 * A watchman's bamboo hat and short mantle over the standard figure
 * (HumanoidRig.drawMantle, drawWatchHat). The hat stands in for the headband;
 * the sash and whatever is held stay.
 */
export interface Watch {
  kind: 'watch';
  mantle: number;
  hem: number;
  hat: number;
  rim: number;
}
/**
 * An arms dealer, over the standard figure (HumanoidRig.drawDealer): a
 * studded jerkin and a round cap, two sheathed swords crossed on his back,
 * and a third standing point-down on the floor, a hand resting on it.
 */
export interface Dealer {
  kind: 'dealer';
  jerkin: number;
  edge: number;
  cap: number;
}
/**
 * A burly smith, the one outfit worn side-on (HumanoidRig `smith`): the
 * standard figure with a thicker chest and limbs, a leather apron down his
 * front, a short beard, and a sledge for a hammer. The arms are the rig's
 * own, at the usual length, so his work pose still drives them.
 */
export interface Smith {
  kind: 'smith';
  apron: number;
  edge: number;
}
/**
 * A scribe sitting cross-legged, drawn whole (HumanoidRig.drawScribe): a robe
 * over crossed legs, an open scroll across the lap and a brush in one hand,
 * an inkstone and spare scrolls on the floor beside. The headband takes the
 * skin's cloth colour.
 */
export interface Scribe {
  kind: 'scribe';
  robe: number;
  fold: number;
  paper: number;
}
/**
 * A mystic hovering cross-legged off the floor, drawn whole
 * (HumanoidRig.drawMystic): a robe over crossed legs, a hand on each knee
 * in meditation, a long band of silk adrift in a ring behind him and
 * three paper charms hanging in the air. All of it moves, always. The
 * headband takes the skin's cloth colour.
 */
export interface Mystic {
  kind: 'mystic';
  robe: number;
  fold: number;
  silk: number;
  charm: number;
}
/**
 * A clerk seated on the floor behind a low desk, drawn whole
 * (HumanoidRig.drawClerk): spectacles, a robe, a spare brush through his
 * topknot, and both arms forward onto the desk, one hand writing. Only what
 * shows above the desk is drawn: `edge` is how far above his seat, in rig
 * units, the desk's back edge is, and the body stops there. His room object
 * sorts him in front of the desk (`sortY`) so the arms lie over it. The band
 * on his brow takes the skin's cloth colour.
 */
export interface Clerk {
  kind: 'clerk';
  robe: number;
  fold: number;
  trim: number;
  edge: number;
}
/**
 * Heavy armour over the standard figure (HumanoidRig.drawArmour): rows of
 * plates over the chest, shoulder guards, a plated skirt, bracers and
 * greaves. `band` is the colour of the wearer's headband and sash, in place
 * of the skin's cloth colour: it is all that tells two guards apart.
 */
export interface Armour {
  kind: 'armour';
  plate: number;
  trim: number;
  band: number;
}
/** A seated figure's idle habit (HumanoidRig.setHabit). */
export type Habit = 'leg';
/** Clothes worn facing the viewer, in place of some or all of the figure. */
export type Outfit =
  Robe | Cook | Watch | Scribe | Dealer | Smith | Mystic | Clerk | Armour;
/** The Gate Guard's hat and mantle, at his post and away from it. */
const watchman: Watch = {
  kind: 'watch',
  mantle: 0x4f9482,
  hem: 0x356b5d,
  hat: 0xd2ab62,
  rim: 0x9a7a3c,
};
/** The Temple Guards' plates, the same on both; only `band` differs. */
const templePlate = {
  kind: 'armour',
  plate: 0x586b78,
  trim: 0xc9973f,
} as const;
/**
 * How each character is shown, by its room object's id. An object with more
 * than one figure may give a later figure its own entry under `id#index`
 * (`guards#1` is the second Temple Guard); a figure without one uses `id`.
 */
export const npcPresentation: Record<
  string,
  {
    pose: Motion;
    skin: ClassId;
    prop?: NpcProp;
    /** Stands facing the viewer: people who wait on the player. Those
     * busy at a task (reading, forging, meditating) stay side-on. */
    front?: boolean;
    /** Needs `front`: an outfit is only drawn facing the viewer (all but
     * the smith's, which is worn side-on at his anvil). */
    outfit?: Outfit;
    /** Something done now and then while sitting: `leg` rubs a bad leg. */
    habit?: Habit;
  }
> = {
  // The one who mends the player: a physician, medicine in hand.
  keeper: {
    pose: 'watch',
    skin: 'balanced',
    front: true,
    outfit: {
      kind: 'robe',
      cut: 'physician',
      top: 0xdfe7d8,
      skirt: 0xdfe7d8,
      fold: 0x9fb19a,
      trim: 0x4f9482,
      tie: 0x356b5d,
    },
  },
  // The save point: a scribe who writes the player's journey down.
  monk: {
    pose: 'meditate',
    skin: 'balanced',
    front: true,
    outfit: { kind: 'scribe', robe: 0x4f9482, fold: 0x356b5d, paper: 0xf3ead6 },
  },
  // His leg is bad, which he does not say until the end: now and then he
  // rubs it.
  swordsman: { pose: 'meditate', skin: 'shadow', prop: 'sword', habit: 'leg' },
  // The same man once every seal is broken, sitting at ease.
  'swordsman-rested': {
    pose: 'lounge',
    skin: 'shadow',
    prop: 'sword',
    habit: 'leg',
  },
  merchant: {
    pose: 'attend',
    skin: 'balanced',
    front: true,
    outfit: { kind: 'dealer', jerkin: 0x9a5a34, edge: 0x6b3c20, cap: 0x3a2a1c },
  },
  smith: {
    pose: 'work',
    skin: 'warrior',
    prop: 'hammer',
    outfit: { kind: 'smith', apron: 0x7a5236, edge: 0x523521 },
  },
  'field-chronicler': { pose: 'seated-write', skin: 'warrior', prop: 'brush' },
  // The Library's keeper, at the reading desk with his brush.
  archivist: {
    pose: 'meditate',
    skin: 'caster',
    front: true,
    outfit: {
      kind: 'clerk',
      robe: 0x5f7d95,
      fold: 0x3f5669,
      trim: 0xf3ead6,
      edge: 49,
    },
  },
  // The Master Forge's seller of Qi gear, the smith's opposite: hovering
  // cross-legged in deep violet silk, meditating with a hand on each knee,
  // silk and yellow paper charms adrift around him.
  hermit: {
    pose: 'meditate',
    skin: 'caster',
    front: true,
    outfit: {
      kind: 'mystic',
      robe: 0x4a3a78,
      fold: 0x2a2050,
      silk: 0xb9a6e6,
      charm: 0xe8c65a,
    },
  },
  mentor: {
    pose: 'instruct',
    skin: 'balanced',
    front: true,
    outfit: {
      kind: 'robe',
      cut: 'master',
      top: 0x3d4a5c,
      skirt: 0x3d4a5c,
      fold: 0x28323f,
      trim: 0xe6e1d4,
      tie: 0xe6e1d4,
    },
  },
  'food-seller': {
    pose: 'serve',
    skin: 'shadow',
    front: true,
    outfit: { kind: 'cook', apron: 0xefe6d2, cap: 0xf6f1e4 },
  },
  'potion-seller': {
    pose: 'serve',
    skin: 'caster',
    front: true,
    outfit: {
      kind: 'robe',
      cut: 'sage',
      top: 0x2f7480,
      skirt: 0x1f4a55,
      fold: 0x143640,
      trim: 0xe9e0c8,
      tie: 0xb6473c,
    },
  },
  // Two alike in heavy armour: the first wears blue, the second red.
  guards: {
    pose: 'sentry',
    skin: 'balanced',
    prop: 'staff',
    front: true,
    outfit: { ...templePlate, band: 0x4f7fc4 },
  },
  'guards#1': {
    pose: 'sentry',
    skin: 'balanced',
    prop: 'staff',
    front: true,
    outfit: { ...templePlate, band: 0xc8493c },
  },
  'gate-guard': {
    pose: 'sentry',
    skin: 'balanced',
    prop: 'spear',
    front: true,
    outfit: watchman,
  },
  // The same man off duty in the Mentor's Loft: no spear, hands at his sides.
  'guard-visit': {
    pose: 'attend',
    skin: 'balanced',
    front: true,
    outfit: watchman,
  },
  'tea-lady': {
    pose: 'attend',
    skin: 'balanced',
    front: true,
    outfit: {
      kind: 'robe',
      cut: 'lady',
      top: 0xc66882,
      skirt: 0x86354f,
      fold: 0x5c1f35,
      trim: 0xf6dcd2,
      tie: 0xe6b84f,
    },
  },
};
