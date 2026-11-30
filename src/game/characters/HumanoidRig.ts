import Phaser from 'phaser';
import type { EnemyLook } from '../../content/enemies';
import type { ClassId } from '../../content/phase2';
import {
  characterSkins,
  cycleDistance,
  durationOf,
  FOOT,
  groundCues,
  GUARD_LEAD,
  HIT_STOP,
  HIP_HEIGHT,
  hipOffset,
  runCycleDistance,
  samplePose,
  shoulderOffset,
  blendPose,
  type Foot,
  type GroundCue,
  type LegAngles,
  type Limb,
  type Motion,
  type RigPose,
} from './poses';
import {
  contactTimes,
  impactTimes,
  isStrike,
  melee,
  projectileSpeed,
  travelWindow,
} from './strikes';
import { solveLeg, smooth } from './kinematics';
import { approach, frameSeconds } from '../../core/time';
import type {
  Armour,
  Clerk,
  Cook,
  Dealer,
  Habit,
  Mystic,
  NpcProp,
  Outfit,
  Robe,
  Scribe,
  Smith,
  Watch,
} from './npcPresentation';
import { bar, capsule, disc } from './inkShapes';
import {
  ATTENTION_SECONDS,
  FIDGET_PAUSE,
  FIDGET_SECONDS,
  fidgetWave,
  gourdHand,
  HAMMER_SECONDS,
  hammerBlow,
  ladleArm,
  legRub,
  mysticDrift,
  RUB_SECONDS,
  SPEAR_LIFT,
  spearLift,
} from './outfitMotion';

type Point = { x: number; y: number };
/** Phaser types polygon points as Vector2 but reads only x and y. */
const polygon = (points: Point[]) => points as Phaser.Math.Vector2[];
/** A curve from a to b by way of c, as points. */
const curve = (a: Point, c: Point, b: Point, steps = 8): Point[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps,
      u = 1 - t;
    return {
      x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
      y: u * u * a.y + 2 * u * t * c.y + t * t * b.y,
    };
  });
/**
 * The ink layer as the rig draws on it (`rimmed`): a Graphics object with a
 * round-ended line of its own, which is what limbs and trims are made of.
 */
type Pen = Phaser.GameObjects.Graphics & {
  /** Leaves the line and fill styles set to this width and colour. */
  capsule(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    width: number,
    color: number,
    alpha?: number,
  ): Pen;
};
/** A round-ended line through the points. */
const trace = (g: Pen, points: Point[], width: number, color: number) => {
  for (let i = 1; i < points.length; i++)
    g.capsule(
      points[i - 1].x,
      points[i - 1].y,
      points[i].x,
      points[i].y,
      width,
      color,
    );
};
/** The inks of a figure squarely facing the viewer, for clothes drawn on it. */
const INK = 0x101316,
  BODY = 0x232a31,
  LIMB = 0x202529;
/** The sage's elixir gourd, beard and cap pin. */
const SAGE = { gourd: 0xd39a3d, beard: 0xe6e1d3, pin: 0xe3b23c };
/** The dealer's swords: sheath, grip and fittings, bare steel, and his purse. */
const DEALER = {
  sheath: 0x3a2a1c,
  grip: 0xb6473c,
  fitting: 0xc9973f,
  steel: 0xd9dde0,
  purse: 0xc98f3a,
};
/** The old master's wooden practice sword and the pin in his topknot. */
const MASTER = { wood: 0xa67c45, handle: 0x3a2a1c, pin: 0x77543a };
/**
 * The smith's work: where the piece lies on the anvil, in rig units from his
 * feet (he stands at the anvil, see `advanced` in content/world.ts), and the
 * colours of the tongs, the hot iron, its glow and its sparks.
 */
const FORGE = {
  piece: { x: 115, y: -114 },
  tongs: 0x3a3f45,
  hot: 0xd8482a,
  core: 0xffc65a,
  glow: 0xf2a23a,
  spark: 0xffd27a,
};
/** The physician's bowl and its steam, and the herb satchel on its strap. */
const PHYSICIAN = {
  bowl: 0xe9e3cf,
  lip: 0xb9a27c,
  steam: 0xfbf6ea,
  strap: 0x77543a,
  box: 0x8a5f3c,
  clasp: 0xc9973f,
};
/** The shadow line across a guard's breastplate. */
const PLATE = { seam: 0x34444f };
/** The clerk's spectacles and their glint, and his brushes. */
const CLERK = { rim: 0xc9973f, glint: 0xfff8e6, brush: 0x5f4528 };
/** The sheen on the mystic's silk, his charms' edge and mark, his pin. */
const MYSTIC = {
  sheen: 0xe6dcff,
  edge: 0xa8862c,
  mark: 0xb6473c,
  pin: 0xe8c65a,
};
/** The scribe's scroll rollers, inkstone, brush, paper edges and seal cord. */
const SCRIBE = {
  wood: 0x8a5f3c,
  stone: 0x2f2a22,
  brush: 0x5a3a22,
  edge: 0xb9a27c,
  seal: 0xb6473c,
};
/** The cook's ladle and its soup, and the apron's pocket seam and stains. */
const COOK = {
  handle: 0x7a5236,
  ladle: 0x5e3b24,
  soup: 0xd98b3a,
  seam: 0xcdbf9f,
  sauce: 0xc97a3a,
  gravy: 0x8a5a3a,
};
const end = (p: Point, angle: number, length: number): Point => ({
  x: p.x - Math.sin((angle * Math.PI) / 180) * length,
  y: p.y + Math.cos((angle * Math.PI) / 180) * length,
});
/** A point as an x, y pair, for Phaser's triangle helpers. */
const pair = (q: Point): [number, number] => [q.x, q.y];
type Six = [number, number, number, number, number, number];
let motionQuery: MediaQueryList | undefined;
export const reducedMotion = () =>
  document.documentElement.classList.contains('reduced-motion') ||
  // One query object, kept: making a new one each call showed in profiles.
  (motionQuery ??= matchMedia('(prefers-reduced-motion: reduce)')).matches;
/** Whether characters get their pale rim: the Outline setting (see main.ts). */
const outlined = () => document.documentElement.dataset.outline !== 'false';
/** How long a figure's rim takes to grow out or draw in when switched. */
const OUTLINE_SECONDS = 0.16;
/** Pale paper tone for the flash of a struck fighter, impact marks and glints. */
const PAPER = 0xfff6e6;
/**
 * The rim: a pale edge round the whole figure, so near-black ink still reads
 * against dark wood or a textured floor. `px` is how far it reaches past the
 * ink on screen at fight size and `small` at room size; a part counts as
 * figure, and gets a rim, when it is drawn at `solid` alpha or more, which
 * leaves out smears, multiples and glows.
 */
const RIM = { color: 0xf6ecd8, struck: 0x101316, px: 3, small: 2, solid: 0.85 };
/** Seconds an impact mark lasts. */
const BURST_SECONDS = 0.16;
/** Where a blow lands on a fighter, and where a block meets it, in rig units. */
const STRUCK_AT = { x: 34, y: HIP_HEIGHT - 46 },
  BLOCKED_AT = { x: 44, y: HIP_HEIGHT - 72 };
/** Directions (degrees) and lengths of an impact mark's spikes: uneven, so it
 * reads as a brush splash rather than a drawn star. */
const SPIKES: [angle: number, length: number][] = [
  [8, 40],
  [52, 25],
  [98, 34],
  [141, 21],
  [183, 40],
  [229, 24],
  [272, 32],
  [318, 26],
];
/**
 * Trailing cloth (headband tails, sash) is a damped spring on its resting
 * place: it lags the body, streams back in a lunge and overshoots on a stop.
 * `stiffness` pulls it home, `damping` under one lets it swing past.
 */
const CLOTH = { stiffness: 260, damping: 18 };

/**
 * Cycles per second each gait aims for. The stride lengthens with speed to
 * hold it, as a person's does; only once the legs run out of reach does the
 * cadence climb. A walk is about two steps a second, a run about three.
 */
const WALK_CADENCE = 1.15,
  RUN_CADENCE = 1.5;
/** Above this the legs cannot keep up and the feet do skate. */
const MAX_CADENCE = 3.5;
/**
 * Local (unscaled) units per second, about two leg lengths: break into a run
 * above ON, settle back below OFF. Scaling a character up slows it in these
 * units, so a figure drawn larger may walk where a smaller one ran.
 */
const RUN_ON = 215,
  RUN_OFF = 180;
/** Cycles per second of a gait played in place (workshop, contact sheets). */
export const IN_PLACE_CADENCE = { walk: 1.05, run: RUN_CADENCE };
/**
 * Shoulder-to-elbow and elbow-to-wrist lengths. Together about two thirds of
 * the leg, so a hanging hand reaches mid-thigh. Poses are joint angles and
 * scale with these; the few that put a hand on something (bottle to the lips,
 * fist in palm, hands on the knees, arms on the floor) were solved for them.
 */
const UPPER_ARM = 38,
  FOREARM = 36;
/** Period of the idle breathing sine, used to keep the clock from growing. */
const IDLE_PERIOD = (Math.PI * 2) / 1.8;
/**
 * Seconds to turn around. The figure pivots to face the viewer, square and
 * symmetrical, and on round to the new side; the drawing mirrors at the
 * midpoint, where it looks the same either way, so it never visibly flips.
 */
export const TURN_TIME = 0.2;
/** Half-widths of the hips, shoulders and feet when facing the viewer. */
/**
 * Arms for poses held facing the viewer, where the side-on pose would not
 * read: a sentry's hand out on the upright spear beside him, a server's hand
 * raised to the middle of the chest with what they offer.
 */
const FRONT_ARMS: Partial<Record<Motion, { near: Limb; far: Limb }>> = {
  sentry: { near: { upper: -20, lower: -100 }, far: { upper: 9, lower: -6 } },
  serve: { near: { upper: -10, lower: 140 }, far: { upper: 9, lower: -6 } },
};
const FRONT_HIPS = 8,
  FRONT_SHOULDERS = 17,
  FRONT_FEET = 9;
/** Blends two 0xRRGGBB colours. */
const mixColor = (a: number, b: number, t: number) => {
  const c = (shift: number) =>
    Math.round(
      ((a >> shift) & 255) + (((b >> shift) & 255) - ((a >> shift) & 255)) * t,
    ) << shift;
  return c(16) | c(8) | c(0);
};
/**
 * A fast strike is drawn with a smear: the path the weapon swept over the
 * last `SMEAR_SECONDS`, sampled `SMEAR_STEPS` times from the motion itself
 * rather than from past frames, so it is the same shape at any frame rate.
 */
const SMEAR_SECONDS = 0.075,
  SMEAR_STEPS = 9;
/** Hand travel over that window below which nothing is fast enough to smear. */
const SMEAR_MIN = 16,
  SMEAR_FULL = 70;
/** The smear starts this far along the weapon, so it reads as the blade's. */
const SMEAR_ROOT = 0.3;
/** How far each weapon reaches past the hand, for the smear's outer edge. */
const WEAPON_REACH = {
  blade: 65,
  spear: 124,
  staff: 78,
  club: 62,
  knives: 30,
  gun: 108,
};
/** Gestures that give way the moment the character starts moving. */
const GESTURES = new Set<Motion>(['salute', 'purchase']);

/** Screen-space travel of the root during one segment of an action. */
type Travel = {
  to: Point;
  arc: number;
  start: number;
  end: number;
  from?: Point;
};
type Segment = {
  motion: Motion;
  hits?: number;
  travel?: Travel;
  /** Screen distances to each ranged target, for drawing projectiles. */
  ranges?: number[];
  /** Overrides the motion's own length, for held poses such as a rest. */
  duration?: number;
};

/** Procedural stick skeleton. The public interface is shared by combat and travel. */
export class HumanoidRig {
  readonly root: Phaser.GameObjects.Container;
  private shade: Phaser.GameObjects.Ellipse;
  /** The figure's shapes again, a little larger and pale, under the ink. */
  private rim: Phaser.GameObjects.Graphics;
  /** Whether shapes now being drawn belong to the figure (not its effects). */
  private rimming = false;
  /** How much of its rim this figure shows, 0 to 1, easing toward `wanted`. */
  private outline: { shown: number; wanted: number } | null = null;
  private ink: Phaser.GameObjects.Graphics;
  private motion: Motion = 'idle';
  private hits = 1;
  private travel: Travel | undefined;
  private ranges: number[] = [];
  private span: number | undefined;
  private queue: Segment[] = [];
  private armed = false;
  private elapsed = 0;
  private clock = 0;
  private walkClock = 0;
  private stride = 0.85;
  private runStride = 0.4;
  private speed = 0;
  /** In a fight: stands in the ready stance rather than at ease. */
  private alert = false;
  /** Holding aim with a gun between taking aim and firing. */
  private aiming = false;
  /** A shot just went off: smoke at the muzzle when it is next drawn. */
  private smoke = false;
  /** Body points from the last draw, in rig units (see `anchors`). */
  private points?: {
    hips: Point;
    chest: Point;
    shoulder: Point;
    head: Point;
    hand: Point;
    tip?: Point;
  };
  private running = false;
  /** Hurt: never breaks into a run, and dips and leans on each step of one leg. */
  private limping = false;
  private pending: { delay: number; run: () => void }[] = [];
  private origin: ClassId = 'balanced';
  private facing = 1;
  private turn = { from: 1, age: Infinity };
  private placed = false;
  private back = false;
  /** 0 side-on, 1 squarely facing the viewer, mid-turn. */
  private front = 0;
  private walking = false;
  private distance = 0;
  private dead = false;
  private weapon = 'starter';
  /** Enemy appearance; null draws the plain class-coloured figure. */
  private look: EnemyLook | null = null;
  private npcProp: NpcProp | null = null;
  private outfit: Outfit | null = null;
  /** What a seated figure does now and then (the fidget timer runs it). */
  private habit: Habit | null = null;
  /** Whether the player is within reach, eased 0..1: outfits react to it. */
  private attention = { shown: 0, wanted: 0 };
  /**
   * The idle fidget of a dressed figure: seconds until the next one, and how
   * far through the current one (0..1), or -1 between them.
   */
  private fidget = { wait: 2, at: -1 };
  /** How far the watchman has lifted his spear, 0..1 (outfitMotion.ts). */
  private raise = 0;
  /** Where the smith's hammer is in its blow: 0 raised, 1 on the iron. */
  private blow = 0;
  /** Held facing the viewer (see setFacingViewer). */
  private viewer = false;
  private base = { x: 0, y: 0, depth: 10 };
  private legLayer?: {
    root: Phaser.GameObjects.Container;
    ink: Phaser.GameObjects.Graphics;
    rim: Phaser.GameObjects.Graphics;
  };
  private offset: Point = { x: 0, y: 0 };
  private lift = 0;
  /** The current strike's pose `ago` seconds earlier, while one is playing. */
  private past: ((ago: number) => RigPose) | null = null;
  /** Dust, drawn in screen space so it stays where it was kicked up. */
  private fx: Phaser.GameObjects.Graphics;
  private puffs: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    r: number;
    age: number;
    life: number;
  }[] = [];
  /** `elapsed` at the last tick, to catch ground cues that fell in between. */
  private before = 0;
  private seed = 20_011;
  /** Free ends of the headband tails and sash, with their velocities. */
  private cloth: (Point & { vx: number; vy: number })[] = [];
  /** This tick's length in seconds, for the cloth. */
  private step = 0;
  /** Monotonic seconds since this rig was built, for age-based effects. */
  private age = 0;
  private displayed = samplePose('idle', 0, 'balanced');
  private blendFrom = this.displayed;
  private blendAge = 1;
  private blendTime = 0.24;
  private lastMotion: Motion = 'idle';

  constructor(scene: Phaser.Scene) {
    this.root = scene.add.container(0, 0).setDepth(10);
    this.shade = scene.add.ellipse(0, 1, 75, 13, 0x080d13, 0.22);
    this.root.add(this.shade);
    this.rim = scene.add.graphics();
    this.root.add(this.rim);
    this.ink = scene.add.graphics();
    this.root.add(this.ink);
    this.fx = scene.add.graphics();
    this.tick(0);
  }
  setSkin(origin: ClassId) {
    this.origin = origin;
  }
  setWeapon(id: string) {
    this.weapon = id;
  }
  /** Colours, held weapon, accessory and body for an enemy type (or none). */
  setLook(look: EnemyLook | null) {
    this.look = look;
  }
  setNpcProp(prop: NpcProp | null) {
    this.npcProp = prop;
  }
  /** Dresses the figure; an outfit is worn only while it faces the viewer. */
  setOutfit(outfit: Outfit | null) {
    this.outfit = outfit;
  }
  /** Gives a seated figure an idle habit: `leg` rubs a bad leg. */
  setHabit(habit: Habit | null) {
    this.habit = habit;
  }
  /**
   * Tells a dressed figure the player has come within reach, or gone: the
   * cook raises his ladle, the sage lifts his gourd a little. Left alone,
   * they fidget now and then instead.
   */
  setAttentive(on: boolean) {
    this.attention.wanted = on ? 1 : 0;
  }
  /**
   * Stands the figure square to the viewer, the view a turn passes through,
   * and keeps it there: for people who wait on the player rather than walk.
   */
  setFacingViewer(on: boolean) {
    this.viewer = on;
  }
  /**
   * Gives this figure its rim or takes it away, so a scene can pick out the
   * characters that matter now. The rim grows out or draws in over a moment;
   * the first call sets it at once.
   */
  setOutline(on: boolean) {
    const wanted = on ? 1 : 0;
    if (this.outline) this.outline.wanted = wanted;
    else this.outline = { shown: wanted, wanted };
  }
  /** Fighters wait in the ready stance; everyone else stands at ease. */
  setAlert(alert: boolean) {
    this.alert = alert;
  }
  /**
   * How much larger a held weapon draws right now: up to 30% while a blow is
   * being made, growing over its first moments and easing back as it
   * recovers, so a swing stands out from a fighter standing ready.
   */
  private weaponGrowth() {
    if (!isStrike(this.motion)) return 1;
    const ease = (u: number) => {
      const v = Math.min(1, Math.max(0, u));
      return v * v * (3 - 2 * v);
    };
    const d = this.duration(),
      t = this.elapsed;
    return 1 + 0.3 * ease(t / 0.2) * (1 - ease((t - (d - 0.35)) / 0.35));
  }
  /**
   * Where the body is on screen as last drawn: hips, chest, shoulders, head,
   * the lead hand and a held weapon's tip, for effects drawn around it.
   * Fighters drawn whole (the wisp, the crawler) give estimates.
   */
  anchors() {
    const s = this.root.scaleY,
      side = this.ink.scaleX * this.root.scaleX,
      at = (pt: Point) => ({
        x: this.root.x + pt.x * side,
        y: this.root.y + pt.y * s,
      });
    const p = this.points ?? {
      hips: { x: 0, y: HIP_HEIGHT },
      chest: { x: 0, y: HIP_HEIGHT - 26 },
      shoulder: { x: 0, y: HIP_HEIGHT - 54 },
      head: { x: 0, y: HIP_HEIGHT - 88 },
      hand: { x: 30, y: HIP_HEIGHT - 40 },
    };
    return {
      feet: { x: this.root.x, y: this.root.y },
      hips: at(p.hips),
      chest: at(p.chest),
      shoulder: at(p.shoulder),
      head: at(p.head),
      hand: at(p.hand),
      tip: p.tip ? at(p.tip) : undefined,
      scale: s,
      facing: Math.sign(side) || 1,
    };
  }
  /** A marksman between taking aim and firing waits with the gun raised. */
  setAiming(aiming: boolean) {
    this.aiming = aiming;
  }
  /** Cancel fight effects and lower the guard through the existing pose blend. */
  leaveCombat() {
    this.pending = [];
    this.queue = [];
    this.puffs = [];
    this.travel = undefined;
    this.offset = { x: 0, y: 0 };
    this.lift = 0;
    this.dead = false;
    this.alert = false;
    this.motion = 'idle';
    this.armed = false;
    this.blend('idle');
    this.blendTime = 0.35;
  }
  /** Where the character stands when not mid-action, in screen space. */
  get home(): Point {
    return { x: this.base.x, y: this.base.y };
  }
  place(
    x: number,
    y: number,
    scale: number,
    facing = this.facing,
    back = false,
  ) {
    this.base = { x, y, depth: 10 + y / 1000 };
    this.root.setScale(scale);
    this.applyRoot();
    // Turning around is animated; the first placement just faces the way given.
    if (facing !== this.facing && this.placed) {
      // A turn reversed partway picks up from the same moment of the pivot.
      const u = Math.min(1, this.turn.age / TURN_TIME);
      this.turn = {
        from: this.ink.scaleX,
        age: u < 1 ? TURN_TIME * (1 - u) : 0,
      };
    } else if (!this.placed) this.ink.setScale(facing, 1);
    this.placed = true;
    this.facing = facing;
    this.back = back;
  }
  setLimp(on: boolean) {
    this.limping = on;
  }
  locomotion(walking: boolean, distance?: number) {
    this.walking = walking;
    // Actual travel controls the stride, including diagonal motion; room jumps do not.
    this.distance +=
      walking && distance !== undefined ? distance / this.root.scaleX : 0;
    if (walking && (GESTURES.has(this.motion) || this.span !== undefined)) {
      this.queue = [];
      this.settle();
    }
  }
  play(motion: Motion, delay = 0) {
    if (delay) {
      this.pending.push({ delay, run: () => this.play(motion) });
      return;
    }
    // Interrupted away from home (hit mid-action): react, then hop back.
    const away = this.offset.x !== 0 || this.offset.y !== 0;
    this.start(
      away && motion !== 'defeat'
        ? [{ motion }, this.homeward()]
        : [{ motion }],
    );
  }
  /** Keep a looping motion such as `meditate` without restarting it each frame. */
  hold(motion: Motion) {
    if (this.motion !== motion) this.play(motion);
  }
  /** Sit and breathe for `seconds`, then stand again. */
  rest(seconds: number) {
    this.start([{ motion: 'meditate', duration: seconds }]);
  }
  /**
   * Runs a combat action: melee leaps to `reach` (screen offset to the stand-off
   * point), strikes, and hops home; ranged motions fire from where they stand.
   * Returns when each blow lands, in seconds from now, per entry of `ranges`
   * (or a single list for melee).
   */
  perform(
    motion: Motion,
    {
      hits = 1,
      reach,
      ranges = [],
    }: { hits?: number; reach?: Point; ranges?: number[] } = {},
  ): number[][] {
    const leap =
      melee.has(motion) &&
      reach &&
      !reducedMotion() &&
      Math.hypot(reach.x, reach.y) > 30
        ? reach
        : undefined;
    const away = this.offset.x !== 0 || this.offset.y !== 0;
    const segments: Segment[] = [];
    if (leap)
      segments.push({
        motion: 'dash',
        travel: { to: leap, ...travelWindow.dash },
      });
    segments.push({ motion, hits, ranges });
    if (leap || away) segments.push(this.homeward());
    this.start(segments);
    return isStrike(motion)
      ? impactTimes(motion, hits, { leap: !!leap, ranges })
      : [];
  }
  /** True while anything is still playing out, so turns can wait for it. */
  busy() {
    const d = this.duration();
    return (
      this.pending.length > 0 ||
      this.queue.length > 0 ||
      this.offset.x !== 0 ||
      this.offset.y !== 0 ||
      (Number.isFinite(d) && this.elapsed < d)
    );
  }
  /**
   * True until this fighter's last blow has landed: a reaction still on its
   * way, a leap in, or a strike before its final contact. The recovery and
   * the hop home after that do not count.
   */
  striking() {
    if (this.pending.length || this.queue.some((s) => isStrike(s.motion)))
      return true;
    if (!isStrike(this.motion)) return false;
    const contacts = contactTimes(this.motion, this.hits);
    return this.elapsed < contacts[contacts.length - 1] + 0.12;
  }
  setDead(dead: boolean) {
    // Fall after the last blow already on its way, not before it lands.
    if (dead && !this.dead)
      this.play(
        'defeat',
        Math.max(0.3, ...this.pending.map((p) => p.delay + 0.25)),
      );
    if (!dead && this.dead) {
      this.pending = [];
      this.play('idle');
    }
    this.dead = dead;
  }
  private homeward(): Segment {
    return {
      motion: 'retreat',
      travel: { to: { x: 0, y: 0 }, ...travelWindow.retreat },
    };
  }
  private duration() {
    return this.span ?? durationOf(this.motion, this.hits);
  }
  private start(segments: Segment[]) {
    this.armed = segments.some((s) => melee.has(s.motion));
    this.queue = segments.slice(1);
    this.begin(segments[0]);
  }
  private begin(segment: Segment) {
    this.blend(segment.motion);
    this.motion = segment.motion;
    this.hits = segment.hits ?? 1;
    this.span = segment.duration;
    this.ranges = segment.ranges ?? [];
    this.travel = segment.travel && {
      ...segment.travel,
      from: segment.travel.from ?? { ...this.offset },
    };
    this.elapsed = 0;
    this.before = -1;
  }
  private settle() {
    if (this.travel) this.offset = { ...this.travel.to };
    this.motion = 'idle';
    this.hits = 1;
    this.span = undefined;
    this.travel = undefined;
    this.ranges = [];
    this.armed = false;
  }
  private blend(to: Motion) {
    const from = this.lastMotion;
    this.blendFrom = this.displayed;
    this.blendAge = 0;
    this.blendTime =
      from === 'meditate' ||
      to === 'meditate' ||
      from === 'lounge' ||
      to === 'lounge'
        ? 0.45
        : to === 'hit'
          ? 0.07
          : to === 'walk' || to === 'idle' || to === 'run' || to === 'ready'
            ? 0.24
            : 0.14;
    this.lastMotion = to;
  }
  /** Eases both stride scales toward what `speed` needs; `weight` 1 snaps. */
  private retargetStride(speed: number, weight: number) {
    const scale = (distance: (stride: number) => number, cadence: number) =>
      Math.max(
        0,
        Math.min(
          1,
          (speed / cadence - distance(0)) / (distance(1) - distance(0)),
        ),
      );
    this.stride += (scale(cycleDistance, WALK_CADENCE) - this.stride) * weight;
    this.runStride +=
      (scale(runCycleDistance, RUN_CADENCE) - this.runStride) * weight;
  }
  /** Fixed hip and knee angles for a pose, so seated and standing poses blend. */
  private withLegs(p: RigPose): RigPose {
    if (p.legs) return p;
    const hipY = HIP_HEIGHT + p.y;
    const solve = (foot: Foot, near: boolean) =>
      solveLeg(
        foot.x - (p.x + hipOffset(p.twist, near)),
        foot.y - hipY,
        54,
        54,
      );
    return {
      ...p,
      legs: { near: solve(p.feet.near, true), far: solve(p.feet.far, false) },
    };
  }
  /**
   * Sorts the figure as if its feet were at `y` (see `figures` in
   * content/world.ts). Call after `place`, which sorts it by its own feet.
   */
  sortAt(y?: number, legY?: number) {
    if (y !== undefined) {
      this.base.depth = 10 + y / 1000;
      this.applyRoot();
    }
    if (legY === undefined) {
      this.legLayer?.root.destroy(true);
      this.legLayer = undefined;
      return;
    }
    if (!this.legLayer) {
      const { add } = this.root.scene;
      const rim = add.graphics(),
        ink = add.graphics(),
        root = add.container(0, 0, [rim, ink]);
      this.legLayer = { root, ink, rim };
    }
    this.legLayer.root.setDepth(10 + legY / 1000);
  }
  private applyRoot() {
    const away = this.offset.x !== 0 || this.offset.y !== 0;
    this.root
      .setPosition(
        this.base.x + this.offset.x,
        this.base.y + this.offset.y - this.lift * this.root.scaleY,
      )
      .setDepth(this.base.depth + (away ? 0.5 : 0));
  }
  tick(delta: number) {
    const dt = frameSeconds(delta);
    this.step = dt;
    if (this.outline && this.outline.shown !== this.outline.wanted) {
      const { shown, wanted } = this.outline,
        move = reducedMotion() ? 1 : dt / OUTLINE_SECONDS;
      this.outline.shown =
        shown < wanted
          ? Math.min(wanted, shown + move)
          : Math.max(wanted, shown - move);
    }
    // An outfit fidgets in its own way; a habit is a fidget without one.
    const fidgets = this.outfit?.kind ?? (this.habit ? 'rest' : null);
    if (fidgets) {
      const a = this.attention,
        fidget = this.fidget,
        still = reducedMotion(),
        move = still ? 1 : dt / ATTENTION_SECONDS;
      a.shown =
        a.shown < a.wanted
          ? Math.min(a.wanted, a.shown + move)
          : Math.max(a.wanted, a.shown - move);
      if (still) fidget.at = -1;
      else if (fidget.at >= 0) {
        fidget.at += dt / (fidgets === 'rest' ? RUB_SECONDS : FIDGET_SECONDS);
        if (fidget.at >= 1) {
          const [least, more] = FIDGET_PAUSE[fidgets];
          fidget.at = -1;
          fidget.wait = least + this.random() * more;
        }
      } else if (
        // The sellers fidget only when left alone; the watchman has nothing
        // else to do for a visitor, so he shifts his spear either way, and
        // a bad leg aches whoever is there.
        (fidgets !== 'cook' && fidgets !== 'robe' ? true : !a.wanted) &&
        (fidget.wait -= dt) <= 0
      )
        fidget.at = 0;
      this.raise =
        fidgets === 'watch' || fidgets === 'armour' ? spearLift(fidget.at) : 0;
    }
    this.age += dt;
    this.clock = (this.clock + dt) % IDLE_PERIOD;
    this.elapsed += dt;
    this.pending.forEach((p) => (p.delay -= dt));
    const due = this.pending.filter((p) => p.delay <= 0);
    this.pending = this.pending.filter((p) => p.delay > 0);
    due.forEach((p) => p.run());
    while (this.queue.length && this.elapsed >= this.duration()) {
      const over = this.elapsed - this.duration();
      this.begin(this.queue.shift()!);
      this.elapsed = over;
    }
    if (this.motion !== 'defeat' && this.elapsed >= this.duration())
      this.settle();
    if (this.travel) {
      const { from, to, start, end, arc } = this.travel;
      const u = Math.max(
        0,
        Math.min(1, (this.elapsed / this.duration() - start) / (end - start)),
      );
      const e = smooth(u);
      this.offset = {
        x: from!.x + (to.x - from!.x) * e,
        y: from!.y + (to.y - from!.y) * e,
      };
      this.lift = u > 0 && u < 1 ? Math.sin(u * Math.PI) * arc : 0;
    } else this.lift = 0;
    this.applyRoot();
    this.turn.age += dt;
    const turned = reducedMotion() ? 1 : Math.min(1, this.turn.age / TURN_TIME);
    // Mirror only at the midpoint, while the figure faces the viewer.
    this.ink.setScale(turned < 0.5 ? this.turn.from : this.facing, 1);
    this.front = this.viewer ? 1 : Math.sin(Math.PI * smooth(turned));

    // Pick the gait from smoothed travel speed, with hysteresis so it does not
    // flicker between walking and running at the threshold.
    if (this.walking && dt > 0) {
      // Setting off, take the gait and stride the pace calls for at once
      // rather than shuffling a few frames while the average catches up.
      const pace = this.distance / dt,
        setOff = this.speed === 0;
      this.speed += (pace - this.speed) * (setOff ? 1 : approach(dt, 8));
      this.retargetStride(pace, setOff ? 1 : approach(dt, 6));
    } else if (!this.walking) this.speed = 0;
    if (this.running ? this.speed < RUN_OFF : this.speed > RUN_ON)
      this.running = !this.running;
    const motion =
      this.motion !== 'idle'
        ? this.motion
        : this.walking
          ? this.running && !this.limping
            ? 'run'
            : 'walk'
          : this.alert
            ? this.aiming
              ? 'aim'
              : 'ready'
            : 'idle';
    // Workshop gaits run in place; world travel advances one cycle per cycle
    // distance travelled, which is what keeps the planted foot still.
    if (motion === 'walk' || motion === 'run') {
      if (this.walking) {
        const cycle =
          motion === 'run'
            ? runCycleDistance(this.runStride)
            : cycleDistance(this.stride);
        this.walkClock += Math.min(this.distance / cycle, dt * MAX_CADENCE);
      } else this.walkClock += dt * IN_PLACE_CADENCE[motion];
      this.walkClock %= 1;
    }
    this.distance = 0;
    if (motion !== this.lastMotion) this.blend(motion);
    this.blendAge += dt;
    const target = samplePose(
      motion,
      motion === 'walk' || motion === 'run'
        ? this.walkClock
        : durationOf(motion) === Infinity
          ? this.clock
          : this.elapsed,
      this.origin,
      {
        stride: motion === 'run' ? this.runStride : this.stride,
        hits: this.hits,
      },
    );
    const weight = smooth(this.blendAge / this.blendTime);
    // A seated pose sets its leg angles directly; give the other side of the
    // blend explicit angles too, or the legs would snap instead of folding.
    const folding = weight < 1 && (!!this.blendFrom.legs || !!target.legs);
    const p = blendPose(
      folding ? this.withLegs(this.blendFrom) : this.blendFrom,
      folding ? this.withLegs(target) : target,
      weight,
    );
    if (reducedMotion()) {
      // Hold a legible mid-stride contact rather than gliding in the idle pose.
      if (
        motion === 'walk' ||
        motion === 'run' ||
        durationOf(motion) === Infinity
      )
        Object.assign(
          p,
          samplePose(motion === 'run' ? 'walk' : motion, 0, this.origin, {
            stride: this.stride,
          }),
        );
      p.cloth = p.slash = p.glow = 0;
    }
    if (
      this.habit === 'leg' &&
      this.fidget.at >= 0 &&
      (motion === 'meditate' || motion === 'lounge')
    ) {
      // Rubbing the bad leg: he bends to it a little, eyes down, and the
      // hand on that thigh goes along it and back (outfitMotion.ts).
      const { press, stroke } = legRub(this.fidget.at);
      p.spine += 7 * press;
      p.head += 11 * press;
      p.arms.near.upper += -8 * press + 12 * stroke;
      p.arms.near.lower += 9 * press - 21 * stroke;
    }
    this.blow = 0;
    if (this.outfit?.kind === 'smith' && motion === 'work') {
      // He hammers steadily, whoever is there: the arm draws back, then
      // reaches out as the hammer swings over onto the iron (drawNpcProp).
      const blow = reducedMotion() ? 0 : hammerBlow(this.age);
      this.blow = blow;
      if (blow < 0) p.arms.near.lower += 60 * blow;
      else {
        p.arms.near.upper -= 10 * blow;
        p.arms.near.lower += 5 * blow;
      }
    }
    if (this.limping && motion === 'walk') {
      // Weight on the hurt leg (one half of the cycle): the body drops and
      // bends over it, then straightens a little on the good leg.
      const hurt = Math.max(0, Math.sin(this.walkClock * Math.PI * 2));
      p.y += hurt * 6;
      p.lean += 7 + hurt * 7;
    }
    // Smears and multiples need the strike's recent past; a blend or reduced
    // motion leaves them out.
    const hits = this.hits,
      elapsed = this.elapsed;
    this.past =
      isStrike(motion) && weight >= 1 && !reducedMotion()
        ? (ago) =>
            samplePose(motion, Math.max(0, elapsed - ago), this.origin, {
              hits,
            })
        : null;
    this.displayed = p;
    if (!reducedMotion()) {
      for (const cue of groundCues(this.motion, this.hits))
        if (cue.at > this.before && cue.at <= this.elapsed) this.kickUp(cue, p);
      if (this.motion === 'fire') {
        const shot = contactTimes('fire', 1)[0];
        if (shot > this.before && shot <= this.elapsed) this.smoke = true;
      }
    }
    this.before = this.elapsed;
    this.drawDust(dt);
    this.draw(p);
  }
  private random() {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }
  /** Throws up a few puffs of dust where a foot, a body or a blow met the floor. */
  private kickUp(cue: GroundCue, p: RigPose) {
    const s = this.root.scaleX,
      ground = this.base.y + this.offset.y;
    const spots =
      cue.where === 'both'
        ? [p.feet.near.x, p.feet.far.x]
        : cue.where === 'near'
          ? [p.feet.near.x + 6]
          : cue.where === 'far'
            ? [p.feet.far.x]
            : cue.where === 'body'
              ? [p.x - 100, p.x - 45, p.x + 15]
              : [p.x + cue.where];
    for (const spot of spots) {
      const x = this.root.x + spot * this.facing * s;
      for (let i = 0; i < Math.round(2 + 2.5 * cue.size); i++) {
        const side = this.random() < 0.5 ? -1 : 1;
        this.puffs.push({
          x: x + (this.random() - 0.5) * 14 * cue.size * s,
          y: ground - this.random() * 4 * s,
          vx: side * (25 + 70 * this.random()) * cue.size * s,
          vy: -(8 + 34 * this.random()) * cue.size * s,
          r: (6 + 8 * this.random()) * cue.size * s,
          age: 0,
          life: 0.3 + 0.25 * this.random(),
        });
      }
    }
  }
  /** Each puff drifts out, swells and thins: a pale body with an ink edge. */
  private drawDust(dt: number) {
    const g = this.fx
      .clear()
      .setVisible(this.root.visible)
      .setDepth(this.base.depth + 0.6);
    this.puffs = this.puffs.filter((q) => (q.age += dt) < q.life);
    for (const q of this.puffs) {
      const u = q.age / q.life,
        out = (1 - (1 - u) ** 2) * q.life * 0.6,
        fade = (1 - u) ** 1.5,
        x = q.x + q.vx * out,
        y = q.y + q.vy * out,
        r = q.r * (0.5 + 0.9 * u);
      g.fillStyle(0xe9dcc1, 0.55 * fade).fillCircle(x, y, r);
      g.lineStyle(1.5, 0x3a2f25, 0.3 * fade).strokeCircle(x, y, r);
    }
  }
  /**
   * Where each free cloth end is this frame, given where it would rest. The
   * ends are simulated in a frame that travels with the room, so walking, a
   * leap or a lunge all drag them; `anchors` limit how far each can stretch.
   */
  private drag(rest: Point[], anchors: Point[]): Point[] {
    const s = this.root.scaleX || 1,
      ox = ((this.base.x + this.offset.x) / s) * this.facing,
      oy = (this.base.y + this.offset.y) / s - this.lift;
    const steps = Math.max(1, Math.ceil(this.step / 0.02)),
      h = this.step / steps;
    return rest.map((r, i) => {
      const home = { x: ox + r.x, y: oy + r.y };
      let c = this.cloth[i];
      // A first frame, a turn or a change of room: start from rest.
      if (!c || reducedMotion() || Math.hypot(home.x - c.x, home.y - c.y) > 150)
        c = this.cloth[i] = { ...home, vx: 0, vy: 0 };
      for (let k = 0; k < steps && h > 0; k++) {
        c.vx += (CLOTH.stiffness * (home.x - c.x) - CLOTH.damping * c.vx) * h;
        c.vy += (CLOTH.stiffness * (home.y - c.y) - CLOTH.damping * c.vy) * h;
        c.x += c.vx * h;
        c.y += c.vy * h;
      }
      // Cloth has a length: it can trail and bunch, but not come away.
      const a = { x: ox + anchors[i].x, y: oy + anchors[i].y },
        length = Math.hypot(r.x - anchors[i].x, r.y - anchors[i].y),
        d = Math.hypot(c.x - a.x, c.y - a.y) || 1,
        held = Math.max(length * 0.6, Math.min(length * 1.35, d));
      c.x = a.x + ((c.x - a.x) / d) * held;
      c.y = a.y + ((c.y - a.y) / d) * held;
      return { x: c.x - ox, y: c.y - oy };
    });
  }
  /** Torso and near-arm joints of a pose, for drawing its earlier positions. */
  private reachOf(p: RigPose) {
    const hips = { x: p.x, y: HIP_HEIGHT + p.y };
    const chest = end(hips, 180 + p.lean, 26 * (1 + p.squash));
    const shoulder = end(
      chest,
      180 + p.lean + p.spine,
      (28 + p.breath) * (1 + p.squash),
    );
    const head = end(shoulder, 180 + p.lean + p.spine + p.head, 34);
    const origin = {
      x: shoulder.x + shoulderOffset(p.twist, true),
      y: shoulder.y,
    };
    const elbow = end(
      origin,
      p.arms.near.upper + p.lean,
      UPPER_ARM * (1 + p.stretch),
    );
    const fore = p.arms.near.upper + p.arms.near.lower;
    const hand = end(elbow, fore + p.lean, FOREARM * (1 + p.stretch));
    return {
      hips,
      chest,
      shoulder,
      head,
      origin,
      elbow,
      hand,
      dir: p.wrist + fore,
    };
  }
  /**
   * The pose turned toward the viewer by `f`: no lean or twist, arms hanging
   * at the sides, feet planted under the hips. At 1 it is symmetrical, so the
   * mirror at the turn's midpoint does not show.
   */
  private faceViewer(p: RigPose, f: number): RigPose {
    // Both feet plant (negative y is up, so the planted one is the larger)
    // and the hips rise to standing: a pivot on the spot, even mid-stride.
    const keep = 1 - f,
      level = Math.max(p.feet.near.y, p.feet.far.y);
    const foot = (q: Foot, side: number): Foot => ({
      x: q.x * keep + side * FRONT_FEET * f,
      y: q.y * keep + level * f,
      toe: q.toe * keep,
    });
    // Arms hang at the sides unless the pose has something to hold.
    const held = FRONT_ARMS[this.motion],
      // Lifting the spear takes the hand on it straight up with it.
      raise = this.motion === 'sentry' ? this.raise : 0;
    return {
      ...p,
      x: p.x * keep,
      y: p.y * keep,
      lean: p.lean * keep,
      spine: p.spine * keep,
      head: p.head * keep,
      twist: p.twist * keep,
      cloth: p.cloth * keep,
      arms: {
        near: {
          upper:
            p.arms.near.upper * keep +
            ((held?.near.upper ?? -9) - 6 * raise) * f,
          lower:
            p.arms.near.lower * keep +
            ((held?.near.lower ?? 6) - 4.2 * raise) * f,
        },
        far: {
          upper: p.arms.far.upper * keep + (held?.far.upper ?? 9) * f,
          lower: p.arms.far.lower * keep + (held?.far.lower ?? -6) * f,
        },
      },
      feet: { near: foot(p.feet.near, 1), far: foot(p.feet.far, -1) },
    };
  }
  /**
   * The ink layer, wrapped for two jobs. Circles, ellipses and lines drawn
   * through it become plain triangles (inkShapes.ts), which cost a fraction
   * of Phaser's own. And while `rimming` is on, each solid shape is also
   * drawn on the rim layer underneath, grown by `r` on every side: the union
   * of those grown shapes shows as one edge round the silhouette, with no
   * lines where limbs overlap.
   */
  private rimmed(
    ink: Phaser.GameObjects.Graphics,
    r: number,
    color: number,
    rim = this.rim,
  ): Pen {
    rim.fillStyle(color, 1);
    // The styles as last set: a line is drawn as a filled bar in its colour.
    let line = 1,
      lineColor = 0,
      lineAlpha = 1,
      fill = 0,
      fillAlpha = 1;
    const solid = (alpha: number) => this.rimming && alpha >= RIM.solid;
    const edge = (extra = 0) => rim.lineStyle(line + extra + 2 * r, color, 1);
    // A grown outline for a shape with corners: its sides thickened and its
    // corners rounded.
    const around = (points: Point[]) =>
      points.forEach((q, i) => {
        const next = points[(i + 1) % points.length];
        bar(rim, q.x, q.y, next.x, next.y, 2 * r);
        disc(rim, q.x, q.y, r);
      });
    // Drawn here in place of Phaser's own.
    const own: Record<string, (...n: number[]) => void> = {
      lineStyle: (width, c, alpha = 1) => {
        line = width;
        lineColor = c;
        lineAlpha = alpha;
        ink.lineStyle(width, c, alpha);
      },
      fillStyle: (c, alpha = 1) => {
        fill = c;
        fillAlpha = alpha;
        ink.fillStyle(c, alpha);
      },
      // A limb: one round-ended shape on each layer, with no circles of
      // its own to double up at the joints.
      capsule: (x1, y1, x2, y2, width, c, alpha = 1) => {
        if (solid(alpha)) capsule(rim, x1, y1, x2, y2, width + 2 * r);
        line = width;
        lineColor = fill = c;
        lineAlpha = fillAlpha = alpha;
        ink.lineStyle(width, c, alpha).fillStyle(c, alpha);
        capsule(ink, x1, y1, x2, y2, width);
      },
      lineBetween: (x1, y1, x2, y2) => {
        if (solid(lineAlpha)) {
          bar(rim, x1, y1, x2, y2, line + 2 * r);
          disc(rim, x1, y1, line / 2 + r);
          disc(rim, x2, y2, line / 2 + r);
        }
        ink.fillStyle(lineColor, lineAlpha);
        bar(ink, x1, y1, x2, y2, line);
        ink.fillStyle(fill, fillAlpha);
      },
      fillCircle: (x, y, radius) => {
        if (solid(fillAlpha)) disc(rim, x, y, radius + r);
        disc(ink, x, y, radius);
      },
      fillEllipse: (x, y, w, h) => {
        if (solid(fillAlpha)) disc(rim, x, y, w / 2 + r, h / 2 + r);
        disc(ink, x, y, w / 2, h / 2);
      },
      fillTriangle: (...t) => {
        if (solid(fillAlpha)) {
          rim.fillTriangle(...(t as Six));
          around([
            { x: t[0], y: t[1] },
            { x: t[2], y: t[3] },
            { x: t[4], y: t[5] },
          ]);
        }
        ink.fillTriangle(...(t as Six));
      },
      fillPoints: (...a) => {
        const points = a[0] as unknown as Point[];
        if (solid(fillAlpha)) {
          rim.fillPoints(polygon(points), true);
          around(points);
        }
        ink.fillPoints(polygon(points), true);
      },
    };
    // Left to Phaser, with a grown copy on the rim first: the rarer shapes.
    const grow: Record<string, (...n: number[]) => unknown> = {
      strokeCircle: (x, y, radius) =>
        solid(lineAlpha) && edge().strokeCircle(x, y, radius),
      strokeRect: (x, y, w, h) =>
        solid(lineAlpha) && edge().strokeRect(x, y, w, h),
      strokeRoundedRect: (x, y, w, h, radius = 0) =>
        solid(lineAlpha) && edge().strokeRoundedRect(x, y, w, h, radius),
      strokeTriangle: (...t) =>
        solid(lineAlpha) && edge().strokeTriangle(...(t as Six)),
      fillRect: (x, y, w, h) =>
        solid(fillAlpha) && rim.fillRect(x - r, y - r, w + 2 * r, h + 2 * r),
      fillRoundedRect: (x, y, w, h, radius = 0) =>
        solid(fillAlpha) &&
        rim.fillRoundedRect(x - r, y - r, w + 2 * r, h + 2 * r, radius + r),
    };
    const made = new Map<PropertyKey, unknown>();
    const wrapped = new Proxy(ink, {
      get: (target, key) => {
        const ready = made.get(key);
        if (ready) return ready;
        // `capsule` is the pen's own; everything else is a Graphics method.
        const value =
          key === 'capsule' ? () => {} : (Reflect.get(target, key) as unknown);
        if (typeof value !== 'function') return value;
        const mine = own[key as string],
          extra = grow[key as string];
        const method = mine
          ? (...args: unknown[]) => {
              mine(...(args as number[]));
              return wrapped;
            }
          : (...args: unknown[]) => {
              extra?.(...(args as number[]));
              const result = value.apply(target, args) as unknown;
              return result === target ? wrapped : result;
            };
        made.set(key, method);
        return method;
      },
    }) as Pen;
    return wrapped;
  }
  private draw(pose: RigPose) {
    const look = this.look;
    // Mid-turn the figure faces the viewer (not for seated poses).
    const f = pose.legs ? 0 : this.front,
      p = f > 0.001 ? this.faceViewer(pose, f) : pose;
    const alpha = p.alpha * (look?.alpha ?? 1);
    // Three ink values read as depth: near limbs darkest, torso a step lighter
    // so an overlapping near arm still shows a seam, far limbs lightest.
    // For the hit-stop a struck fighter is drawn pale, so the contact frame
    // stands out from every frame around it.
    const struck =
      this.motion === 'hit' &&
      this.elapsed < HIT_STOP + 0.015 &&
      !reducedMotion();
    // The rim keeps to about the same width on screen whatever size the
    // figure is drawn at, and turns dark for the pale hit-stop frame. It
    // fades faster than the ink, so a ghost or a fading figure does not turn
    // pale from the rim layer showing through it.
    const size = Math.abs(this.root.scaleX) || 1;
    this.rim
      .clear()
      .setAlpha(alpha ** 3)
      .setScale(this.ink.scaleX, this.ink.scaleY);
    // A figure's own rim grows out from the ink as it is switched on, which
    // stays one clean edge the whole way (fading it would show the overlaps).
    const rim = this.outline?.shown ?? 1;
    this.rimming = outlined() && rim > 0.02;
    const rimWidth =
      (rim * Math.max(RIM.small, RIM.px * Math.min(1, size))) / size;
    const rimColor = struck ? RIM.struck : RIM.color;
    const g = this.rimmed(this.ink.clear().setAlpha(alpha), rimWidth, rimColor);
    let legs = g;
    if (this.legLayer) {
      const { root, ink, rim } = this.legLayer;
      root
        .setPosition(this.root.x, this.root.y)
        .setScale(this.root.scaleX, this.root.scaleY)
        .setVisible(this.root.visible);
      ink.clear().setAlpha(alpha).setScale(this.ink.scaleX, this.ink.scaleY);
      rim
        .clear()
        .setAlpha(alpha ** 3)
        .setScale(this.ink.scaleX, this.ink.scaleY);
      legs = this.rimmed(ink, rimWidth, rimColor, rim);
    }
    // Facing the viewer, near and far sides are the same distance away, so
    // they converge on one ink and one width.
    const ink = struck ? PAPER : 0x101316,
      body = struck ? 0xf2e8d6 : 0x232a31,
      back = struck ? 0xe4d9c5 : 0x30383d,
      even = mixColor(ink, back, 0.5);
    const black = mixColor(ink, even, f),
      rear = mixColor(back, even, f);
    const width = (near: number, far: number, isNear: boolean) =>
      (isNear ? near : far) + ((near + far) / 2 - (isNear ? near : far)) * f;
    // An armoured guard's headband and sash are his own colour.
    const banded =
      this.outfit?.kind === 'armour' ? this.outfit.band : undefined;
    const accent = banded ?? look?.cloth ?? characterSkins[this.origin].cloth,
      light = look?.accent ?? characterSkins[this.origin].accent;
    const stroke = (a: Point, b: Point, width: number, color = black) =>
      g.capsule(a.x, a.y, b.x, b.y, width, color);
    // The contact shadow stays on the ground under a leap, shrinking and
    // fading with height; hips dropping toward the floor spread and darken it.
    const height = Math.min(1, this.lift / 110);
    this.shade
      .setPosition(p.x * 0.4, 1 + this.lift)
      .setScale((1 + p.y * 0.004) * (1 - height * 0.35), 1 - height * 0.2)
      .setAlpha(
        Math.max(0.08, 0.22 + p.y * 0.0016) * p.alpha * (1 - height * 0.5),
      );
    if (look?.form === 'wisp') {
      this.drawWisp(g, p, accent, light);
      this.rimming = false;
      this.drawShots(g, light);
      return;
    }
    if (look?.form === 'crawler') {
      this.drawCrawler(g, p, accent, light);
      this.rimming = false;
      this.drawShots(g, light);
      return;
    }
    const hips = { x: p.x, y: HIP_HEIGHT + p.y };
    const chest = end(hips, 180 + p.lean, 26 * (1 + p.squash));
    const shoulder = end(
      chest,
      180 + p.lean + p.spine,
      (28 + p.breath) * (1 + p.squash),
    );
    const head = end(shoulder, 180 + p.lean + p.spine + p.head, 34);
    // An outfit is worn only squarely facing the viewer. The cook is drawn
    // whole; a robe goes over the standard figure, its sleeves standing in
    // for the arms. A seated pose never turns (see `f`), so the scribe, who
    // is drawn whole and seated, is worn whenever the figure is held facing
    // the viewer.
    const seated =
      this.viewer &&
      !!pose.legs &&
      (this.outfit?.kind === 'scribe' ||
        this.outfit?.kind === 'mystic' ||
        this.outfit?.kind === 'clerk');
    const outfit = f > 0.999 || seated ? this.outfit : null;
    // Attention eases in and out; a fidget dies away as attention arrives.
    const attention = smooth(this.attention.shown),
      fidget = fidgetWave(this.fidget.at) * (1 - attention);
    if (outfit?.kind === 'cook') {
      this.drawCook(g, outfit, accent, hips, shoulder, head, attention, fidget);
      this.rimming = false;
      return;
    }
    if (outfit?.kind === 'clerk') {
      this.drawClerk(
        g,
        outfit,
        accent,
        hips,
        shoulder,
        head,
        attention,
        fidget,
      );
      this.rimming = false;
      return;
    }
    if (outfit?.kind === 'mystic') {
      this.drawMystic(g, outfit, accent, hips, shoulder, head, attention);
      this.rimming = false;
      return;
    }
    if (outfit?.kind === 'scribe') {
      this.drawScribe(
        g,
        outfit,
        accent,
        hips,
        shoulder,
        head,
        attention,
        fidget,
      );
      this.rimming = false;
      return;
    }
    // The smith's outfit is the one worn side-on: the standard figure with
    // more of it. These widen his limbs, belly, chest and neck.
    const smith = this.outfit?.kind === 'smith' ? this.outfit : null,
      bulk = smith
        ? { arm: 1.4, leg: 1.25, belly: 1.6, chest: 1.85, neck: 1.4 }
        : { arm: 1, leg: 1, belly: 1, chest: 1, neck: 1 };
    const robe = outfit?.kind === 'robe' ? outfit : null,
      watch = outfit?.kind === 'watch' ? outfit : null,
      dealer = outfit?.kind === 'dealer' ? outfit : null,
      // A robe's sleeves and the dealer's own arms stand in for the rig's.
      sleeved = !!robe || !!dealer,
      folded = { x: hips.x, y: hips.y + 3 };
    // The lady dips her head as someone comes up to her, and as they leave;
    // the old master gives the same small nod.
    if (robe?.cut === 'lady' || robe?.cut === 'master')
      head.y += Math.sin(Math.PI * this.attention.shown) * 4;
    const spread = (side: number, offset: number, half: number) =>
      offset + (side * half - offset) * f;
    const nearHip = {
      x: hips.x + spread(1, hipOffset(p.twist, true), FRONT_HIPS),
      y: hips.y,
    };
    const farHip = {
      x: hips.x + spread(-1, hipOffset(p.twist, false), FRONT_HIPS),
      y: hips.y,
    };
    const nearShoulder = {
      x: shoulder.x + spread(1, shoulderOffset(p.twist, true), FRONT_SHOULDERS),
      y: shoulder.y,
    };
    const farShoulder = {
      x:
        shoulder.x +
        spread(-1, shoulderOffset(p.twist, false), FRONT_SHOULDERS),
      y: shoulder.y,
    };
    const leg = (
      hip: Point,
      foot: Foot,
      width: number,
      color: number,
      fixed?: LegAngles,
    ) => {
      const angles = fixed ?? solveLeg(foot.x - hip.x, foot.y - hip.y, 54, 54);
      const bent = end(hip, angles.thigh, 54);
      const ankle = end(bent, angles.thigh + angles.shin, 54);
      // A knee only bends in the side-on plane, so facing the viewer any bend
      // would show as sideways: the knee moves onto the hip-ankle line instead.
      const straight = fixed ? 0 : f;
      const knee = {
        x: bent.x + ((hip.x + ankle.x) / 2 - bent.x) * straight,
        y: bent.y + ((hip.y + ankle.y) / 2 - bent.y) * straight,
      };
      legs.capsule(hip.x, hip.y, knee.x, knee.y, width, color);
      legs.capsule(knee.x, knee.y, ankle.x, ankle.y, width, color);
      // `toe` is degrees of plantarflexion about the ankle: positive points down.
      const toe = (foot.toe * Math.PI) / 180;
      legs.capsule(
        ankle.x,
        ankle.y,
        ankle.x + Math.cos(toe) * FOOT * (1 - f),
        ankle.y + Math.sin(toe) * FOOT * (1 - f),
        width - 1,
        color,
      );
    };
    const arm = (origin: Point, limb: Limb, width: number, color: number) => {
      const elbow = end(
        origin,
        limb.upper + p.lean,
        UPPER_ARM * (1 + p.stretch),
      );
      const hand = end(
        elbow,
        limb.upper + limb.lower + p.lean,
        FOREARM * (1 + p.stretch),
      );
      stroke(origin, elbow, width, color);
      stroke(elbow, hand, width, color);
      g.fillStyle(color, 1).fillCircle(hand.x, hand.y, width * 0.66);
      return hand;
    };
    // Where the body and striking arm were over the last few hundredths of a
    // second. When they have moved far, earlier positions are drawn faintly
    // (multiples) and the weapon's path is filled in (a smear), which is what
    // lets a three-frame blow read as an arc instead of a jump cut.
    const now = this.reachOf(p);
    const before = this.past
      ? Array.from({ length: SMEAR_STEPS }, (_, j) =>
          this.reachOf(this.past!(((j + 1) * SMEAR_SECONDS) / SMEAR_STEPS)),
        )
      : [];
    const path = [now, ...before];
    const travel = before.reduce(
      (sum, q, j) =>
        sum + Math.hypot(q.hand.x - path[j].hand.x, q.hand.y - path[j].hand.y),
      0,
    );
    const fast = Math.max(
      0,
      Math.min(1, (travel - SMEAR_MIN) / (SMEAR_FULL - SMEAR_MIN)),
    );
    if (fast > 0) {
      // The body's own multiples, only when the whole figure lunged.
      const oldest = before[before.length - 1];
      if (Math.hypot(oldest.hips.x - hips.x, oldest.hips.y - hips.y) > 9)
        for (const [j, alpha] of [
          [8, 0.07],
          [4, 0.14],
        ] as const) {
          const q = before[j];
          g.lineStyle(20, body, alpha * fast)
            .lineBetween(q.hips.x, q.hips.y, q.chest.x, q.chest.y)
            .lineBetween(q.chest.x, q.chest.y, q.shoulder.x, q.shoulder.y);
          g.fillStyle(black, alpha * fast).fillCircle(q.head.x, q.head.y, 21);
        }
    }
    // The swords on the dealer's back go behind everything.
    if (dealer) this.drawDealerBack(g, shoulder);
    leg(farHip, p.feet.far, width(16, 14, false) * bulk.leg, rear, p.legs?.far);
    const backHand = sleeved
      ? folded
      : arm(farShoulder, p.arms.far, width(14, 12, false) * bulk.arm, rear);
    // The Keeper's near arm also sits behind the torso.
    const restingHand =
      this.motion === 'watch' && !sleeved
        ? arm(nearShoulder, p.arms.near, width(14, 12, true), black)
        : null;
    if (look?.accessory === 'shield') {
      g.fillStyle(accent, 1).fillCircle(backHand.x, backHand.y, 24);
      g.lineStyle(4, light, 1).strokeCircle(backHand.x, backHand.y, 24);
      g.fillStyle(light, 1).fillCircle(backHand.x, backHand.y, 6);
    }
    stroke(farHip, nearHip, 16, body);
    leg(
      nearHip,
      p.feet.near,
      width(16, 14, true) * bulk.leg,
      black,
      p.legs?.near,
    );
    // A squashed torso spreads and a stretched one thins, keeping its mass.
    const girth = 1 - p.squash * 0.7;
    stroke(hips, chest, 21 * girth * bulk.belly, body);
    stroke(chest, shoulder, 20 * girth * bulk.chest, body);
    stroke(shoulder, head, 11 * bulk.neck, body);
    // The smith's belt goes round the whole of him, and the apron hangs
    // over it down his front, under the arm that swings the hammer.
    if (smith) {
      stroke(
        { x: hips.x - 13, y: hips.y - 4 },
        { x: hips.x + 13, y: hips.y - 4 },
        8,
        accent,
      );
      this.drawSmithApron(g, smith, hips, shoulder);
    }
    // A mantle lies over the shoulders and under the arm that holds the spear.
    if (watch) this.drawMantle(g, watch, shoulder);
    if (dealer) this.drawDealer(g, dealer, hips, shoulder, fidget);
    const armour = outfit?.kind === 'armour' ? outfit : null;
    if (armour)
      this.drawArmour(g, armour, hips, shoulder, [
        [nearHip, p.feet.near],
        [farHip, p.feet.far],
      ]);
    // Multiples of the striking arm, oldest and faintest first.
    if (fast > 0)
      for (const [j, alpha] of [
        [8, 0.1],
        [5, 0.2],
        [2, 0.32],
      ] as const) {
        const q = before[j];
        g.lineStyle(14, black, alpha * fast)
          .lineBetween(q.origin.x, q.origin.y, q.elbow.x, q.elbow.y)
          .lineBetween(q.elbow.x, q.elbow.y, q.hand.x, q.hand.y);
        g.fillStyle(black, alpha * fast).fillCircle(q.hand.x, q.hand.y, 9);
      }
    const hand =
      restingHand ??
      (sleeved
        ? folded
        : arm(
            nearShoulder,
            p.arms.near,
            width(14, 12, true) * bulk.arm,
            black,
          ));
    if (armour)
      // A bracer on each forearm, from below the elbow to the wrist.
      for (const [origin, limb, wrist] of [
        [nearShoulder, p.arms.near, hand],
        [farShoulder, p.arms.far, backHand],
      ] as const) {
        const elbow = end(
            origin,
            limb.upper + p.lean,
            UPPER_ARM * (1 + p.stretch),
          ),
          along = (t: number): Point => ({
            x: elbow.x + (wrist.x - elbow.x) * t,
            y: elbow.y + (wrist.y - elbow.y) * t,
          });
        trace(g, [along(0.3), along(0.72)], 16, armour.plate);
      }
    if (armour)
      // A guard on each shoulder, over the top of the arm.
      for (const s of [-1, 1])
        g.fillStyle(armour.plate, 1).fillEllipse(
          shoulder.x + s * 21,
          shoulder.y + 1,
          25,
          19,
        );
    if (robe) this.drawRobe(g, robe, hips, shoulder, head, attention, fidget);
    // Small accessories carry class color without turning the silhouette into clothing.
    const headwear =
      look?.accessory === 'hood' ||
      look?.accessory === 'strawhat' ||
      look?.accessory === 'cap';
    // Headband and sash: the knot swings round behind the head and the tails
    // hang either side of it while the figure faces the viewer.
    const flutter = p.cloth;
    const knot = { x: head.x - 17 * (1 - f), y: head.y };
    const lerp = (a: Point, b: Point): Point => ({
      x: a.x + (b.x - a.x) * f,
      y: a.y + (b.y - a.y) * f,
    });
    const [upperTail, lowerTail, sashEnd] = this.drag(
      [
        lerp(
          { x: head.x - 42, y: head.y + 7 + flutter },
          { x: head.x - 11, y: head.y + 25 },
        ),
        lerp(
          { x: head.x - 37, y: head.y + 17 - flutter },
          { x: head.x + 11, y: head.y + 25 },
        ),
        // Facing the viewer the sash is knotted at one hip and its end
        // hangs there, not down the middle.
        lerp(
          { x: hips.x - 25, y: hips.y + 16 + flutter },
          {
            x: hips.x + 13,
            y: hips.y + 19,
          },
        ),
      ],
      [knot, knot, hips],
    );
    const tails = () => {
      stroke(knot, upperTail, 4, accent);
      stroke(knot, lowerTail, 3, accent);
    };
    // Behind the head once it has turned past side-on.
    if (!headwear && !robe && !watch && !dealer && f >= 0.5) tails();
    g.fillStyle(ink, 1).fillCircle(head.x, head.y, 21);
    // The smith's short beard, the same ink as his head.
    if (smith)
      g.fillStyle(ink, 1).fillTriangle(
        head.x + 20,
        head.y + 6,
        head.x + 4,
        head.y + 15,
        head.x + 15,
        head.y + 30,
      );
    if (robe) this.drawRobeHead(g, robe, head, fidget);
    else if (watch) this.drawWatchHat(g, watch, head);
    else if (dealer) this.drawDealerCap(g, dealer, head);
    else if (!headwear) {
      stroke(
        { x: head.x - 19, y: head.y - 3 + f },
        { x: head.x + 19, y: head.y - 1 - f },
        7,
        accent,
      );
      if (f < 0.5) tails();
    }
    this.drawAccessory(g, head, accent, light, black);
    if (smith)
      // His belt is already on, under the apron: only its end hangs behind.
      stroke({ x: hips.x - 12, y: hips.y - 2 }, sashEnd, 5, accent);
    else if (!robe && !dealer) {
      // Over armour the sash goes right round the plates and ties at their
      // edge, not just across the body underneath.
      const girth = armour ? 11 : 0;
      stroke(
        { x: hips.x - 8 - 2 * f - girth, y: hips.y - 4 },
        { x: hips.x + 8 + 2 * f + girth, y: hips.y - 4 },
        armour ? 9 : 8,
        accent,
      );
      // Side-on the end trails from the middle of the back; facing the
      // viewer it hangs from a knot at the hip, with a shorter end beside it.
      const tie = { x: hips.x + (10 + girth * 0.7) * f, y: hips.y - 3 * f },
        tail = { x: sashEnd.x + girth * 0.7, y: sashEnd.y };
      stroke(tie, tail, 5, accent);
      if (f > 0.5) {
        stroke(tie, { x: tail.x - 5, y: tail.y - 7 }, 4, accent);
        g.fillStyle(accent, 1).fillCircle(tie.x, tie.y, 5);
      }
    }
    if (this.back)
      g.fillStyle(accent).fillCircle(head.x - 15 * (1 - f), head.y, 4);
    this.drawNpcProp(g, hand, backHand);
    let tip: Point | undefined;
    let reach = 0;
    if (p.bottle) {
      g.fillStyle(accent).fillRoundedRect(hand.x - 6, hand.y - 10, 12, 18, 3);
      g.fillStyle(0xf5e7cc).fillRect(hand.x - 3, hand.y - 14, 6, 5);
    } else {
      const kind = look?.weapon ?? (this.weapon === 'none' ? 'none' : 'blade');
      const held = look?.weapon ? true : this.armed;
      if (held && kind !== 'none' && !p.palm) {
        const dir = p.wrist + p.arms.near.upper + p.arms.near.lower;
        // Swung, a weapon draws a size larger: the eye goes to it.
        const k = this.weaponGrowth(),
          w = 1 + (k - 1) * 0.6;
        reach = WEAPON_REACH[kind] * k;
        if (kind === 'blade') {
          tip = end(hand, dir, 65 * k);
          stroke(hand, tip, 5 * w, accent);
        } else if (kind === 'spear') {
          tip = end(hand, dir, 105 * k);
          stroke(end(hand, dir + 180, 30 * k), tip, 4 * w, 0x7b5b38);
          const point = end(hand, dir, 124 * k);
          g.fillStyle(light, 1).fillTriangle(
            point.x,
            point.y,
            ...pair(end(tip, dir + 90, 6 * w)),
            ...pair(end(tip, dir - 90, 6 * w)),
          );
        } else if (kind === 'staff') {
          tip = end(hand, dir, 78 * k);
          stroke(end(hand, dir + 180, 42 * k), tip, 6 * w, 0x6b4a2b);
          g.fillStyle(light, 1).fillCircle(tip.x, tip.y, 6 * w);
        } else if (kind === 'gun') {
          // A crude matchlock: one thick, dull iron tube on a short block of
          // wood, nothing else but the glowing match cord at the lock.
          tip = end(hand, dir, 108 * k);
          stroke(
            end(hand, dir + 180, 28 * k),
            end(hand, dir, 10 * k),
            14 * w,
            0x4a3322,
          );
          // The barrel is a box, so the muzzle ends flat, not rounded.
          const back = end(hand, dir + 180, 2);
          g.fillStyle(0x3b3631, 1).fillPoints(
            polygon([
              end(back, dir + 90, 5.5 * w),
              end(tip, dir + 90, 5.5 * w),
              end(tip, dir - 90, 5.5 * w),
              end(back, dir - 90, 5.5 * w),
            ]),
            true,
          );
          // The match cord flares through the wind-up of a shot: the tell.
          const lit =
            this.motion === 'fire' && !reducedMotion()
              ? Math.min(1, this.elapsed / contactTimes('fire', 1)[0])
              : 0;
          if (lit > 0 && lit < 1)
            g.fillStyle(0xffc46a, 0.35 * lit).fillCircle(
              ...pair(end(hand, dir, 4)),
              6 + 10 * lit,
            );
          g.fillStyle(0xe0603a, 1).fillCircle(
            ...pair(end(hand, dir, 4)),
            3 + 2 * lit,
          );
          this.muzzleFlash(g, tip, dir);
        } else if (kind === 'club') {
          tip = end(hand, dir, 55 * k);
          stroke(hand, tip, 9 * w, 0x5b4029);
          g.fillStyle(0x5b4029, 1).fillCircle(tip.x, tip.y, 10 * w);
        } else {
          // Twin knives: one in each hand.
          tip = end(hand, dir, 30 * k);
          stroke(hand, tip, 4 * w, light);
          stroke(
            backHand,
            end(
              backHand,
              p.wrist + p.arms.far.upper + p.arms.far.lower,
              26 * k,
            ),
            4 * w,
            light,
          );
        }
      }
    }
    // The figure ends here; what follows are effects, which get no rim.
    this.rimming = false;
    this.points = { hips, chest, shoulder, head, hand, tip };
    // The smear: the area the weapon swept, brightest where it is now, with
    // a heavier line along the path of its tip. A slash or chop fills a
    // crescent; a thrust, which sweeps no area, thickens into a lance.
    if (tip && reach && fast > 0) {
      const live = fast * (0.35 + 0.65 * Math.min(1, p.slash * 1.5));
      // The snap covers most of its arc in its last frame, so each sampled
      // step is divided again by how far the weapon turned across it; the
      // crescent then curves instead of showing a corner per sample.
      const edge: { root: Point; tip: Point; age: number }[] = [];
      const at = (hand: Point, dir: number, age: number) =>
        edge.push({
          root: end(hand, dir, reach * SMEAR_ROOT),
          tip: end(hand, dir, reach),
          age,
        });
      for (let j = 0; j < path.length - 1; j++) {
        const a = path[j],
          b = path[j + 1],
          turn = ((((b.dir - a.dir) % 360) + 540) % 360) - 180,
          parts = Math.max(1, Math.ceil(Math.abs(turn) / 7));
        for (let i = 0; i < parts; i++) {
          const u = i / parts;
          at(
            {
              x: a.hand.x + (b.hand.x - a.hand.x) * u,
              y: a.hand.y + (b.hand.y - a.hand.y) * u,
            },
            a.dir + turn * u,
            (j + u) / (path.length - 1),
          );
        }
      }
      const oldest = path[path.length - 1];
      at(oldest.hand, oldest.dir, 1);
      for (let j = 0; j < edge.length - 1; j++) {
        const a = edge[j],
          b = edge[j + 1],
          fade = (1 - a.age) ** 1.6;
        g.fillStyle(light, 0.46 * fade * live)
          .beginPath()
          .moveTo(a.root.x, a.root.y)
          .lineTo(a.tip.x, a.tip.y)
          .lineTo(b.tip.x, b.tip.y)
          .lineTo(b.root.x, b.root.y)
          .closePath()
          .fillPath();
        g.lineStyle(1 + 9 * fade, light, 0.85 * fade * live).lineBetween(
          a.tip.x,
          a.tip.y,
          b.tip.x,
          b.tip.y,
        );
      }
    }
    // Wind-up tells. A heavy cut glints at the top of its wind-up: a
    // four-point star on the weapon that swells and is gone before the blow.
    if (p.glint > 0.02) {
      const at = tip ?? hand,
        size = 22 * p.glint ** 2,
        alpha = Math.min(1, p.glint * 1.6);
      g.fillStyle(PAPER, alpha)
        .fillTriangle(
          at.x - size,
          at.y,
          at.x + size,
          at.y,
          at.x,
          at.y - size * 0.16,
        )
        .fillTriangle(
          at.x - size,
          at.y,
          at.x + size,
          at.y,
          at.x,
          at.y + size * 0.16,
        )
        .fillTriangle(
          at.x,
          at.y - size,
          at.x,
          at.y + size,
          at.x - size * 0.16,
          at.y,
        )
        .fillTriangle(
          at.x,
          at.y - size,
          at.x,
          at.y + size,
          at.x + size * 0.16,
          at.y,
        )
        .fillCircle(at.x, at.y, size * 0.22);
    }
    // Qi being gathered streams in toward the hands, faster and brighter as
    // the release nears, inside a ring that closes on them.
    if (p.charge > 0.02) {
      const strength = Math.min(1, p.charge * 1.5),
        motes = 7;
      for (let i = 0; i < motes; i++) {
        const f = (p.charge * 1.6 + i / motes + this.age * 0.9) % 1,
          angle = i * (360 / motes) + f * 50,
          mote = end(hand, angle, 70 * (1 - f) + 6);
        g.lineStyle(2, light, strength * (0.2 + 0.6 * f)).lineBetween(
          mote.x,
          mote.y,
          ...pair(end(mote, angle, 4 + 9 * (1 - f))),
        );
        g.fillStyle(light, strength * (0.3 + 0.7 * f)).fillCircle(
          mote.x,
          mote.y,
          2 + 3 * f,
        );
      }
      g.lineStyle(2, light, 0.4 * strength).strokeCircle(
        hand.x,
        hand.y,
        12 + 30 * (1 - p.charge),
      );
    }
    // Impact marks, on the fighter that takes the blow: a splash of pale
    // spikes where a hit lands, a pair of arcs where a block meets it.
    if (!reducedMotion()) {
      const hit = this.motion === 'hit' ? this.elapsed / BURST_SECONDS : 1,
        blocked =
          this.motion === 'guard'
            ? (this.elapsed - GUARD_LEAD * durationOf('guard')) / BURST_SECONDS
            : 1;
      if (hit < 1) {
        const out = 1 - (1 - hit) ** 3,
          fade = (1 - hit) ** 0.6;
        for (const [angle, length] of SPIKES) {
          const base = end(STRUCK_AT, angle, 5 + 24 * out),
            point = end(base, angle, length * (1 - out * 0.7)),
            half = 7.5 * (1 - hit);
          g.fillStyle(PAPER, fade).fillTriangle(
            ...pair(end(base, angle + 90, half)),
            ...pair(end(base, angle - 90, half)),
            point.x,
            point.y,
          );
          g.lineStyle(1.5, 0x101316, 0.45 * fade).lineBetween(
            base.x,
            base.y,
            point.x,
            point.y,
          );
        }
        g.fillStyle(PAPER, 0.9 * (1 - hit)).fillCircle(
          STRUCK_AT.x,
          STRUCK_AT.y,
          15 * (1 - out),
        );
      }
      if (blocked >= 0 && blocked < 1) {
        const out = 1 - (1 - blocked) ** 3;
        for (const [radius, reach] of [
          [12, 22],
          [22, 32],
        ]) {
          g.lineStyle(1 + 4 * (1 - blocked), PAPER, 1 - blocked)
            .beginPath()
            .arc(
              BLOCKED_AT.x - 8,
              BLOCKED_AT.y,
              radius + reach * out,
              -0.9,
              0.9,
            )
            .strokePath();
          g.lineStyle(1.2, 0x101316, 0.4 * (1 - blocked))
            .beginPath()
            .arc(
              BLOCKED_AT.x - 8,
              BLOCKED_AT.y,
              radius + reach * out + 3,
              -0.9,
              0.9,
            )
            .strokePath();
        }
      }
    }
    if (p.glow > 0) {
      g.lineStyle(3, light, p.glow);
      g.beginPath();
      g.moveTo(backHand.x, backHand.y);
      g.lineTo((hand.x + backHand.x) / 2, Math.min(hand.y, backHand.y) - 15);
      g.lineTo(hand.x, hand.y);
      g.strokePath();
      g.fillStyle(accent, p.glow * 0.3).fillCircle(hand.x, hand.y, 17);
    }
    this.drawShots(g, light);
  }
  /**
   * A robe over the forward-facing figure, drawn after the body and before
   * the head: a top with wide sleeves over a long skirt, the legs showing
   * only as the feet under the hem. The lady's cut folds the hands inside
   * the sleeves, with hair down the back and a braid over one shoulder; the
   * sage's hangs one sleeve and raises the other arm to hold up an elixir
   * gourd, under a scholar's cap; `attention` (0..1) lifts the gourd a little
   * for someone at the stall, and `fidget` (-1..1) stirs the lady's sleeves. Cloth is the one place a figure carries more
   * colour than its accent.
   */
  private drawRobe(
    g: Pen,
    robe: Robe,
    hips: Point,
    shoulder: Point,
    head: Point,
    attention: number,
    fidget: number,
  ) {
    const x = hips.x,
      lady = robe.cut === 'lady';
    const at = (dx: number, y: number): Point => ({ x: x + dx, y });
    const from = (o: Point, dx: number, dy: number): Point => ({
      x: o.x + dx,
      y: o.y + dy,
    });
    const line = (points: Point[], width: number, color: number) =>
      trace(g, points, width, color);
    if (lady)
      // Hair, behind everything: it shows either side of the neck.
      g.fillStyle(INK, 1).fillRoundedRect(
        head.x - 19,
        head.y,
        38,
        shoulder.y + 14 - head.y,
        6,
      );
    else if (robe.cut === 'sage')
      // The cap sits behind the head, which rounds off its lower edge.
      g.fillStyle(INK, 1).fillPoints(
        polygon([
          from(head, -16, -13),
          ...curve(
            from(head, -13, -34),
            from(head, 0, -40),
            from(head, 13, -34),
          ),
          from(head, 16, -13),
        ]),
        true,
      );
    if (robe.cut === 'master') {
      // A wooden practice sword at the hip, most of it behind the robe.
      line([at(-44, hips.y + 57), at(-16, hips.y - 13)], 6, MASTER.wood);
      line([at(-16, hips.y - 13), at(-10, hips.y - 29)], 6, MASTER.handle);
    }
    line([at(0, hips.y - 6), shoulder], 22, robe.top);
    // The skirt flares from the waist to a curved hem just off the floor.
    const waist = hips.y - 8,
      hem = -12;
    const side = (s: number) =>
      curve(at(s * 11, waist), at(s * 24, -60), at(s * 33, hem));
    g.fillStyle(robe.skirt, 1).fillPoints(
      polygon([
        ...side(-1),
        ...curve(at(-33, hem), at(0, 0), at(33, hem)).slice(1, -1),
        ...side(1).reverse(),
      ]),
      true,
    );
    line(curve(at(-4, hips.y + 8), at(-8, -54), at(-13, -17)), 1.6, robe.fold);
    line(curve(at(5, hips.y + 8), at(9, -54), at(15, -16)), 1.6, robe.fold);
    line(curve(at(-29.5, -19), at(0, -7), at(29.5, -19)), 4, robe.trim);
    line(curve(at(-29, -28), at(0, -16), at(29, -28)), 1.5, robe.trim);
    const collar = () =>
      line(
        [from(shoulder, -8, -3), from(shoulder, 0, 19), from(shoulder, 8, -3)],
        3,
        robe.trim,
      );
    if (lady) {
      // Sash ties hang from under the folded sleeves.
      line(
        curve(at(-2, hips.y + 2), at(-4, hips.y + 24), at(-2, hips.y + 44)),
        4,
        robe.tie,
      );
      line(
        curve(at(3, hips.y + 2), at(8, hips.y + 22), at(8, hips.y + 38)),
        4,
        robe.tie,
      );
      for (const s of [-1, 1]) {
        // Left alone, now and then she shakes out her sleeves.
        const tip = at(s * 32 + 3 * fidget, hips.y + 36 - Math.abs(fidget) * 2),
          opening = curve(tip, at(s * 15, hips.y + 26), at(s, hips.y + 4));
        g.fillStyle(robe.top, 1).fillPoints(
          polygon([
            from(shoulder, s * 11, -5),
            ...curve(from(shoulder, s * 30, 34), at(s * 35, hips.y + 6), tip),
            ...opening.slice(1),
            at(s, hips.y - 12),
          ]),
          true,
        );
        line(opening, 3, robe.trim);
      }
      collar();
      g.fillStyle(INK, 1).fillCircle(x, hips.y + 3, 5);
      line(
        curve(
          from(head, 16, 12),
          from(head, 20, 36),
          from(head, 14 + 2 * fidget, 62),
        ),
        7,
        INK,
      );
      g.fillStyle(robe.trim, 1).fillRoundedRect(
        head.x + 9,
        head.y + 58,
        10,
        5,
        2,
      );
      return;
    }
    if (robe.cut === 'master') {
      // Both sleeves hang, the hands out of sight behind his back; left
      // alone, the cuffs stir a little now and then.
      for (const s of [-1, 1]) {
        const cuff = at(s * (37 + 2 * fidget), hips.y + 28);
        g.fillStyle(robe.top, 1).fillPoints(
          polygon([
            from(shoulder, s * 11, -7),
            ...curve(from(shoulder, s * 31, 30), at(s * 39, hips.y + 4), cuff),
            ...curve(
              at(s * 19, hips.y + 24),
              at(s * 14, hips.y + 4),
              from(shoulder, s * 12, 36),
            ),
          ]),
          true,
        );
        line([cuff, at(s * 19, hips.y + 24)], 3, robe.trim);
      }
      line([at(-11, waist), at(11, waist)], 6, robe.trim);
      line([at(5, hips.y - 6), at(8, hips.y + 18)], 4, robe.tie);
      collar();
      return;
    }
    // One sleeve hangs at his side, the hand just showing below the cuff.
    g.fillStyle(robe.top, 1).fillPoints(
      polygon([
        from(shoulder, -11, -7),
        ...curve(
          from(shoulder, -31, 30),
          at(-39, hips.y + 4),
          at(-37, hips.y + 28),
        ),
        ...curve(
          at(-19, hips.y + 24),
          at(-14, hips.y + 4),
          from(shoulder, -12, 36),
        ),
      ]),
      true,
    );
    line([at(-37, hips.y + 28), at(-19, hips.y + 24)], 3, robe.trim);
    g.fillStyle(INK, 1).fillCircle(x - 28, hips.y + 30, 6);
    if (robe.cut === 'physician') {
      // A herb satchel hangs at the hip from a strap across the chest.
      line([from(shoulder, 13, -3), at(-20, hips.y - 2)], 4, PHYSICIAN.strap);
      g.fillStyle(PHYSICIAN.box, 1).fillRoundedRect(
        x - 40,
        hips.y - 6,
        20,
        18,
        3,
      );
      g.fillStyle(PHYSICIAN.clasp, 1).fillCircle(x - 30, hips.y + 3, 3.5);
      line([at(-11, waist), at(11, waist)], 6, robe.trim);
      line([at(-5, hips.y - 6), at(-8, hips.y + 18)], 4, robe.trim);
      collar();
      // The other arm is bent across the body, a bowl of medicine in the
      // hand: held out a little to someone in reach, swirled now and then.
      const cup = from(
        shoulder,
        13 - 2 * attention + 1.5 * fidget,
        37 - 5 * attention,
      );
      line(
        [from(shoulder, 15, 0), from(shoulder, 30, 29 - 2 * attention), cup],
        17,
        robe.top,
      );
      g.fillStyle(INK, 1).fillCircle(cup.x, cup.y, 7.5);
      const bowl = from(cup, 1, -7);
      g.fillStyle(PHYSICIAN.bowl, 1).fillPoints(
        polygon(
          curve(from(bowl, -13, 0), from(bowl, 0, 19), from(bowl, 13, 0)),
        ),
        true,
      );
      line([from(bowl, -13, 0), from(bowl, 13, 0)], 2.5, PHYSICIAN.lip);
      // Steam, too faint to carry the rim.
      const still = reducedMotion();
      for (const [dx, phase] of [
        [-4, 0],
        [5, 1.7],
      ]) {
        const sway = still ? 0 : Math.sin(this.age * 2.2 + phase) * 2.5,
          wisp = curve(
            from(bowl, dx, -5),
            from(bowl, dx - 5 + sway, -14),
            from(bowl, dx + sway * 0.5, -24),
            5,
          );
        for (let i = 1; i < wisp.length; i++)
          g.capsule(
            wisp[i - 1].x,
            wisp[i - 1].y,
            wisp[i].x,
            wisp[i].y,
            2.2,
            PHYSICIAN.steam,
            0.7,
          );
      }
      return;
    }
    // The other arm is raised, its sleeve hanging from the forearm.
    const held = gourdHand(attention),
      hand = from(shoulder, held.x, held.y),
      cuff = from(hand, 6, 5);
    line(
      [from(shoulder, 15, 0), from(shoulder, 30, 31 - 2 * attention), hand],
      17,
      robe.top,
    );
    g.fillStyle(robe.top, 1).fillPoints(
      polygon([
        from(shoulder, 25, 30),
        cuff,
        ...curve(
          from(shoulder, 48, 46),
          from(shoulder, 39, 55),
          from(shoulder, 30, 50),
        ),
      ]),
      true,
    );
    line([cuff, from(shoulder, 48, 46)], 3, robe.trim);
    line([at(-11, waist), at(11, waist)], 6, robe.trim);
    line([at(4, hips.y - 6), at(5, hips.y + 12)], 3, robe.tie);
    collar();
    // The elixir gourd, held up to be looked at.
    g.fillStyle(INK, 1).fillCircle(hand.x, hand.y, 7.5);
    g.fillStyle(SAGE.gourd, 1)
      .fillCircle(hand.x + 1, hand.y - 13, 9.5)
      .fillCircle(hand.x + 1, hand.y - 27, 6.2);
    line([from(hand, -5, -21), from(hand, 7, -21)], 2.5, robe.tie);
    g.fillStyle(robe.tie, 1).fillRoundedRect(
      hand.x - 1.5,
      hand.y - 37,
      5,
      5,
      1,
    );
  }
  /**
   * Heavy armour over the forward-facing figure, drawn after the body and
   * before the arm that holds the staff: greaves on the shins, a plated skirt
   * in two halves, and a plain breastplate from collar to waist. The sash
   * goes on over it afterwards, right round the plates, in the wearer's own
   * colour; the bracers and the shoulder guards are drawn after the arms, so
   * the guards sit over them (see `draw`).
   */
  private drawArmour(
    g: Pen,
    armour: Armour,
    hips: Point,
    shoulder: Point,
    legs: [hip: Point, foot: Foot][],
  ) {
    const x = hips.x;
    const from = (o: Point, dx: number, dy: number): Point => ({
      x: o.x + dx,
      y: o.y + dy,
    });
    const line = (points: Point[], width: number, color: number) =>
      trace(g, points, width, color);
    for (const [hip, foot] of legs) {
      const down = (t: number): Point => ({
        x: hip.x + (foot.x - hip.x) * t,
        y: hip.y + (foot.y - hip.y) * t,
      });
      line([down(0.6), down(0.93)], 17, armour.plate);
    }
    // The skirt: a plate hanging over each thigh.
    for (const s of [-1, 1]) {
      const plate = [
        from(hips, s * 2, -1),
        from(hips, s * 21, -1),
        from(hips, s * 23, 28),
        from(hips, s * 3, 32),
      ];
      g.fillStyle(armour.plate, 1).fillPoints(polygon(plate), true);
      line([plate[2], plate[3]], 2, armour.trim);
    }
    // The cuirass: one plain plate with a seam across the chest and a trim
    // at the collar. Kept to a few bold shapes: detail made it busy.
    const top = shoulder.y - 4,
      bottom = hips.y - 3;
    g.fillStyle(armour.plate, 1).fillPoints(
      polygon([
        { x: x - 17, y: top },
        { x: x + 17, y: top },
        { x: x + 19, y: bottom },
        { x: x - 19, y: bottom },
      ]),
      true,
    );
    const chest = top + (bottom - top) * 0.45;
    line(
      [
        { x: x - 17.5, y: chest },
        { x: x + 17.5, y: chest },
      ],
      1.5,
      PLATE.seam,
    );
    line(
      [
        { x: x - 17, y: top },
        { x: x + 17, y: top },
      ],
      3,
      armour.trim,
    );
  }
  /** A watchman's short mantle, round the shoulders and down to the chest. */
  private drawMantle(g: Pen, watch: Watch, shoulder: Point) {
    const from = (dx: number, dy: number): Point => ({
      x: shoulder.x + dx,
      y: shoulder.y + dy,
    });
    const hem = curve(from(30, 20), from(0, 31), from(-30, 20));
    g.fillStyle(watch.mantle, 1).fillPoints(
      polygon([...curve(from(-25, -9), from(0, -20), from(25, -9)), ...hem]),
      true,
    );
    trace(g, hem, 2.5, watch.hem);
  }
  /** A watchman's bamboo hat: a wide cone, its ribs and brim picked out. */
  private drawWatchHat(g: Pen, watch: Watch, head: Point) {
    const from = (dx: number, dy: number): Point => ({
      x: head.x + dx,
      y: head.y + dy,
    });
    const brim = curve(from(37, -6), from(0, 2), from(-37, -6));
    g.fillStyle(watch.hat, 1).fillPoints(
      polygon([from(-37, -6), from(0, -42), ...brim.slice(0, -1)]),
      true,
    );
    trace(g, brim, 2.5, watch.rim);
    for (const [top, foot] of [
      [from(-12, -30), from(-20, -8)],
      [from(0, -40), from(0, -3)],
      [from(12, -30), from(20, -8)],
    ])
      trace(g, [top, foot], 1.4, watch.rim);
  }
  /**
   * What a robed figure wears on the head, drawn over it. `fidget` (-1..1)
   * twitches the sage's moustache and sways the tip of his beard.
   */
  private drawRobeHead(g: Pen, robe: Robe, head: Point, fidget: number) {
    const from = (dx: number, dy: number): Point => ({
      x: head.x + dx,
      y: head.y + dy,
    });
    if (robe.cut === 'lady') {
      // A flower in the hair, where the headband would be.
      const at = from(-17, -15);
      g.fillStyle(robe.trim, 1);
      for (let k = 0; k < 5; k++)
        g.fillCircle(
          at.x + 4.6 * Math.cos((k * Math.PI * 2) / 5),
          at.y + 4.6 * Math.sin((k * Math.PI * 2) / 5),
          3.4,
        );
      g.fillStyle(robe.tie, 1).fillCircle(at.x, at.y, 2.4);
      return;
    }
    if (robe.cut === 'master') {
      // A plain band, and grey hair in a topknot with a pin through it.
      trace(g, [from(-19, -2), from(19, -2)], 6, robe.trim);
      g.fillStyle(robe.trim, 1).fillCircle(head.x, head.y - 25, 9);
      trace(g, [from(-12, -27), from(12, -23)], 2.5, MASTER.pin);
      return;
    }
    if (robe.cut === 'physician') {
      // A cloth tied over the hair, its ends hanging at one side.
      g.fillStyle(robe.trim, 1).fillPoints(
        polygon([
          from(-21, -1),
          ...curve(from(-21, -8), from(0, -38), from(21, -8)),
          from(21, -1),
        ]),
        true,
      );
      trace(g, [from(-21, -1), from(21, -1)], 2.5, robe.tie);
      trace(g, [from(17, -3), from(27, 7)], 3.5, robe.trim);
      trace(g, [from(19, -3), from(25, 15)], 3.5, robe.trim);
      return;
    }
    // A pin through the cap, and a long beard and moustache.
    trace(g, [from(-25, -22), from(25, -22)], 3, SAGE.pin);
    g.fillStyle(SAGE.beard, 1).fillPoints(
      polygon([
        ...curve(from(-8, 13), from(0, 20), from(8, 13)),
        from(1.5 + 3 * fidget, 60),
        from(-1.5 + 3 * fidget, 60),
      ]),
      true,
    );
    for (const s of [-1, 1])
      trace(
        g,
        curve(
          from(s * 2, 10),
          from(s * 9, 13 - 2 * fidget),
          from(s * (13 + fidget), 26 - 4 * fidget),
        ),
        2.6,
        SAGE.beard,
      );
  }
  /**
   * What the smith is working on: tongs from his other hand to a piece of
   * red-hot iron lying on the anvil. It glows, flares as the hammer lands
   * and throws a few sparks, all too faint to carry the rim.
   */
  private drawForgeWork(g: Pen, hand: Point) {
    const piece = FORGE.piece,
      struck = this.blow > 0.9;
    // Two arms of the tongs, closing on the piece.
    for (const dy of [-3, 3])
      g.capsule(hand.x - 5, hand.y + dy, piece.x - 8, piece.y, 3, FORGE.tongs);
    g.fillStyle(FORGE.glow, struck ? 0.5 : 0.28).fillCircle(
      piece.x,
      piece.y,
      struck ? 17 : 12,
    );
    g.capsule(piece.x - 9, piece.y, piece.x + 10, piece.y, 6.5, FORGE.hot);
    g.capsule(piece.x - 6, piece.y, piece.x + 7, piece.y, 2.5, FORGE.core);
    if (!struck) return;
    // Sparks fly up and out from under the hammer.
    const beat = Math.floor(this.age / HAMMER_SECONDS);
    for (let i = 0; i < 5; i++) {
      const angle =
          -Math.PI * (0.15 + 0.175 * i) + (((beat * 7 + i) % 3) - 1) * 0.12,
        from = 10 + ((beat + i) % 2) * 4,
        to = from + 8 + ((beat * 3 + i) % 3) * 4;
      g.capsule(
        piece.x + Math.cos(angle) * from,
        piece.y + Math.sin(angle) * from,
        piece.x + Math.cos(angle) * to,
        piece.y + Math.sin(angle) * to,
        2,
        FORGE.spark,
        0.8,
      );
    }
  }
  /**
   * The smith's leather apron, side-on: from the chest down his front to
   * the shins, a strap up to the neck and a tie hanging behind the waist.
   */
  private drawSmithApron(g: Pen, smith: Smith, hips: Point, shoulder: Point) {
    const from = (o: Point, dx: number, dy: number): Point => ({
      x: o.x + dx,
      y: o.y + dy,
    });
    const top = from(shoulder, 23, 16),
      belly = from(hips, 28, 2),
      hem = { x: hips.x + 25, y: -38 },
      back = { x: hips.x - 3, y: -40 },
      waist = from(hips, -5, 2);
    g.fillStyle(smith.apron, 1).fillPoints(
      polygon([top, from(shoulder, 2, 4), waist, back, hem, belly]),
      true,
    );
    trace(g, [top, belly, hem, back], 2.5, smith.edge);
    trace(g, [from(shoulder, 8, 8), from(shoulder, 0, -14)], 3.5, smith.edge);
  }
  /** Two sheathed swords crossed on the dealer's back, hilts up. */
  private drawDealerBack(g: Pen, shoulder: Point) {
    for (const s of [-1, 1]) {
      // Low and wide, so the hilts stand clear of the head on either side.
      const tip = { x: shoulder.x - s * 22, y: shoulder.y + 36 },
        mouth = { x: shoulder.x + s * 32, y: shoulder.y - 19 },
        pommel = { x: shoulder.x + s * 43, y: shoulder.y - 32 };
      trace(g, [tip, mouth], 7, DEALER.sheath);
      trace(g, [mouth, pommel], 5, DEALER.grip);
      g.fillStyle(DEALER.fitting, 1)
        .fillCircle(pommel.x, pommel.y, 3.6)
        .fillCircle(mouth.x, mouth.y, 4.2);
    }
  }
  /**
   * The arms dealer's jerkin, belt and purse over the standard torso, and
   * his own arms: one hangs at his side, the other rests on the pommel of a
   * long bare sword stood point-down by his foot, the forearm lying behind
   * its crossguard. `fidget` (-1..1) tips it a little and back.
   */
  private drawDealer(
    g: Pen,
    dealer: Dealer,
    hips: Point,
    shoulder: Point,
    fidget: number,
  ) {
    const x = hips.x;
    const at = (dx: number, y: number): Point => ({ x: x + dx, y });
    const from = (o: Point, dx: number, dy: number): Point => ({
      x: o.x + dx,
      y: o.y + dy,
    });
    const line = (points: Point[], width: number, color: number) =>
      trace(g, points, width, color);
    g.fillStyle(dealer.jerkin, 1).fillPoints(
      polygon([
        from(shoulder, -18, -5),
        from(shoulder, 18, -5),
        at(20, hips.y + 5),
        at(-20, hips.y + 5),
      ]),
      true,
    );
    line([from(shoulder, 0, -5), at(0, hips.y + 5)], 2, dealer.edge);
    // Shoulder caps, and two rows of studs down the front.
    for (const s of [-1, 1]) {
      g.fillStyle(dealer.jerkin, 1).fillPoints(
        polygon([
          ...curve(
            from(shoulder, s * 26, -8),
            from(shoulder, s * 17, -14),
            from(shoulder, s * 8, -6),
          ),
          ...curve(
            from(shoulder, s * 10, 6),
            from(shoulder, s * 18, 2),
            from(shoulder, s * 27, 8),
          ),
        ]),
        true,
      );
      g.fillStyle(DEALER.fitting, 1);
      for (let i = 0; i < 5; i++)
        g.fillCircle(
          x + s * 9,
          shoulder.y + 8 + ((hips.y - 4 - shoulder.y - 8) * i) / 4,
          2,
        );
    }
    line([at(-20, hips.y + 4), at(20, hips.y + 4)], 7, DEALER.sheath);
    g.fillStyle(DEALER.purse, 1).fillCircle(x - 14, hips.y + 14, 7.5);
    line([at(-14, hips.y + 5), at(-14, hips.y + 8)], 3, DEALER.sheath);
    // The arm at his side, a bracer at the wrist.
    line(
      [from(shoulder, -17, 0), at(-23, hips.y - 16), at(-25, hips.y + 19)],
      13,
      LIMB,
    );
    line([at(-24, hips.y + 3), at(-25, hips.y + 9)], 14, dealer.edge);
    g.fillStyle(LIMB, 1).fillCircle(x - 25, hips.y + 21, 8.6);
    // A long sword stood beside him, its point on the floor a step out from
    // his foot and its hilt tilted out to chest height. His forearm lies
    // behind the crossguard and the hand hangs past it: resting there, not
    // gripping. The arm is drawn first, so the sword stands in front of it.
    const tip = at(43, -1),
      pommel = at(66 + 2 * fidget, hips.y - 18),
      length = Math.hypot(tip.x - pommel.x, tip.y - pommel.y),
      along = {
        x: (tip.x - pommel.x) / length,
        y: (tip.y - pommel.y) / length,
      },
      guard = from(pommel, along.x * 28, along.y * 28),
      quillon = (side: number) =>
        from(guard, -along.y * 20 * side, along.x * 20 * side);
    const wrist = from(guard, 2, -9),
      palm = from(guard, 14, -1);
    line(
      [from(shoulder, 17, 0), at(40 + fidget, hips.y - 12), wrist, palm],
      13,
      LIMB,
    );
    g.fillStyle(LIMB, 1).fillCircle(palm.x + 2, palm.y + 3, 8.6);
    line([guard, tip], 8.5, DEALER.steel);
    line([pommel, guard], 6, DEALER.grip);
    line([quillon(-1), quillon(1)], 6.5, DEALER.fitting);
    g.fillStyle(DEALER.fitting, 1).fillCircle(pommel.x, pommel.y, 5.5);
    g.fillStyle(DEALER.grip, 1).fillCircle(pommel.x, pommel.y, 2.6);
  }
  /** The dealer's round cap, a band in the jerkin's colour and a button. */
  private drawDealerCap(g: Pen, dealer: Dealer, head: Point) {
    const from = (dx: number, dy: number): Point => ({
      x: head.x + dx,
      y: head.y + dy,
    });
    g.fillStyle(dealer.cap, 1).fillPoints(
      polygon(curve(from(-21, -5), from(0, -42), from(21, -5))),
      true,
    );
    trace(g, [from(-21, -5), from(21, -5)], 4, dealer.jerkin);
    g.fillStyle(DEALER.fitting, 1).fillCircle(head.x, head.y - 23, 3.5);
  }
  /**
   * The clerk, drawn whole in place of the standard figure: seated on the
   * floor behind a low desk and sorted in front of it, so only what shows
   * above the desk is drawn. The robe stops at the desk's back edge
   * (`clerk.edge`), and both arms come forward over the desk, one hand
   * steadying the scroll and the other writing. `fidget` (-1..1) writes a
   * line; with `attention` (0..1) the brush lifts off the paper. He casts no
   * shadow of his own: the desk is where it would fall. Only facing the
   * viewer, in the seated pose.
   */
  private drawClerk(
    g: Pen,
    clerk: Clerk,
    accent: number,
    hips: Point,
    shoulder: Point,
    head: Point,
    attention: number,
    fidget: number,
  ) {
    const x = hips.x,
      cut = -clerk.edge;
    const at = (dx: number, y: number): Point => ({ x: x + dx, y });
    const from = (o: Point, dx: number, dy: number): Point => ({
      x: o.x + dx,
      y: o.y + dy,
    });
    const line = (points: Point[], width: number, color: number) =>
      trace(g, points, width, color);
    this.shade.setAlpha(0);
    line([shoulder, head], 11, BODY);
    // The robe down to the desk. Its last few units are drawn without the
    // rim, so no pale edge runs along the desk where the body is cut off.
    const top = shoulder.y - 8,
      half = (y: number) => 20 + (4 * (y - top)) / (cut - top),
      slab = (from: number, to: number) =>
        polygon([
          { x: x - half(from), y: from },
          { x: x + half(from), y: from },
          { x: x + half(to), y: to },
          { x: x - half(to), y: to },
        ]);
    g.fillStyle(clerk.robe, 1).fillPoints(slab(top, cut - 6), true);
    const rimming = this.rimming;
    this.rimming = false;
    g.fillStyle(clerk.robe, 1).fillPoints(slab(cut - 7, cut), true);
    this.rimming = rimming;
    line(
      [from(shoulder, -9, -9), from(shoulder, 0, 11), from(shoulder, 9, -9)],
      3,
      clerk.trim,
    );
    line([from(shoulder, 0, 11), at(2, cut - 4)], 2, clerk.fold);
    // Head: a thin band on the brow, round spectacles, and a topknot with a
    // spare brush pushed through it.
    g.fillStyle(INK, 1)
      .fillCircle(head.x, head.y, 21)
      .fillCircle(head.x, head.y - 25, 7.5);
    line([from(head, -19, -11), from(head, 19, -11)], 6, accent);
    g.lineStyle(2, CLERK.rim, 1)
      .strokeCircle(head.x - 8, head.y + 2, 6.5)
      .strokeCircle(head.x + 8, head.y + 2, 6.5);
    line([from(head, -1.5, 2), from(head, 1.5, 2)], 2, CLERK.rim);
    g.fillStyle(CLERK.glint, 1)
      .fillCircle(head.x - 10, head.y, 1.6)
      .fillCircle(head.x + 6, head.y, 1.6);
    line([from(head, -3, -40), from(head, 1, -16)], 2.5, CLERK.brush);
    line([from(head, -3, -40), from(head, -4, -46)], 3.5, INK);
    // What he has written so far, too faint to carry the rim.
    for (const [a, b, y] of [
      [-14, 10, -8],
      [-14, 2, -1],
    ])
      g.capsule(x + a, y, x + b, y, 1.8, INK, 0.84);
    // One hand steadies the scroll.
    line([from(shoulder, -18, 0), at(-36, -52), at(-30, -25)], 15, clerk.robe);
    g.fillStyle(INK, 1).fillCircle(x - 30, -22, 8);
    // The other writes: along the line and back, or lifted for a visitor.
    const hand = at(24 + 8 * fidget, -29 - 6 * attention);
    line(
      [
        from(shoulder, 18, 0),
        at(38 + 3 * fidget, -54 - 2 * attention),
        from(hand, 0, -1),
      ],
      15,
      clerk.robe,
    );
    g.fillStyle(INK, 1).fillCircle(hand.x, hand.y, 8);
    line([from(hand, 10, -22), from(hand, -5, 17)], 3.2, CLERK.brush);
    line([from(hand, -5, 17), from(hand, -7, 23)], 4, INK);
  }
  /**
   * The mystic, drawn whole in place of the standard figure: cross-legged
   * facing the viewer but hanging in the air, a hand resting on each knee
   * in meditation, a band of silk adrift in a ring behind his shoulders and
   * three paper charms in the air about him. He rises and sinks, his shadow
   * shrinking as he goes up, and the silk and each charm drift on waves of
   * their own (`mysticDrift`); with `attention` (0..1) he rises a little.
   * Only facing the viewer, in the seated pose.
   */
  private drawMystic(
    g: Pen,
    mystic: Mystic,
    accent: number,
    hips: Point,
    shoulder: Point,
    head: Point,
    attention: number,
  ) {
    const drift = mysticDrift(reducedMotion() ? 0 : this.age),
      still = reducedMotion(),
      sway = (k: number) => (still ? 0 : drift.sway(k)),
      // He rises a little for whoever has come to him.
      lift = (still ? 22 : drift.lift) + 5 * attention,
      x = hips.x;
    // Everything hangs `lift` above where it would sit; heights are from the
    // floor he is not touching.
    const at = (dx: number, y: number): Point => ({ x: x + dx, y: y - lift });
    const from = (o: Point, dx: number, dy: number): Point => ({
      x: o.x + dx,
      y: o.y + dy - lift,
    });
    const line = (points: Point[], width: number, color: number) =>
      trace(g, points, width, color);
    // The higher he hangs, the smaller and fainter his shadow.
    const high = (lift - 14) / 16;
    this.shade
      .setScale(0.95 - 0.2 * high, 0.85 - 0.15 * high)
      .setAlpha(0.2 - 0.07 * high);
    // The silk only shines for whoever has come to him (rule 16 of
    // gamedesign.md): left alone it dims towards the dusk of his robe.
    const silk = mixColor(
        mixColor(mystic.silk, mystic.robe, 0.6),
        mystic.silk,
        attention,
      ),
      sheen = mixColor(silk, MYSTIC.sheen, attention);
    // The silk: up one side, over behind the head and down the other, its
    // ends trailing out. Each stretch drifts a little differently.
    const ends = [-1, 1].map((s) => at(s * 34, -58 + 3 * sway(s + 2))),
      crown = [-1, 1].map((s) =>
        at(s * 30 + 3 * sway(5), -152 + 4 * sway(6 + s)),
      ),
      ring = [
        ...curve(ends[0], at(-74 - 5 * sway(1), -116 + 4 * sway(2)), crown[0]),
        ...curve(crown[0], at(4 * sway(5), -173 + 4 * sway(6)), crown[1]).slice(
          1,
        ),
        ...curve(
          crown[1],
          at(74 + 5 * sway(3), -116 + 4 * sway(4)),
          ends[1],
        ).slice(1),
      ];
    line(ring, 7, silk);
    [-1, 1].forEach((s, i) =>
      line(
        curve(
          ends[i],
          at(s * 52, -36 + 5 * sway(7 + s)),
          at(s * (67 + 4 * sway(9 + s)), -45 + 7 * sway(11 + s)),
        ),
        6,
        silk,
      ),
    );
    line(ring, 2, sheen);
    // Three charms in the air: each bobs and tips on its own.
    for (const [k, cx, cy, tilt] of [
      [0, -62, -150, -18],
      [1, 64, -146, 16],
      [2, 0, -180, 0],
    ]) {
      const centre = at(cx + 3 * sway(20 + k), cy + 5 * sway(30 + k)),
        turn = ((tilt + 7 * sway(40 + k)) * Math.PI) / 180,
        up = { x: Math.sin(turn), y: -Math.cos(turn) },
        side = { x: Math.cos(turn), y: Math.sin(turn) },
        point = (a: number, b: number): Point => ({
          x: centre.x + side.x * a + up.x * b,
          y: centre.y + side.y * a + up.y * b,
        }),
        card = [point(-5, 11), point(5, 11), point(5, -11), point(-5, -11)];
      g.fillStyle(mystic.charm, 1).fillPoints(polygon(card), true);
      card.forEach((q, i) => {
        const next = card[(i + 1) % card.length];
        g.capsule(q.x, q.y, next.x, next.y, 1.4, MYSTIC.edge);
      });
      line([point(0, 6), point(0, -5)], 1.6, MYSTIC.mark);
      line([point(-2.5, 2), point(2.5, 2)], 1.6, MYSTIC.mark);
    }
    line([from(hips, 0, 0), from(shoulder, 0, 0)], 21, BODY);
    line([from(shoulder, 0, 0), from(head, 0, 0)], 11, BODY);
    // The lap of the robe over the crossed legs, its hem stirring.
    const hem = 5 + 2 * sway(50);
    g.fillStyle(mystic.robe, 1).fillPoints(
      polygon([
        ...curve(at(-44, -16), at(-30, -30), at(0, -30)),
        ...curve(at(0, -30), at(30, -30), at(44, -16)).slice(1),
        at(46, -2),
        ...curve(at(46, -2), at(0, hem), at(-46, -2)).slice(1),
      ]),
      true,
    );
    line(curve(at(-46, -2), at(0, hem), at(46, -2)), 2.5, mystic.fold);
    for (const s of [-1, 1])
      line(
        curve(at(s * 22, -24), at(s * 4, -12), at(s * 30, -3)),
        1.6,
        mystic.fold,
      );
    g.fillStyle(mystic.robe, 1).fillPoints(
      polygon([
        from(shoulder, -19, -6),
        from(shoulder, 19, -6),
        at(21, -26),
        at(-21, -26),
      ]),
      true,
    );
    line(
      [from(shoulder, -9, -8), from(shoulder, 0, 12), from(shoulder, 9, -8)],
      3,
      mystic.charm,
    );
    line([at(-17, -44), at(17, -44)], 5, mystic.charm);
    // The meditation pose: arms out and down, a hand resting on each knee.
    for (const s of [-1, 1]) {
      line(
        [from(shoulder, s * 17, 0), at(s * 33, -48), at(s * 37, -25)],
        15,
        mystic.robe,
      );
      g.fillStyle(INK, 1).fillCircle(x + s * 38, -22 - lift, 8);
    }
    // Head, band, and a topknot with a pin through it.
    const top = from(head, 0, 0);
    g.fillStyle(INK, 1)
      .fillCircle(top.x, top.y, 21)
      .fillCircle(top.x, top.y - 24, 7.5);
    line([from(head, -19, -2), from(head, 19, -2)], 7, accent);
    line([from(head, -11, -27), from(head, 11, -21)], 2.5, MYSTIC.pin);
  }
  /**
   * The scribe, drawn whole in place of the standard figure: seated
   * cross-legged facing the viewer, the legs under the lap of the robe, an
   * open scroll across the knees and a brush in one hand, an inkstone and
   * spare scrolls on the floor beside. `fidget` (-1..1) writes a line; with
   * `attention` (0..1) the brush lifts off the paper for whoever has come.
   * Only facing the viewer, in the seated pose.
   */
  private drawScribe(
    g: Pen,
    scribe: Scribe,
    accent: number,
    hips: Point,
    shoulder: Point,
    head: Point,
    attention: number,
    fidget: number,
  ) {
    const x = hips.x;
    const at = (dx: number, y: number): Point => ({ x: x + dx, y });
    const from = (o: Point, dx: number, dy: number): Point => ({
      x: o.x + dx,
      y: o.y + dy,
    });
    const line = (points: Point[], width: number, color: number) =>
      trace(g, points, width, color);
    // On the floor: the inkstone at one side, rolled scrolls at the other.
    g.fillStyle(SCRIBE.stone, 1).fillRoundedRect(x - 79, -9, 26, 8, 2);
    g.fillStyle(INK, 1).fillEllipse(x - 66, -9, 18, 5);
    for (let i = 0; i < 3; i++) {
      g.fillStyle(scribe.paper, 1).fillRoundedRect(
        x + 50 + i * 3,
        -9 - i * 8,
        32 - i * 6,
        8,
        4,
      );
      g.lineStyle(1.6, SCRIBE.edge, 1).strokeRoundedRect(
        x + 50 + i * 3,
        -9 - i * 8,
        32 - i * 6,
        8,
        4,
      );
    }
    line([at(62, -21), at(70, -21)], 3, SCRIBE.seal);
    line([hips, shoulder], 21, BODY);
    line([shoulder, head], 11, BODY);
    // The lap of the robe, spread over the crossed legs.
    g.fillStyle(scribe.robe, 1).fillPoints(
      polygon([
        ...curve(at(-44, -16), at(-30, -30), at(0, -30)),
        ...curve(at(0, -30), at(30, -30), at(44, -16)).slice(1),
        at(46, -2),
        ...curve(at(46, -2), at(0, 5), at(-46, -2)).slice(1),
      ]),
      true,
    );
    line(curve(at(-46, -2), at(0, 5), at(46, -2)), 2.5, scribe.fold);
    for (const s of [-1, 1])
      line(
        curve(at(s * 22, -24), at(s * 4, -12), at(s * 30, -3)),
        1.6,
        scribe.fold,
      );
    g.fillStyle(scribe.robe, 1).fillPoints(
      polygon([
        from(shoulder, -19, -6),
        from(shoulder, 19, -6),
        at(21, -26),
        at(-21, -26),
      ]),
      true,
    );
    line([from(shoulder, -8, -8), at(6, -54), at(4, -27)], 2.2, scribe.fold);
    line([at(-17, -44), at(17, -44)], 5, scribe.paper);
    // The scroll across the knees, a few lines already written.
    g.fillStyle(scribe.paper, 1).fillRoundedRect(x - 40, -27, 80, 19, 2);
    g.lineStyle(2, SCRIBE.edge, 1).strokeRoundedRect(x - 40, -27, 80, 19, 2);
    g.fillStyle(SCRIBE.wood, 1)
      .fillCircle(x - 41, -17.5, 6)
      .fillCircle(x + 41, -17.5, 6);
    line([at(-28, -21), at(-6, -21)], 1.6, SCRIBE.stone);
    line([at(-28, -15), at(-12, -15)], 1.6, SCRIBE.stone);
    // One hand steadies the scroll.
    line([from(shoulder, -17, 0), at(-30, -48), at(-22, -28)], 15, scribe.robe);
    g.fillStyle(INK, 1).fillCircle(x - 22, -25, 8);
    // The other writes: along the line and back, or lifted for a visitor.
    const hand = at(20 + 9 * fidget, -33 - 7 * attention);
    line(
      [
        from(shoulder, 17, 0),
        at(31 + 4 * fidget, -52 - 3 * attention),
        from(hand, 0, -1),
      ],
      15,
      scribe.robe,
    );
    g.fillStyle(INK, 1).fillCircle(hand.x, hand.y, 8);
    line([from(hand, 7, -21), from(hand, -5, 15)], 3.2, SCRIBE.brush);
    line([from(hand, -5, 15), from(hand, -7, 21)], 4, INK);
    // Headband, its tails hanging either side behind the head.
    for (const s of [-1, 1])
      line([from(head, s * 8, 2), from(head, s * 11, 25)], 3.5, accent);
    g.fillStyle(INK, 1).fillCircle(head.x, head.y, 21);
    line([from(head, -19, -2), from(head, 19, -2)], 7, accent);
  }
  /**
   * The cook, drawn whole in place of the standard figure: a round belly on
   * wide-set legs, no neck, an apron and a cook's cap, one hand resting on
   * the belly and a ladle in the other. The ladle arm hangs at his side and
   * swings up as `attention` goes 0..1; `fidget` (-1..1) scratches the belly.
   * Only facing the viewer.
   */
  private drawCook(
    g: Pen,
    cook: Cook,
    accent: number,
    hips: Point,
    shoulder: Point,
    head: Point,
    attention: number,
    fidget: number,
  ) {
    const x = hips.x,
      belly = hips.y - 8;
    const at = (dx: number, y: number): Point => ({ x: x + dx, y });
    const from = (o: Point, dx: number, dy: number): Point => ({
      x: o.x + dx,
      y: o.y + dy,
    });
    const line = (points: Point[], width: number, color: number) =>
      trace(g, points, width, color);
    for (const s of [-1, 1])
      line([at(s * 13, hips.y + 14), at(s * 14, -5)], 19, LIMB);
    g.fillStyle(BODY, 1)
      .fillEllipse(x, belly, 72, 78)
      .fillPoints(
        polygon([
          ...curve(
            from(shoulder, -27, 8),
            from(shoulder, -27, -7),
            from(shoulder, -12, -9),
          ),
          ...curve(
            from(shoulder, 12, -9),
            from(shoulder, 27, -7),
            from(shoulder, 27, 8),
          ),
          at(31, hips.y - 14),
          at(-31, hips.y - 14),
        ]),
        true,
      );
    for (const s of [-1, 1])
      line(
        [from(shoulder, s * 11, 0), from(shoulder, s * 8, -14)],
        3.5,
        cook.apron,
      );
    g.fillStyle(cook.apron, 1).fillPoints(
      polygon([
        from(shoulder, -14, -2),
        from(shoulder, 14, -2),
        ...curve(from(shoulder, 18, 17), at(40, belly), at(29, hips.y + 24)),
        ...curve(
          at(29, hips.y + 24),
          at(0, hips.y + 39),
          at(-29, hips.y + 24),
        ).slice(1),
        ...curve(
          at(-29, hips.y + 24),
          at(-40, belly),
          from(shoulder, -18, 17),
        ).slice(1),
      ]),
      true,
    );
    for (const s of [-1, 1])
      line([at(s * 33, belly), at(s * 28, belly - 4)], 4, accent);
    g.lineStyle(2, COOK.seam, 1).strokeRoundedRect(
      x - 10,
      hips.y - 2,
      20,
      14,
      3,
    );
    g.fillStyle(COOK.sauce, 1)
      .fillCircle(x + 10, hips.y - 24, 3.2)
      .fillCircle(x - 9, hips.y - 18, 2);
    g.fillStyle(COOK.gravy, 1).fillCircle(x + 14, hips.y + 18, 2.6);
    // One hand rests on the belly, and now and then gives it a scratch.
    const resting = at(-25 + 5 * fidget, hips.y - 4 - 7 * fidget);
    line(
      [
        from(shoulder, -28, 6),
        from(shoulder, -43 - 2 * fidget, 36 - 3 * fidget),
        resting,
      ],
      15,
      LIMB,
    );
    // The other holds the ladle: down at his side until someone comes up.
    const joint = from(shoulder, 28, 6),
      arm = ladleArm(attention),
      hand = from(joint, arm.hand.x, arm.hand.y),
      bowl = from(joint, arm.bowl.x, arm.bowl.y);
    line([joint, from(joint, arm.elbow.x, arm.elbow.y), hand], 15, LIMB);
    g.fillStyle(LIMB, 1)
      .fillCircle(resting.x, resting.y, 9.6)
      .fillCircle(hand.x, hand.y, 9.6);
    line(
      [
        from(joint, arm.grip.x, arm.grip.y),
        from(joint, arm.neck.x, arm.neck.y),
      ],
      4.5,
      COOK.handle,
    );
    g.fillStyle(COOK.ladle, 1).fillCircle(bowl.x, bowl.y, 9.5);
    // Soup shows in the ladle once it is held up.
    if (attention > 0.2)
      g.fillStyle(COOK.soup, 1).fillCircle(bowl.x, bowl.y, 6 * attention);
    // No neck: the head sits down into the shoulders, under the cap.
    const crown = from(head, 0, 4);
    g.fillStyle(INK, 1).fillCircle(crown.x, crown.y, 21);
    g.fillStyle(cook.cap, 1).fillPoints(
      polygon([
        ...curve(
          from(crown, -18, -15),
          from(crown, -25, -40),
          from(crown, 0, -40),
        ),
        ...curve(
          from(crown, 0, -40),
          from(crown, 25, -40),
          from(crown, 18, -15),
        ).slice(1),
      ]),
      true,
    );
    line([from(crown, -18, -15), from(crown, 18, -15)], 5, accent);
  }
  /** One plain held object identifies a service without adding clothing detail. */
  private drawNpcProp(g: Pen, hand: Point, backHand: Point) {
    const { x, y } = hand;
    if (this.npcProp === 'hammer') {
      // The burly smith swings a sledge: a longer haft and a bigger head.
      const sledge = this.outfit?.kind === 'smith',
        haft = sledge ? 36 : 28,
        w = sledge ? 46 : 34,
        h = sledge ? 25 : 18;
      if (sledge) this.drawForgeWork(g, backHand);
      // Upright at rest; the smith's tips back, then swings over so one face
      // of the head comes down on the iron.
      const turn = ((sledge ? 95 * this.blow : 0) * Math.PI) / 180,
        dir = { x: Math.sin(turn), y: -Math.cos(turn) },
        across = { x: Math.cos(turn), y: Math.sin(turn) },
        reach = haft + h / 2 - 3,
        centre = { x: x + dir.x * reach, y: y + dir.y * reach },
        corner = (a: number, d: number): Point => ({
          x: centre.x + (across.x * a * w) / 2 + (dir.x * d * h) / 2,
          y: centre.y + (across.y * a * w) / 2 + (dir.y * d * h) / 2,
        }),
        box = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
      g.capsule(
        x - dir.x * 8,
        y - dir.y * 8,
        centre.x,
        centre.y,
        sledge ? 6 : 5,
        0x8f6841,
      );
      g.fillStyle(0x85857a, 1).fillPoints(polygon(box), true);
      box.forEach((q, i) => {
        const next = box[(i + 1) % box.length];
        g.capsule(q.x, q.y, next.x, next.y, 3, 0x30251d);
      });
    } else if (this.npcProp === 'brush') {
      g.capsule(x - 8, y - 18, x + 10, y + 16, 3.3, CLERK.brush);
      g.capsule(x + 10, y + 16, x + 13, y + 22, 4, INK);
    } else if (this.npcProp === 'scroll') {
      const middle = { x: (x + backHand.x) / 2, y: (y + backHand.y) / 2 - 9 };
      g.fillStyle(0xe4cfa0).fillRect(middle.x - 22, middle.y - 12, 44, 22);
      g.lineStyle(3, 0x715033).strokeRect(middle.x - 22, middle.y - 12, 44, 22);
      g.fillStyle(0xc2a572).fillRoundedRect(
        middle.x - 25,
        middle.y - 15,
        7,
        28,
        3,
      );
      g.fillRoundedRect(middle.x + 18, middle.y - 15, 7, 28, 3);
      g.lineStyle(1.5, 0x9d835d).lineBetween(
        middle.x - 9,
        middle.y - 4,
        middle.x + 10,
        middle.y - 4,
      );
    } else if (this.npcProp === 'bowl') {
      g.fillStyle(0xcdb88a).fillTriangle(
        x - 18,
        y - 9,
        x + 18,
        y - 9,
        x,
        y + 8,
      );
      g.lineStyle(3, 0x493323).strokeTriangle(
        x - 18,
        y - 9,
        x + 18,
        y - 9,
        x,
        y + 8,
      );
      g.fillStyle(0x705035).fillEllipse(x, y - 9, 34, 9);
    } else if (this.npcProp === 'bottle') {
      g.fillStyle(0x8b9b72).fillRoundedRect(x - 8, y - 24, 17, 23, 5);
      g.lineStyle(2.5, 0x303323).strokeRoundedRect(x - 8, y - 24, 17, 23, 5);
      g.fillStyle(0xd5bc87).fillRect(x - 4, y - 32, 9, 10);
    } else if (this.npcProp === 'sword') {
      // A sheathed sword laid on the ground before someone sitting at rest,
      // its hilt toward the way they face. Placed from the figure's seat,
      // not the hand: it is not being held.
      const tip = { x: -48, y: 17 },
        mouth = { x: 24, y: 13 },
        pommel = { x: 47, y: 11.7 };
      g.lineStyle(7, 0x3a2a1c).lineBetween(tip.x, tip.y, mouth.x, mouth.y);
      g.lineStyle(7, 0xc9973f).lineBetween(16, 13.4, 21, 13.2);
      g.lineStyle(5, 0xb6473c).lineBetween(
        mouth.x + 3,
        mouth.y - 0.2,
        pommel.x,
        pommel.y,
      );
      g.lineStyle(4, 0xc9973f).lineBetween(
        mouth.x + 1,
        mouth.y - 6,
        mouth.x + 3,
        mouth.y + 6,
      );
      g.fillStyle(0xc9973f).fillCircle(pommel.x, pommel.y, 3.5);
    } else if (this.npcProp === 'staff') {
      g.lineStyle(5, 0x77543a).lineBetween(x + 2, y - 76, x + 2, y + 126);
      g.fillStyle(0xc9b88c).fillTriangle(
        x - 4,
        y - 75,
        x + 8,
        y - 75,
        x + 2,
        y - 94,
      );
    } else if (this.npcProp === 'spear') {
      // A long spear stood upright: its butt on the floor, its head well
      // above the guard's own, the hand resting on the shaft. Now and then
      // he lifts it a little and sets it back down.
      const lift = SPEAR_LIFT * this.raise,
        top = -300 - lift;
      g.lineStyle(8, 0x77543a).lineBetween(x + 2, -lift, x + 2, top);
      g.fillStyle(0xd9dde0).fillTriangle(
        x - 8,
        top + 2,
        x + 12,
        top + 2,
        x + 2,
        top - 46,
      );
      g.fillStyle(0xb6473c).fillRect(x - 5, top + 2, 14, 10);
      // A red tassel hangs under the head.
      for (const [dx, sway, length] of [
        [-2, -3, 28],
        [2, 0, 32],
        [6, 3, 27],
      ])
        g.lineStyle(3, 0xb6473c).lineBetween(
          x + dx,
          top + 10,
          x + dx + sway,
          top + 10 + length,
        );
    }
  }
  /** Masks, hats, hoods, topknots and horns, drawn over the head. */
  private drawAccessory(
    g: Phaser.GameObjects.Graphics,
    head: Point,
    cloth: number,
    light: number,
    black: number,
  ) {
    const kind = this.look?.accessory;
    if (kind === 'mask') {
      g.fillStyle(0xe9e2cf, 1).fillEllipse(head.x + 7, head.y + 2, 24, 28);
      g.fillStyle(black, 1).fillRect(head.x + 6, head.y - 3, 13, 3);
    } else if (kind === 'strawhat') {
      g.fillStyle(0xc9a466, 1).fillTriangle(
        head.x - 42,
        head.y - 8,
        head.x + 42,
        head.y - 8,
        head.x,
        head.y - 36,
      );
      g.lineStyle(3, 0x8a6a3a, 1).lineBetween(
        head.x - 42,
        head.y - 8,
        head.x + 42,
        head.y - 8,
      );
    } else if (kind === 'cap') {
      g.fillStyle(cloth, 1).fillRect(head.x - 14, head.y - 31, 28, 14);
      g.fillStyle(black, 1).fillRect(head.x - 22, head.y - 34, 44, 5);
    } else if (kind === 'hood') {
      g.fillStyle(cloth, 1).fillCircle(head.x - 3, head.y - 1, 26);
      g.fillTriangle(
        head.x - 26,
        head.y,
        head.x - 6,
        head.y + 22,
        head.x - 30,
        head.y + 30,
      );
      g.fillStyle(black, 1).fillCircle(head.x + 6, head.y + 2, 15);
    } else if (kind === 'topknot') {
      g.fillStyle(black, 1).fillCircle(head.x - 3, head.y - 25, 8);
      g.lineStyle(3, cloth, 1).lineBetween(
        head.x - 9,
        head.y - 19,
        head.x + 3,
        head.y - 19,
      );
    } else if (kind === 'horns') {
      g.fillStyle(0xe9e2cf, 1)
        .fillTriangle(
          head.x - 14,
          head.y - 14,
          head.x - 5,
          head.y - 18,
          head.x - 20,
          head.y - 42,
        )
        .fillTriangle(
          head.x + 4,
          head.y - 18,
          head.x + 13,
          head.y - 14,
          head.x + 18,
          head.y - 42,
        );
      g.lineStyle(2, light, 0.6).strokeCircle(head.x, head.y, 22);
    }
  }
  /** A floating paper lantern with a flame inside; sinks to the floor on defeat. */
  private drawWisp(
    g: Phaser.GameObjects.Graphics,
    p: RigPose,
    cloth: number,
    light: number,
  ) {
    const bob = this.dead ? 0 : Math.sin(this.age * 2.2) * 6;
    const x = p.x,
      y = HIP_HEIGHT - 25 + bob + p.y;
    const flicker = 0.85 + Math.sin(this.age * 9) * 0.15;
    g.fillStyle(light, 0.16 * flicker).fillCircle(x, y, 52);
    g.fillStyle(cloth, 0.9).fillEllipse(x, y, 54, 66);
    g.lineStyle(2, 0x3a2a18, 0.5);
    for (const dy of [-18, 0, 18])
      g.lineBetween(x - 25, y + dy, x + 25, y + dy);
    g.fillStyle(light, flicker).fillTriangle(
      x - 10,
      y + 8,
      x + 10,
      y + 8,
      x + Math.sin(this.age * 6) * 4,
      y - 18,
    );
    g.fillStyle(light, flicker).fillCircle(x, y + 9, 10);
    g.fillStyle(0x101316, 1)
      .fillRect(x - 14, y - 37, 28, 6)
      .fillRect(x - 12, y + 31, 24, 5)
      .fillCircle(x + 8, y - 4, 3)
      .fillCircle(x + 16, y - 4, 3);
  }
  /** A low, segmented crawler: body, scuttling legs, head and fangs. */
  private drawCrawler(
    g: Phaser.GameObjects.Graphics,
    p: RigPose,
    cloth: number,
    light: number,
  ) {
    // About a third of a standing figure's height: big enough to read as a
    // fighter, low enough to read as a beast.
    const black = 0x101316,
      moving = this.walking || this.armed ? 1 : 0.25,
      k = 1.7,
      base = (-34 + Math.min(p.y, 44) * 0.3) * k * 0.6;
    for (let i = 0; i < 5; i++) {
      const arch = Math.sin(((i + 0.5) / 5) * Math.PI) * 10 * k,
        x = p.x + (36 - i * 22) * k,
        y = base - arch + Math.sin(this.age * 8 + i) * 2 * moving,
        r = (17 - i * 1.8) * k;
      for (const side of [-1, 1]) {
        const swing = Math.sin(this.age * 12 + i * 1.3 + side) * 6 * k * moving,
          knee = { x: x + side * 14 * k + swing * 0.5, y: y - 6 * k };
        g.lineStyle(3.5, black, 1)
          .lineBetween(x, y, knee.x, knee.y)
          .lineBetween(knee.x, knee.y, x + side * 9 * k + swing, -2);
      }
      g.fillStyle(black, 1).fillCircle(x, y, r);
      g.fillStyle(cloth, 1).fillEllipse(x, y - r * 0.4, r * 1.1, r * 0.7);
      g.fillStyle(light, 0.8).fillCircle(x, y - r * 0.55, r * 0.16);
    }
    const hx = p.x + 62 * k,
      hy = base - 6 * k;
    g.fillStyle(black, 1).fillCircle(hx, hy, 15 * k);
    g.lineStyle(4, light, 1)
      .lineBetween(hx + 10 * k, hy + 4 * k, hx + 22 * k, hy + 13 * k)
      .lineBetween(hx + 7 * k, hy + 8 * k, hx + 15 * k, hy + 19 * k);
    g.fillStyle(light, 1)
      .fillCircle(hx + 5 * k, hy - 4 * k, 3 * k)
      .fillCircle(hx + 11 * k, hy - 2 * k, 3 * k);
  }
  /**
   * The shot going off: a bright burst at the muzzle for a few frames, and
   * a cloud of smoke left hanging in the air (not with reduced motion).
   */
  private muzzleFlash(g: Phaser.GameObjects.Graphics, tip: Point, dir: number) {
    if (this.motion !== 'fire' || reducedMotion()) return;
    const since = this.elapsed - contactTimes('fire', 1)[0];
    if (since >= 0 && since < 0.12) {
      const size = 44 * (1 - since / 0.12) + 10;
      g.fillStyle(0xffe9a8, 1)
        .fillTriangle(
          ...pair(end(tip, dir, size * 1.6)),
          ...pair(end(tip, dir + 90, size * 0.45)),
          ...pair(end(tip, dir - 90, size * 0.45)),
        )
        .fillCircle(tip.x, tip.y, size * 0.5);
    }
    if (this.smoke) {
      this.smoke = false;
      const s = this.root.scaleY,
        side = this.ink.scaleX,
        x = this.root.x + tip.x * side * this.root.scaleX,
        y = this.root.y + tip.y * s;
      for (let i = 0; i < 12; i++)
        this.puffs.push({
          x: x + (this.random() - 0.5) * 10 * s,
          y: y + (this.random() - 0.5) * 10 * s,
          vx: side * (20 + 60 * this.random()) * s,
          vy: -(6 + 24 * this.random()) * s,
          r: (9 + 9 * this.random()) * s,
          age: 0,
          life: 0.9 + 0.5 * this.random(),
        });
    }
  }
  /** Blades, qi bolts and ground waves in flight toward their targets. */
  private drawShots(g: Phaser.GameObjects.Graphics, color: number) {
    const motion = this.motion;
    if (!isStrike(motion) || !this.ranges.length) return;
    const speed = projectileSpeed[motion];
    if (!speed) return;
    const scale = this.root.scaleX;
    // One ground wave covers every target in its path.
    const ranges =
      motion === 'burst' ? [Math.max(...this.ranges)] : this.ranges;
    const launch =
      motion === 'burst'
        ? { x: 30, y: 0 }
        : motion === 'fire'
          ? { x: 120, y: HIP_HEIGHT + 53 - 72 }
          : { x: 48, y: HIP_HEIGHT - 50 };
    contactTimes(motion, this.hits).forEach((c, k) =>
      ranges.forEach((r) => {
        const f = (this.elapsed - c) / (r / speed);
        if (f < 0 || f > 1) return;
        const x = launch.x + (r / scale - launch.x) * f,
          y = launch.y;
        if (motion === 'throw') {
          const spin = this.elapsed * 28 + k;
          g.lineStyle(4.5, 0xd8dde2, 1);
          for (let j = 0; j < 4; j++) {
            const a = spin + (j * Math.PI) / 2;
            g.lineBetween(x, y, x + Math.cos(a) * 20, y + Math.sin(a) * 20);
          }
          g.fillStyle(0x101316, 1).fillCircle(x, y, 6);
        } else if (motion === 'fire') {
          // A lead ball too fast to see: a long, hot streak that is gone
          // almost as soon as it leaves the muzzle.
          g.lineStyle(9, 0xffd88a, 0.35).lineBetween(x - 260, y, x, y);
          g.lineStyle(4, 0xfff3d6, 0.95).lineBetween(x - 180, y, x, y);
          g.fillStyle(0x2e3136, 1).fillCircle(x, y, 5);
        } else if (motion === 'bolt') {
          // The solid body carries the size; the glow and tail stay restrained.
          g.lineStyle(6, color, 0.35).lineBetween(x - 48, y, x, y);
          g.fillStyle(color, 0.25).fillCircle(x, y, 24);
          g.fillStyle(color, 1).fillCircle(x, y, 16);
        } else {
          g.lineStyle(8, color, 1 - f * 0.6);
          g.beginPath();
          g.arc(x - 51, -45, 66, -0.9, 0.9);
          g.strokePath();
          g.lineStyle(4, color, 0.4 * (1 - f)).lineBetween(x - 90, -2, x, -2);
        }
      }),
    );
  }
  destroy() {
    this.pending = [];
    this.puffs = [];
    this.fx.destroy();
    this.legLayer?.root.destroy(true);
    this.root.destroy(true);
  }
}
