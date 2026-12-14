import type Phaser from 'phaser';
import type { ShieldId } from '../../content/catalog';
import type { EnemyLook } from '../../content/enemies';
import type { ClassId } from '../../content/phase2';
import { approach, frameSeconds } from '../../core/time';
import {
  angleDelta,
  clamp01,
  smooth,
  solveLeg,
  type Point,
} from './kinematics';
import type { Limb, Stance } from './poses/stances';
import type { Habit, NpcProp, Outfit } from './npcPresentation';
import {
  ATTENTION_SECONDS,
  FIDGET_PAUSE,
  FIDGET_SECONDS,
  fidgetWave,
  hammerBlow,
  legRub,
  RUB_SECONDS,
  spearLift,
} from './outfitMotion';
import { blendPose } from './poses/blend';
import {
  CATCH,
  TURN,
  SHOT_REACH,
  SHOT_RELEASE,
  shotTurn,
} from './poses/borrowedForce';
import {
  applyStance,
  stanceShare,
  swordCock,
  characterSkins,
  durationOf,
  groundCues,
  HIT_STOP,
  samplePose,
  type Motion,
  type RigPose,
} from './poses/stances';
import {
  cycleDistance,
  HIP_HEIGHT,
  hipOffset,
  runCycleDistance,
  shoulderOffset,
  type Foot,
} from './poses/gaits';
import {
  drawArmMultiples,
  drawBodyMultiples,
  drawCarriedShot,
  drawPostRimEffects,
  drawShots,
  drawWeaponSmear,
  SMEAR_FULL,
  SMEAR_MIN,
  SMEAR_SECONDS,
  SMEAR_STEPS,
  type CarriedShot,
  type ShotReturn,
} from './rig/combatFx';
import { ClothSim, DustEmitter } from './rig/dustAndCloth';
import {
  drawGarb,
  drawGarbOverArms,
  drawTowerShield,
} from './rig/outfits/garb';
import { drawCrawler, drawWisp } from './rig/nonHumanoid';
import {
  drawArmour,
  drawArmourOverArms,
  drawDealer,
  drawDealerBack,
  drawDealerCap,
  drawMantle,
  drawSmithApron,
  drawWatchHat,
} from './rig/outfits/overlays';
import { drawRobe, drawRobeHead } from './rig/outfits/robes';
import {
  drawClerk,
  drawCook,
  drawMystic,
  drawScribe,
} from './rig/outfits/wholeFigures';
import {
  end,
  FOREARM,
  InkPen,
  mixColor,
  PAPER,
  RIM,
  UPPER_ARM,
} from './rig/pen';
import {
  drawAccessory,
  drawEnemyShield,
  drawNpcProp,
} from './rig/propsAndAccessories';
import {
  drawArm,
  drawLeg,
  faceViewer,
  FRONT_HIPS,
  FRONT_SHOULDERS,
  reachOf,
  type ReachSnapshot,
} from './rig/skeleton';
import {
  carriedShieldPose,
  drawCarriedShield,
  drawCracks,
  drawShards,
  drawWard,
  SHARD_SECONDS,
  shieldColours,
} from './rig/shields';
import { ShieldSprite, shieldTexture } from './rig/shieldSprites';
import {
  drawHeldWeapon,
  drawOffHandWeapon,
  type WeaponDrawContext,
} from './rig/weapons';
import { applyKeys } from './strikes/evaluator';
import {
  contactTimes,
  firstWindup,
  impactTimes,
  isBasicSwing,
  isStrike,
  melee,
  SPEED_STILL,
  strikeTiming,
  travelWindow,
} from './strikes/timing';

/** How far down the shaft from the front hand the back hand takes a staff. */
const STAFF_GRIP = 36;
/** The back hand keeps at least this far from its shoulder, sliding down the shaft. */
const STAFF_ROOM = 64;
const STEP_IN_SECONDS = 0.44;
const STEP_OUT_SECONDS = 0.38;
/** And slides no further than this from the front hand, still on the shaft. */
const STAFF_GRIP_MAX = 96;

/**
 * The back arm reaching for a staff held in the front hand, wherever the
 * pose has put it: the shaft just below the front hand, the elbow bent down
 * and out of the way. The arm stretches no further than it can reach.
 */
function staffGrip(
  p: {
    lean: number;
    stretch: number;
    wrist: number;
    arms: { near: Limb };
  },
  nearShoulder: Point,
  farShoulder: Point,
): Limb {
  const upperArm = UPPER_ARM * (1 + p.stretch),
    forearm = FOREARM * (1 + p.stretch),
    { upper, lower } = p.arms.near,
    elbow = end(nearShoulder, upper + p.lean, upperArm),
    hand = end(elbow, upper + lower + p.lean, forearm),
    // Down the shaft from the front hand; further down when the shaft passes
    // close by the back shoulder, so that arm never folds into a chicken wing.
    down = p.wrist + upper + lower + 180,
    along = end({ x: 0, y: 0 }, down, 1),
    vx = hand.x - farShoulder.x,
    vy = hand.y - farShoulder.y,
    dot = vx * along.x + vy * along.y,
    room = STAFF_ROOM * (1 + p.stretch),
    clear = room * room - (vx * vx + vy * vy - dot * dot),
    slide =
      clear > 0
        ? Math.min(
            STAFF_GRIP_MAX,
            Math.max(STAFF_GRIP, -dot + Math.sqrt(clear)),
          )
        : STAFF_GRIP,
    grip = end(hand, down, slide),
    x = grip.x - farShoulder.x,
    y = grip.y - farShoulder.y,
    toward = (Math.atan2(-x, y) * 180) / Math.PI,
    { thigh, shin } = solveLeg(x, y, upperArm, forearm),
    // The leg solver bends its joint forward; an elbow bends the other way,
    // so it hangs down while the hand is ahead. With the hand drawn back
    // behind the shoulder that would lift it into a wing: there the forward
    // bend is the one that keeps the elbow low, eased in so it never snaps.
    back = { upper: 2 * toward - thigh - p.lean, lower: -shin },
    low = smooth((toward - 4) / 26);
  return {
    upper: back.upper + angleDelta(back.upper, thigh - p.lean) * low,
    lower: back.lower + (shin - back.lower) * low,
  };
}

/** `angle`, turned by whole turns to lie within half a turn of `to`. */
const near = (to: number, angle: number) => to + angleDelta(to, angle);

let motionQuery: MediaQueryList | undefined;
export const reducedMotion = () =>
  document.documentElement.classList.contains('reduced-motion') ||
  // One query object, kept: making a new one each call showed in profiles.
  (motionQuery ??= matchMedia('(prefers-reduced-motion: reduce)')).matches;

/** Whether characters get their pale rim: the Outline setting (see main.ts). */
const outlined = () => document.documentElement.dataset.outline !== 'false';

const OUTLINE_SECONDS = 0.16;
const WALK_CADENCE = 1.15;
const RUN_CADENCE = 1.5;
const MAX_CADENCE = 3.5;
const RUN_ON = 215;
const RUN_OFF = 180;
/** Cycles per second of a gait played in place (workshop, contact sheets). */
export const IN_PLACE_CADENCE = { walk: 1.05, run: RUN_CADENCE };
const IDLE_PERIOD = (Math.PI * 2) / 1.8;
/** Seconds to turn around through facing the viewer. */
export const TURN_TIME = 0.2;
const GESTURES = new Set<Motion>(['salute', 'purchase']);

type Travel = {
  to: Point;
  arc: number;
  start: number;
  end: number;
  from?: Point;
  launched?: boolean;
  basicJump?: 'in' | 'out';
};
export type Segment = {
  motion: Motion;
  hits?: number;
  travel?: Travel;
  ranges?: number[];
  duration?: number;
  /** Temporary stage direction, e.g. when made to attack one's own side. */
  facing?: number;
  /** Glancing reactions which must not interrupt a continuing attack. */
  recoils?: number[];
  shotReturn?: ShotReturn;
  carriedShot?: CarriedShot;
  guiding?: HumanoidRig;
};

/** Procedural stick skeleton. The public interface is shared by combat and travel. */
export class HumanoidRig {
  readonly root: Phaser.GameObjects.Container;
  private shade: Phaser.GameObjects.Ellipse;
  private rim: Phaser.GameObjects.Graphics;
  private ink: Phaser.GameObjects.Graphics;
  private speedShade?: Phaser.GameObjects.Rectangle;
  private speedBlur?: Phaser.GameObjects.Image;
  private pen: InkPen;
  private shieldSprite?: ShieldSprite;
  private outline: { shown: number; wanted: number } | null = null;
  private motion: Motion = 'idle';
  private hits = 1;
  private travel: Travel | undefined;
  private ranges: number[] = [];
  private shotReturn?: ShotReturn;
  private carriedShot?: CarriedShot;
  private guiding?: HumanoidRig;
  private recoils?: number[];
  private flinch = Infinity;
  private span: number | undefined;
  private queue: Segment[] = [];
  private armed = false;
  private elapsed = 0;
  private clock = 0;
  private walkClock = 0;
  private stride = 0.85;
  private runStride = 0.4;
  private speed = 0;
  private alert = false;
  private aiming = false;
  private parrying = false;
  private receiving = false;
  private smoke = false;
  private points?: {
    hips: Point;
    chest: Point;
    shoulder: Point;
    head: Point;
    hand: Point;
    tip?: Point;
  };
  private running = false;
  private limping = false;
  private pending: { delay: number; run: () => void; recovery?: number }[] = [];
  private origin: ClassId = 'balanced';
  private facing = 1;
  private stageFacing = 1;
  private segmentFacing?: number;
  private turn = { from: 1, age: Infinity };
  private placed = false;
  private back = false;
  private front = 0;
  private walking = false;
  private distance = 0;
  private dead = false;
  private weapon = 'starter';
  private look: EnemyLook | null = null;
  private npcProp: NpcProp | null = null;
  private outfit: Outfit | null = null;
  private habit: Habit | null = null;
  private attention = { shown: 0, wanted: 0 };
  private fidget = { wait: 2, at: -1 };
  private raise = 0;
  private blow = 0;
  private viewer = false;
  private base = { x: 0, y: 0, depth: 10 };
  private legLayer?: {
    root: Phaser.GameObjects.Container;
    ink: Phaser.GameObjects.Graphics;
    rim: Phaser.GameObjects.Graphics;
    pen: InkPen;
  };
  private offset: Point = { x: 0, y: 0 };
  private lift = 0;
  private past: ((ago: number) => RigPose) | null = null;
  private dust: DustEmitter;
  private clothSim = new ClothSim();
  private before = 0;
  private seed = 20_011;
  private step = 0;
  private age = 0;
  private displayed = samplePose('idle', 0, 'balanced');
  private blendFrom = this.displayed;
  private blendAge = 1;
  private blendTime = 0.24;
  private lastMotion: Motion = 'idle';
  /**
   * The shield this fighter has in a fight: how much (`points`, the most it
   * has had in `peak`), the player's equipped shield (`item`), how far the
   * carried shield is raised, a burst when it reaches zero, and the ring of
   * light that stands for shield from a guard move on one who carries none.
   * Until `known`, an enemy type's own shield is simply drawn (the workshop).
   */
  private guarded = {
    known: false,
    points: 0,
    peak: 0,
    item: null as ShieldId | null,
    guarding: false,
    raise: 0,
    at: { x: 0, y: 0 } as Point,
    burst: -1,
    colours: [0, 0] as [number, number],
    ward: 0,
    pop: -1,
  };

  constructor(scene: Phaser.Scene) {
    this.root = scene.add.container(0, 0).setDepth(10);
    this.shade = scene.add.ellipse(0, 1, 75, 13, 0x080d13, 0.22);
    this.root.add(this.shade);
    this.rim = scene.add.graphics();
    this.root.add(this.rim);
    this.ink = scene.add.graphics();
    this.root.add(this.ink);
    this.pen = new InkPen(this.ink, this.rim);
    this.dust = new DustEmitter(scene);
    this.tick(0);
  }

  setSkin(origin: ClassId) {
    this.origin = origin;
  }
  setWeapon(id: string) {
    this.weapon = id;
  }
  setLook(look: EnemyLook | null) {
    this.look = look;
  }
  setNpcProp(prop: NpcProp | null) {
    this.npcProp = prop;
  }
  setOutfit(outfit: Outfit | null) {
    this.outfit = outfit;
  }
  setHabit(habit: Habit | null) {
    this.habit = habit;
  }
  setAttentive(on: boolean) {
    this.attention.wanted = on ? 1 : 0;
  }
  setFacingViewer(on: boolean) {
    this.viewer = on;
  }
  setOutline(on: boolean) {
    const wanted = on ? 1 : 0;
    if (this.outline) this.outline.wanted = wanted;
    else this.outline = { shown: wanted, wanted };
  }
  setAlert(alert: boolean) {
    this.alert = alert;
  }
  setAiming(aiming: boolean) {
    this.aiming = aiming;
  }
  /** Holds the on-guard stance between turns while a parry is up. */
  setParrying(on: boolean) {
    this.parrying = on;
  }
  setReceiving(on: boolean) {
    this.receiving = on;
  }
  setLimp(on: boolean) {
    this.limping = on;
  }
  /**
   * How much shield this fighter has on screen, the most it can have (for
   * cracks), and the shield it has equipped if it is the player. `quiet`
   * clears it without a burst, as when a fight ends.
   */
  setShield(
    points: number,
    max = 0,
    item: ShieldId | null = null,
    quiet = false,
  ) {
    const g = this.guarded;
    g.item = item;
    if (!quiet && g.known && g.points > 0 && points <= 0) {
      if (this.carriedShield()) g.burst = this.age;
      else if (g.ward > 0.01) g.pop = this.age;
    }
    g.known = true;
    g.peak = points > 0 ? Math.max(g.peak, max, points) : 0;
    g.points = points;
  }
  /** Holds a carried shield up, as when it is the other side's turn. */
  setGuarding(on: boolean) {
    this.guarded.guarding = on;
  }
  /** The shield this fighter carries, whether or not it has shield left. */
  carriedShield(): ShieldId | 'tower' | 'round' | null {
    return (
      this.look?.shield ??
      (this.look?.accessory === 'shield' ? 'round' : null) ??
      this.guarded.item
    );
  }
  /** The carried shield, while there is shield to show it. */
  private shown() {
    const g = this.guarded;
    return g.known && g.points <= 0 ? null : this.carriedShield();
  }
  /** Whether a blow the shield soaks should be met with it raised. */
  carriesShield() {
    return !!this.shown();
  }
  /** 0 whole, 1 cracked (under half left), 2 splitting (under a quarter). */
  private cracks() {
    const { points, peak } = this.guarded;
    return peak <= 0
      ? 0
      : points < peak * 0.25
        ? 2
        : points < peak * 0.5
          ? 1
          : 0;
  }

  /** Where the body is on screen as last drawn, for effects drawn around it. */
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

  get accent() {
    return this.look?.accent ?? characterSkins[this.origin].accent;
  }

  /** Sample the exact catch or release, even between rendered frames. */
  handPosition(motion: Motion, time: number): Point {
    const { hand } = reachOf(
      samplePose(motion, time, this.origin),
      shotTurn(motion, time),
    );
    return {
      x: this.root.x + hand.x * this.root.scaleX * this.ink.scaleX,
      y: this.root.y + hand.y * this.root.scaleY,
    };
  }

  leaveCombat() {
    this.clearSpeedStrike();
    this.guiding = undefined;
    this.carriedShot = undefined;
    this.pending.length = 0;
    this.queue.length = 0;
    this.dust.clear();
    this.travel = undefined;
    this.offset = { x: 0, y: 0 };
    this.lift = 0;
    this.dead = false;
    this.alert = false;
    this.receiving = false;
    this.segmentFacing = undefined;
    this.motion = 'idle';
    this.armed = false;
    this.blend('idle');
    this.blendTime = 0.35;
  }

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
    this.stageFacing = facing;
    this.face(this.segmentFacing ?? facing);
    this.back = back;
  }

  private face(facing: number) {
    if (facing !== this.facing && this.placed) {
      const u = Math.min(1, this.turn.age / TURN_TIME);
      this.turn = {
        from: this.ink.scaleX,
        age: u < 1 ? TURN_TIME * (1 - u) : 0,
      };
    } else if (!this.placed) this.ink.setScale(facing, 1);
    this.placed = true;
    this.facing = facing;
  }

  locomotion(walking: boolean, distance?: number) {
    this.walking = walking;
    this.distance +=
      walking && distance !== undefined ? distance / this.root.scaleX : 0;
    if (walking && (GESTURES.has(this.motion) || this.span !== undefined)) {
      this.queue.length = 0;
      this.settle();
    }
  }

  play(motion: Motion, delay = 0) {
    if (delay) {
      this.pending.push({ delay, run: () => this.play(motion) });
      return;
    }
    const away = this.offset.x !== 0 || this.offset.y !== 0;
    this.start(
      away && motion !== 'defeat'
        ? [{ motion }, this.homeward()]
        : [{ motion }],
    );
  }

  hold(motion: Motion) {
    if (this.motion !== motion) this.play(motion);
  }

  /** A reflected finisher knocks the attacker home as it recoils. */
  repel(delay: number) {
    this.pending.push({
      delay,
      // Let the feet land before a fatal blow starts the fall, even if
      // the scheduled contact was rounded up to the next frame.
      recovery: durationOf('hit') + 0.08,
      run: () =>
        this.start([
          {
            motion: 'hit',
            travel: { to: { x: 0, y: 0 }, start: 0.12, end: 0.88, arc: 33 },
          },
        ]),
    });
  }

  rest(seconds: number) {
    this.start([{ motion: 'meditate', duration: seconds }]);
  }

  perform(
    motion: Motion,
    {
      hits = 1,
      reach,
      ranges = [],
      delay = 0,
      grounded = false,
    }: {
      hits?: number;
      reach?: Point;
      ranges?: number[];
      /** Keep the approach and retreat on the ground. */
      grounded?: boolean;
      /** Seconds to wait before it starts; the impact times include it. */
      delay?: number;
    } = {},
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
    // Light strikes use a quick grounded shuffle. Nervous fighters keep their
    // measured footwork and heavier melee moves keep the leap.
    const timid = this.timid();
    const step =
      !timid &&
      (grounded ||
        motion === 'jab' ||
        motion === 'thrust' ||
        motion === 'slice');
    const by = timid || step ? 'approach' : 'dash';
    const pounce = !!leap && by === 'dash' && isBasicSwing(motion);
    if (motion === 'speedStrike' && leap) {
      const { wind, snap } = strikeTiming.speedStrike;
      const span = durationOf(motion, hits);
      segments.push({
        motion,
        hits,
        travel: {
          to: leap,
          start: (wind - snap) / span,
          end: wind / span,
          arc: 0,
        },
      });
      segments.push(this.homeward());
    } else {
      if (leap)
        segments.push({
          motion: by,
          duration: step ? STEP_IN_SECONDS : undefined,
          travel: pounce
            ? {
                to: leap,
                start: 0.18,
                end: 0.85,
                arc: travelWindow.dash.arc * 0.7,
                basicJump: 'in',
              }
            : { to: leap, ...travelWindow[by] },
        });
      segments.push({ motion, hits, ranges });
      if (pounce)
        segments.push({
          motion: 'retreat',
          duration: 0.32,
          travel: {
            to: { x: 0, y: 0 },
            ...travelWindow.retreat,
            arc: 22,
            basicJump: 'out',
          },
        });
      else if (leap || away) segments.push(this.homeward(step));
    }
    if (delay > 0)
      this.pending.push({ delay, run: () => this.start(segments) });
    else this.start(segments);
    return isStrike(motion)
      ? impactTimes(motion, hits, { leap: !!leap && !step, by, ranges }).map(
          (list) =>
            list.map((t) => t + delay + (leap && step ? STEP_IN_SECONDS : 0)),
        )
      : [];
  }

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

  striking() {
    if (this.pending.length || this.queue.some((s) => isStrike(s.motion)))
      return true;
    if (!isStrike(this.motion)) return false;
    const contacts = contactTimes(this.motion, this.hits);
    return this.elapsed < contacts[contacts.length - 1] + 0.12;
  }

  setDead(dead: boolean) {
    if (dead && !this.dead)
      this.play(
        'defeat',
        Math.max(
          0.3,
          ...this.pending.map((p) => p.delay + (p.recovery ?? 0.25)),
        ),
      );
    if (!dead && this.dead) {
      this.pending.length = 0;
      this.play('idle');
    }
    this.dead = dead;
  }

  /**
   * How this fighter waits its turn: an enemy type's own stance, or for the
   * player (no look) in a fight with a sword, the swordsman's guard.
   */
  private stance(): Stance | undefined {
    if (this.look) return this.look.stance;
    return this.alert && this.weapon !== 'none' ? 'swordsman' : undefined;
  }
  /** Whether the sword is out: in a blow, or held in the waiting guard. */
  private swordOut() {
    return this.armed || (!this.look && this.stance() === 'swordsman');
  }
  private timid() {
    return this.look?.stance === 'nervous';
  }
  private homeward(step = false): Segment {
    const by = this.timid() || step ? 'withdraw' : 'retreat';
    return {
      motion: by,
      duration: step ? STEP_OUT_SECONDS : undefined,
      travel: { to: { x: 0, y: 0 }, ...travelWindow[by] },
    };
  }
  private duration() {
    return this.span ?? durationOf(this.motion, this.hits);
  }
  start(segments: Segment[]) {
    this.armed = segments.some((s) => melee.has(s.motion));
    this.queue = segments.slice(1);
    this.begin(segments[0]);
  }
  private begin(segment: Segment) {
    this.blend(segment.motion);
    this.segmentFacing = segment.facing;
    this.face(this.segmentFacing ?? this.stageFacing);
    this.motion = segment.motion;
    this.hits = segment.hits ?? 1;
    this.span = segment.duration;
    this.ranges = segment.ranges ?? [];
    this.shotReturn = segment.shotReturn;
    this.carriedShot = segment.carriedShot;
    this.guiding = segment.guiding;
    this.recoils = segment.recoils;
    this.travel = segment.travel && {
      ...segment.travel,
      from: segment.travel.from ?? { ...this.offset },
    };
    this.elapsed = 0;
    this.before = -1;
  }
  private settle() {
    if (this.travel) this.offset = { ...this.travel.to };
    this.segmentFacing = undefined;
    this.face(this.stageFacing);
    this.motion = 'idle';
    this.hits = 1;
    this.span = undefined;
    this.travel = undefined;
    this.ranges = [];
    this.shotReturn = undefined;
    this.carriedShot = undefined;
    this.guiding = undefined;
    this.recoils = undefined;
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
        : to === 'hit' ||
            to === 'brushIn' ||
            to === 'brushOut' ||
            to === 'sweepHigh' ||
            to === 'sweepLow' ||
            to === 'returnShot' ||
            to === 'returnPalm'
          ? 0.07
          : to === 'walk' || to === 'idle' || to === 'run' || to === 'ready'
            ? 0.24
            : 0.14;
    this.lastMotion = to;
  }
  private retargetStride(speed: number, weight: number) {
    const scale = (distance: (stride: number) => number, cadence: number) =>
      clamp01((speed / cadence - distance(0)) / (distance(1) - distance(0)));
    this.stride += (scale(cycleDistance, WALK_CADENCE) - this.stride) * weight;
    this.runStride +=
      (scale(runCycleDistance, RUN_CADENCE) - this.runStride) * weight;
  }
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
      this.legLayer = { root, ink, rim, pen: new InkPen(ink, rim) };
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

  /**
   * Advances simulation by `delta` ms. Pass `render = false` on intermediate
   * fast-combat substeps so vector graphics are redrawn only once per frame.
   */
  tick(
    delta: number,
    render = true,
    still = reducedMotion(),
    showOutline = outlined(),
  ) {
    const visible = this.root.visible;
    if (!visible) {
      if (this.legLayer) this.legLayer.root.setVisible(false);
      this.dust.step(frameSeconds(delta), false, this.base.depth + 0.6, render);
      return;
    }

    const dt = frameSeconds(delta);
    this.step = dt;
    if (this.outline && this.outline.shown !== this.outline.wanted) {
      const { shown, wanted } = this.outline,
        move = still ? 1 : dt / OUTLINE_SECONDS;
      this.outline.shown =
        shown < wanted
          ? Math.min(wanted, shown + move)
          : Math.max(wanted, shown - move);
    }

    const fidgets = this.outfit?.kind ?? (this.habit ? 'rest' : null);
    if (fidgets) {
      const a = this.attention,
        fidget = this.fidget,
        move = still ? 1 : dt / ATTENTION_SECONDS;
      a.shown =
        a.shown < a.wanted
          ? Math.min(a.wanted, a.shown + move)
          : Math.max(a.wanted, a.shown - move);
      // Smith hammers steadily and Mystic drifts continuously; skip idle fidget timers for both.
      if (fidgets !== 'smith' && fidgets !== 'mystic') {
        if (still) fidget.at = -1;
        else if (fidget.at >= 0) {
          fidget.at += dt / (fidgets === 'rest' ? RUB_SECONDS : FIDGET_SECONDS);
          if (fidget.at >= 1) {
            const [least, more] = FIDGET_PAUSE[fidgets];
            fidget.at = -1;
            fidget.wait = least + this.random() * more;
          }
        } else if (
          (fidgets !== 'cook' && fidgets !== 'robe' ? true : !a.wanted) &&
          (fidget.wait -= dt) <= 0
        )
          fidget.at = 0;
      }
      this.raise =
        fidgets === 'watch' || fidgets === 'armour' ? spearLift(fidget.at) : 0;
    }

    this.age += dt;
    this.clock = (this.clock + dt) % IDLE_PERIOD;
    this.elapsed += dt;
    if (this.pending.length) {
      const due: (() => void)[] = [];
      let write = 0;
      for (let i = 0; i < this.pending.length; i++) {
        const item = this.pending[i];
        item.delay -= dt;
        if (item.delay <= 0) due.push(item.run);
        else this.pending[write++] = item;
      }
      this.pending.length = write;
      for (const run of due) run();
    }

    while (this.queue.length && this.elapsed >= this.duration()) {
      const over = this.elapsed - this.duration();
      if (this.travel) this.offset = { ...this.travel.to };
      const next = this.queue.shift()!;
      const prepared =
        this.motion === 'dash' && isBasicSwing(next.motion)
          ? firstWindup(next.motion)
          : 0;
      this.begin(next);
      this.elapsed = over + prepared;
      if (prepared) this.blendAge = this.blendTime;
    }
    if (this.motion !== 'defeat' && this.elapsed >= this.duration())
      this.settle();
    if (this.travel) {
      const { from, to, start, end: finish, arc } = this.travel;
      const progress = this.elapsed / this.duration();
      const u = clamp01((progress - start) / (finish - start));
      // A palm launch starts at speed, then runs out into the first strike.
      // Carry speed into the plant. Only the back hop eases off on approach.
      const e =
        this.travel.basicJump === 'in'
          ? u * (1 + 0.18 * (1 - u))
          : this.travel.launched
            ? 1 - (1 - u) ** 2.5
            : smooth(u);
      this.offset = {
        x: from!.x + (to.x - from!.x) * e,
        y: from!.y + (to.y - from!.y) * e,
      };
      const flight = this.travel.launched ? e : u;
      this.lift = this.travel.basicJump
        ? 4 * u * (1 - u) * arc
        : u > 0 && u < 1
          ? Math.sin(flight * Math.PI) * arc
          : 0;
    } else this.lift = 0;
    this.applyRoot();

    const guarded = this.guarded;
    guarded.raise +=
      ((guarded.guarding ? 1 : 0) - guarded.raise) *
      (still ? 1 : approach(dt, 7));
    const warded = guarded.points > 0 && !this.carriedShield() ? 1 : 0;
    guarded.ward += (warded - guarded.ward) * (still ? 1 : approach(dt, 5));

    this.turn.age += dt;
    const turned = still ? 1 : Math.min(1, this.turn.age / TURN_TIME);
    this.ink.setScale(turned < 0.5 ? this.turn.from : this.facing, 1);
    this.front = this.viewer ? 1 : Math.sin(Math.PI * smooth(turned));

    if (this.walking && dt > 0) {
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
              : this.receiving
                ? 'receive'
                : this.parrying
                  ? 'parry'
                  : 'ready'
            : 'idle';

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

    const stillInfinite =
      still &&
      (motion === 'walk' ||
        motion === 'run' ||
        durationOf(motion) === Infinity);
    let poseTime =
      this.travel && this.span
        ? (this.elapsed * durationOf(motion)) / this.span
        : this.elapsed;
    // Fit the dash's existing crouch, tuck and plant to the new flight window.
    if (this.travel?.basicJump === 'in') {
      const { start, end } = this.travel;
      const dash = travelWindow.dash;
      const t = this.elapsed / this.duration();
      poseTime =
        durationOf('dash') *
        (t < start
          ? (dash.start * t) / start
          : t < end
            ? dash.start +
              ((dash.end - dash.start) * (t - start)) / (end - start)
            : dash.end + ((1 - dash.end) * (t - end)) / (1 - end));
    }
    let target = stillInfinite
      ? samplePose(motion === 'run' ? 'walk' : motion, 0, this.origin, {
          stride: this.stride,
        })
      : samplePose(
          motion,
          motion === 'walk' || motion === 'run'
            ? this.walkClock
            : durationOf(motion) === Infinity
              ? this.clock
              : poseTime,
          this.origin,
          {
            stride: motion === 'run' ? this.runStride : this.stride,
            hits: this.hits,
          },
        );
    // An enemy with a stance of its own waits in it, and ends every blow,
    // flinch and leap back in it.
    const stance = this.stance();
    if (stance && (motion === 'ready' || motion === 'idle'))
      applyStance(target, stance, this.clock, !!this.shown());
    else if (stance && !stillInfinite && motion !== 'defeat') {
      // A sword held upright stays cocked through the leap in and the
      // wind-up of a blow; an uppercut lets it drop back from the start.
      if (
        (stance === 'basic' || stance === 'swordsman') &&
        (motion === 'dash' ||
          (isStrike(motion) && motion !== 'uppercut' && motion !== 'basicRise'))
      )
        target.wrist += swordCock(
          isStrike(motion)
            ? this.elapsed / contactTimes(motion, this.hits)[0]
            : 0,
        );
      // The way home, and a walk either way, are posed on the stance itself.
      const onStance =
          motion === 'retreat' ||
          motion === 'approach' ||
          motion === 'withdraw',
        back = onStance
          ? 1
          : stanceShare(motion, this.elapsed, this.duration(), this.hits);
      if (back > 0) {
        const waiting = samplePose('ready', this.clock, this.origin);
        applyStance(waiting, stance, this.clock, !!this.shown());
        if (onStance) applyKeys(waiting, motion, poseTime);
        // Keyed angles can be a full turn away from the stance's: bring them
        // within half a turn first, so the way back is the short way round.
        target.wrist = near(waiting.wrist, target.wrist);
        for (const side of ['near', 'far'] as const) {
          const arm = target.arms[side],
            rest = waiting.arms[side];
          arm.upper = near(rest.upper, arm.upper);
          arm.lower = near(rest.lower, arm.lower);
        }
        target = blendPose(target, waiting, back);
      }
    }
    // From the apex to touchdown, draw back into
    // the upcoming swing and stay there through the dash's landing frames.
    const next = this.queue[0]?.motion;
    if (motion === 'dash' && this.travel && next && isBasicSwing(next)) {
      const { start, end } = this.travel;
      const apex = (start + end) / 2;
      const descent = smooth(
        (this.elapsed / this.duration() - apex) / (end - apex),
      );
      if (descent > 0) {
        const wound = samplePose(next, firstWindup(next), this.origin);
        if (
          next === 'basicCut' &&
          (stance === 'basic' || stance === 'swordsman')
        )
          wound.wrist += swordCock(0);
        target = blendPose(target, wound, descent);
      }
    }
    // A tall shield stays out in front through every blow, hit and guard,
    // as in the waiting stance; only a fall lets it go.
    const held = this.shown();
    if (held === 'tower' && motion !== 'defeat')
      target.arms.far = { upper: -60, lower: -44 };
    // A shield on the forearm is carried in front, lowered and easy until
    // the other side's turn, then held up; a flinch brings it up too.
    else if (
      held &&
      held !== 'round' &&
      (motion === 'ready' || motion === 'idle' || motion === 'hit')
    ) {
      const up = motion === 'hit' ? 1 : smooth(guarded.raise);
      // A big shield hangs lower, its weight on a straighter arm.
      target.arms.far =
        (this.look?.shieldScale ?? 1) > 1.5
          ? { upper: -6 - 26 * up, lower: -50 - 20 * up }
          : { upper: -20 - 22 * up, lower: -62 - 14 * up };
    }
    const weight = smooth(this.blendAge / this.blendTime);
    const folding = weight < 1 && (!!this.blendFrom.legs || !!target.legs);
    const p = stillInfinite
      ? target
      : blendPose(
          folding ? this.withLegs(this.blendFrom) : this.blendFrom,
          folding ? this.withLegs(target) : target,
          weight,
        );
    if (this.travel?.basicJump) {
      const { start, end, basicJump } = this.travel;
      const t = this.elapsed / this.duration();
      const landing = clamp01((t - end) / (1 - end));
      const dip = Math.sin(Math.PI * landing);
      const trailing =
        smooth((t - (start + end) / 2) / ((end - start) / 2)) *
        (1 - smooth(landing));
      if (basicJump === 'in') {
        p.y += 9 * dip;
        p.lean += 5 * dip;
        p.feet.far.y -= 9 * trailing;
      } else {
        p.lean += (9 * this.lift) / this.travel.arc;
        p.feet.near.y -= 11 * trailing;
      }
    }
    if (this.lift > 0 && this.travel && isStrike(motion)) {
      // A redirected wind-up is airborne. Tuck the leading knee and let
      // the trailing foot drag back until the runner plants for contact.
      const air = this.lift / this.travel.arc;
      p.feet.near.y -= 26 * air;
      p.feet.near.toe += 28 * air;
      p.feet.far.x -= 36 * air;
      p.feet.far.y -= 20 * air;
      p.feet.far.toe += 32 * air;
      p.lean += 21 * air;
    }
    if (this.guiding && render && !still && this.elapsed <= CATCH + TURN)
      this.guideShoulder(p, this.guiding);
    this.flinch = Infinity;
    if (!still && this.recoils) {
      for (const time of this.recoils) {
        const age = this.elapsed - time;
        if (age >= 0 && age < 0.16) {
          this.flinch = age;
          const kick = Math.sin((Math.PI * age) / 0.16);
          p.x -= 14 * kick;
          p.lean -= 17 * kick;
          p.head -= 10 * kick;
          p.arms.near.upper += 24 * kick;
          break;
        }
      }
    }
    if (still) p.cloth = p.slash = p.glow = 0;

    if (
      this.habit === 'leg' &&
      this.fidget.at >= 0 &&
      (motion === 'meditate' || motion === 'lounge')
    ) {
      const { press, stroke } = legRub(this.fidget.at);
      p.spine += 7 * press;
      p.head += 11 * press;
      p.arms.near.upper += -8 * press + 12 * stroke;
      p.arms.near.lower += 9 * press - 21 * stroke;
    }
    this.blow = 0;
    if (this.outfit?.kind === 'smith' && motion === 'work') {
      const blow = still ? 0 : hammerBlow(this.age);
      this.blow = blow;
      if (blow < 0) p.arms.near.lower += 60 * blow;
      else {
        p.arms.near.upper -= 10 * blow;
        p.arms.near.lower += 5 * blow;
      }
    }
    if (this.limping && motion === 'walk') {
      const hurt = Math.max(0, Math.sin(this.walkClock * Math.PI * 2));
      p.y += hurt * 6;
      p.lean += 7 + hurt * 7;
    }

    const hits = this.hits,
      elapsed = this.elapsed;
    this.past =
      isStrike(motion) && weight >= 1 && !still
        ? (ago) =>
            samplePose(motion, Math.max(0, elapsed - ago), this.origin, {
              hits,
            })
        : null;
    this.displayed = p;
    if (!still) {
      for (const cue of groundCues(this.motion, this.hits)) {
        const jump = this.travel?.basicJump;
        const landing = jump && cue.at > durationOf(motion) / 2;
        const at =
          jump && this.travel
            ? this.duration() * (landing ? this.travel.end : this.travel.start)
            : cue.at;
        if (at > this.before && at <= this.elapsed)
          this.dust.kickUp(
            landing ? { ...cue, where: jump === 'in' ? 'near' : 'far' } : cue,
            p,
            this.root.x,
            this.base.y + this.offset.y,
            this.root.scaleX,
            this.facing,
            this.random,
          );
      }
      if (this.motion === 'fire') {
        const shot = contactTimes('fire', 1)[0];
        if (shot > this.before && shot <= this.elapsed) this.smoke = true;
      }
    }
    // Reuse the last drawn frame, including cloth and headband springs.
    // The motion clock keeps advancing so the dash starts on its cue.
    if (motion === 'speedStrike' && !still) {
      const { wind, snap } = strikeTiming.speedStrike;
      const launch = wind - snap;
      if (this.elapsed >= launch - SPEED_STILL && this.elapsed < launch)
        render = false;
    }
    this.before = this.elapsed;
    this.dust.step(dt, visible, this.base.depth + 0.6, render);
    if (render) {
      if (motion === 'speedStrike' && this.travel && !still)
        this.speedStrikeEffects();
      else if (this.speedShade) this.clearSpeedStrike();
      this.draw(p, still, showOutline);
    }
  }

  private clearSpeedStrike() {
    this.speedShade?.destroy();
    this.speedShade = undefined;
    if (this.speedBlur) {
      const texture = this.speedBlur.texture;
      this.speedBlur.destroy();
      texture.destroy();
      this.speedBlur = undefined;
    }
  }

  /** Integrate the character's ink along the dash once, then stretch the
   * resulting texture with the fighter's actual travel on each frame. */
  private makeSpeedBlur() {
    const scene = this.root.scene;
    const pose = document.createElement('canvas');
    pose.width = 300;
    pose.height = 230;
    const ink = scene.add.graphics().translateCanvas(160, 220);
    ink.commandBuffer = ink.commandBuffer.concat(this.ink.commandBuffer);
    ink.generateTexture(pose, pose.width, pose.height);
    ink.destroy();

    const trail = document.createElement('canvas');
    trail.width = 640;
    trail.height = pose.height;
    const ctx = trail.getContext('2d')!;
    // Closely spaced samples merge into continuous bands. The oldest
    // ink narrows and fades, leaving the strongest color near the body.
    for (let x = 0; x <= trail.width; x += 4) {
      const t = x / trail.width;
      const height = 0.45 + 0.55 * t;
      ctx.globalAlpha = 0.115 * t;
      ctx.drawImage(
        pose,
        x - 160,
        112 * (1 - height),
        pose.width,
        pose.height * height,
      );
    }
    // Blend the leading edge into the lunge even where the legs separate.
    const taper = ctx.createLinearGradient(0, 0, trail.width, 0);
    taper.addColorStop(0, 'transparent');
    taper.addColorStop(0.14, 'black');
    taper.addColorStop(0.9, 'black');
    taper.addColorStop(1, 'transparent');
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = taper;
    ctx.fillRect(0, 0, trail.width, trail.height);
    const texture = scene.textures.addCanvas('speed-strike-blur', trail, true)!;
    return scene.add
      .image(0, 0, texture)
      .setOrigin(1, 220 / trail.height)
      .setDepth(this.base.depth - 0.1);
  }

  private speedStrikeEffects() {
    const { wind, snap } = strikeTiming.speedStrike;
    const age = this.elapsed - (wind - snap);
    const scene = this.root.scene;
    if (age >= snap + 0.28) {
      if (this.speedShade) this.clearSpeedStrike();
      return;
    }
    this.speedShade ??= scene.add
      .rectangle(800, 450, 1600, 900, 0x101424)
      .setDepth(-1);
    this.speedShade.setAlpha(
      0.21 * smooth(this.elapsed / 0.24) * (1 - smooth(age / 0.14)),
    );
    if (age < 0) return;
    this.speedBlur ??= this.makeSpeedBlur();
    const fade = smooth((age - snap) / 0.28);
    this.speedBlur
      .setPosition(this.root.x + 66, this.root.y)
      .setScale(
        ((this.offset.x + 188) * (1 - 0.5 * fade)) / this.speedBlur.width,
        this.root.scaleY,
      )
      .setAlpha(0.86 * (1 - fade));
  }

  /** Reach the near edge of the turning shoulder, including its vertical dip. */
  private guideShoulder(p: RigPose, runner: HumanoidRig) {
    const weight = smooth(1 + (this.elapsed - CATCH) / 0.035);
    if (!weight) return;
    const { shoulder, scale } = runner.anchors();
    const { origin } = reachOf(p);
    const x =
      (shoulder.x - 12 * scale - this.root.x) / this.root.scaleX - origin.x;
    const y = (shoulder.y - this.root.y) / this.root.scaleY - origin.y;
    const reach = Math.hypot(x, y) / (UPPER_ARM + FOREARM);
    p.stretch += weight * Math.max(0, Math.min(0.22, reach - 0.98) - p.stretch);
    // Mirror the two-bone solution so the elbow folds down.
    const { thigh, shin } = solveLeg(
      -x,
      y,
      UPPER_ARM * (1 + p.stretch),
      FOREARM * (1 + p.stretch),
    );
    const arm = p.arms.near;
    arm.upper += angleDelta(arm.upper, -thigh - p.lean) * weight;
    arm.lower += angleDelta(arm.lower, -shin) * weight;
  }

  private random = () => {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  };

  private draw(pose: RigPose, still: boolean, showOutline: boolean) {
    const look = this.look;
    const f = pose.legs ? 0 : this.front,
      p = f > 0.001 ? faceViewer(pose, f, this.motion, this.raise) : pose;
    const angle = shotTurn(this.motion, this.elapsed);
    const profile = angle ? Math.cos(angle) : 1;
    const depth = angle ? Math.sin(angle) : 0;
    const sinceCatch = this.elapsed - SHOT_REACH;
    const carried =
      sinceCatch >= 0 && sinceCatch < SHOT_RELEASE
        ? this.carriedShot
        : undefined;
    const alpha = p.alpha * (look?.alpha ?? 1);
    const struck =
      (this.motion === 'hit' ? this.elapsed : this.flinch) < HIT_STOP + 0.015 &&
      !still;
    const size = Math.abs(this.root.scaleX) || 1;
    this.rim
      .clear()
      .setAlpha(alpha ** 3)
      .setScale(this.ink.scaleX, this.ink.scaleY);
    this.ink.clear().setAlpha(alpha);
    this.shieldSprite?.hide();

    const rim = this.outline?.shown ?? 1;
    const rimming = showOutline && rim > 0.02;
    const rimWidth =
      (rim * Math.max(RIM.small, RIM.px * Math.min(1, size))) / size;
    const rimColor = struck ? RIM.struck : RIM.color;
    let g = this.pen.begin(rimWidth, rimColor, rimming);

    let legs = g;
    if (this.legLayer) {
      const { root, ink, rim: legRim, pen } = this.legLayer;
      root
        .setPosition(this.root.x, this.root.y)
        .setScale(this.root.scaleX, this.root.scaleY)
        .setVisible(this.root.visible);
      ink.clear().setAlpha(alpha).setScale(this.ink.scaleX, this.ink.scaleY);
      legRim
        .clear()
        .setAlpha(alpha ** 3)
        .setScale(this.ink.scaleX, this.ink.scaleY);
      legs = pen.begin(rimWidth, rimColor, rimming);
    }

    const ink = struck ? PAPER : 0x101316,
      body = struck ? 0xf2e8d6 : 0x232a31,
      back = struck ? 0xe4d9c5 : 0x30383d,
      even = mixColor(ink, back, 0.5);
    const black = mixColor(ink, even, f),
      rear = mixColor(back, even, f);
    const width = (near: number, far: number, isNear: boolean) =>
      (isNear ? near : far) + ((near + far) / 2 - (isNear ? near : far)) * f;
    const banded =
      this.outfit?.kind === 'armour' ? this.outfit.band : undefined;
    const accent = banded ?? look?.cloth ?? characterSkins[this.origin].cloth,
      light = this.accent;
    const stroke = (a: Point, b: Point, w: number, color = black) =>
      g.capsule(a.x, a.y, b.x, b.y, w, color);

    const height = Math.min(1, this.lift / 110);
    this.shade
      .setPosition(p.x * 0.4, 1 + this.lift)
      .setScale((1 + p.y * 0.004) * (1 - height * 0.35), 1 - height * 0.2)
      .setAlpha(
        Math.max(0.08, 0.22 + p.y * 0.0016) * p.alpha * (1 - height * 0.5),
      );

    if (look?.form === 'wisp') {
      drawWisp(g, p, this.age, this.dead, accent, light);
      g.rimming = false;
      drawShots(
        g,
        this.motion,
        this.hits,
        this.elapsed,
        this.ranges,
        this.root.scaleX,
        light,
        this.shotReturn,
      );
      return;
    }
    if (look?.form === 'crawler') {
      drawCrawler(g, p, this.age, this.walking || this.armed, accent, light);
      g.rimming = false;
      drawShots(
        g,
        this.motion,
        this.hits,
        this.elapsed,
        this.ranges,
        this.root.scaleX,
        light,
        this.shotReturn,
      );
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

    const seated =
      this.viewer &&
      !!pose.legs &&
      (this.outfit?.kind === 'scribe' ||
        this.outfit?.kind === 'mystic' ||
        this.outfit?.kind === 'clerk');
    const outfit = f > 0.999 || seated ? this.outfit : null;
    const attention = smooth(this.attention.shown),
      fidget = fidgetWave(this.fidget.at) * (1 - attention);

    if (outfit?.kind === 'cook') {
      drawCook(g, outfit, accent, hips, shoulder, head, attention, fidget);
      g.rimming = false;
      return;
    }
    if (outfit?.kind === 'clerk') {
      drawClerk(
        g,
        this.shade,
        outfit,
        accent,
        hips,
        shoulder,
        head,
        attention,
        fidget,
      );
      g.rimming = false;
      return;
    }
    if (outfit?.kind === 'mystic') {
      drawMystic(
        g,
        this.shade,
        outfit,
        accent,
        hips,
        shoulder,
        head,
        attention,
        this.age,
        still,
      );
      g.rimming = false;
      return;
    }
    if (outfit?.kind === 'scribe') {
      drawScribe(g, outfit, accent, hips, shoulder, head, attention, fidget);
      g.rimming = false;
      return;
    }

    const smith = this.outfit?.kind === 'smith' ? this.outfit : null,
      bulk = smith
        ? { arm: 1.4, leg: 1.25, belly: 1.6, chest: 1.85, neck: 1.4 }
        : look?.build === 'burly'
          ? { arm: 1.35, leg: 1.2, belly: 1.45, chest: 1.7, neck: 1.35 }
          : { arm: 1, leg: 1, belly: 1, chest: 1, neck: 1 };
    const robe = outfit?.kind === 'robe' ? outfit : null,
      watch = outfit?.kind === 'watch' ? outfit : null,
      dealer = outfit?.kind === 'dealer' ? outfit : null,
      armour = outfit?.kind === 'armour' ? outfit : null,
      sleeved = !!robe || !!dealer,
      folded = { x: hips.x, y: hips.y + 3 };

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

    // Only compute strike smear snapshots while actually in a strike (never while idle).
    let path: ReachSnapshot[] = [];
    let before: ReachSnapshot[] = [];
    let fast = 0;
    if (this.past) {
      const now = reachOf(p);
      before = Array.from({ length: SMEAR_STEPS }, (_, j) =>
        reachOf(this.past!(((j + 1) * SMEAR_SECONDS) / SMEAR_STEPS)),
      );
      path = [now, ...before];
      let travel = 0;
      for (let j = 0; j < before.length; j++)
        travel += Math.hypot(
          before[j].hand.x - path[j].hand.x,
          before[j].hand.y - path[j].hand.y,
        );
      fast = clamp01((travel - SMEAR_MIN) / (SMEAR_FULL - SMEAR_MIN));
    }

    drawBodyMultiples(g, before, hips, fast, body, black);
    if (dealer) drawDealerBack(g, shoulder);
    drawLeg(
      legs,
      farHip,
      p.feet.far,
      width(16, 14, false) * bulk.leg,
      rear,
      f,
      p.legs?.far,
      profile,
    );
    // A staff is held in both hands, but for a fall.
    const farArm =
      look?.weapon === 'brush' && this.motion !== 'defeat'
        ? staffGrip(p, nearShoulder, farShoulder)
        : p.arms.far;
    const weaponAt = (hand: Point, backHand: Point): WeaponDrawContext => ({
      g,
      p,
      hand,
      backHand,
      accent,
      light,
      look,
      weapon: this.weapon,
      armed: this.swordOut(),
      motion: this.motion,
      elapsed: this.elapsed,
      duration: this.duration(),
      still,
      onMuzzleSmoke: (muzzleTip) => {
        if (!this.smoke) return;
        this.smoke = false;
        const s = this.root.scaleY,
          side = this.ink.scaleX;
        this.dust.spawnSmoke(
          this.root.x + muzzleTip.x * side * this.root.scaleX,
          this.root.y + muzzleTip.y * s,
          s,
          side,
          this.random,
        );
      },
    });
    const holdWeapon = (hand: Point, backHand: Point) =>
      drawHeldWeapon(weaponAt(hand, backHand));
    // Where a hand will be, before its arm is drawn over what it holds.
    const handAt = (from: Point, limb: Limb) =>
      end(
        end(from, limb.upper + p.lean, UPPER_ARM * (1 + p.stretch)),
        limb.upper + limb.lower + p.lean,
        FOREARM * (1 + p.stretch),
      );
    // A second knife goes in the back hand, under that arm, behind the body.
    if (!sleeved)
      drawOffHandWeapon(weaponAt(handAt(farShoulder, farArm), folded));
    const backHand = sleeved
      ? folded
      : drawArm(
          g,
          farShoulder,
          farArm,
          p.lean,
          p.stretch,
          width(14, 12, false) * bulk.arm,
          rear,
        );
    // The far arm's bracer goes on with that arm, behind the body.
    if (look?.garb && !sleeved)
      drawGarbOverArms(g, look, p.lean, p.stretch, [
        [farShoulder, farArm, backHand, width(14, 12, false) * bulk.arm],
      ]);
    const restingHand =
      (this.motion === 'watch' || depth < 0) && !sleeved
        ? drawArm(
            g,
            nearShoulder,
            p.arms.near,
            p.lean,
            p.stretch,
            width(14, 12, true),
            black,
            angle,
          )
        : null;
    if (carried && restingHand)
      drawCarriedShot(g, carried, restingHand, sinceCatch, depth);
    const held = this.shown(),
      cracks = this.cracks(),
      fallen = Math.abs(p.lean) > 55;
    if (held === 'round') {
      drawEnemyShield(g, backHand, accent, light);
      this.guarded.at = backHand;
      drawCracks(g, backHand, 180, 24, cracks);
    } else if (held === 'tower') {
      drawTowerShield(g, backHand, fallen);
      this.guarded.at = { x: backHand.x + 5, y: backHand.y + 6 };
      drawCracks(g, this.guarded.at, fallen ? 90 : 180, 52, cracks);
    }
    if (held === 'round' || held === 'tower')
      this.guarded.colours = [accent, mixColor(accent, 0x000000, 0.45)];
    stroke(farHip, nearHip, 16, body);
    drawLeg(
      legs,
      nearHip,
      p.feet.near,
      width(16, 14, true) * bulk.leg,
      black,
      f,
      p.legs?.near,
      profile,
    );
    const girth = 1 - p.squash * 0.7;
    stroke(hips, chest, 21 * girth * bulk.belly, body);
    stroke(chest, shoulder, 20 * girth * bulk.chest, body);
    if (angle) stroke(farShoulder, nearShoulder, 16, body);
    stroke(shoulder, head, 11 * bulk.neck, body);
    if (smith) {
      stroke(
        { x: hips.x - 13, y: hips.y - 4 },
        { x: hips.x + 13, y: hips.y - 4 },
        8,
        accent,
      );
      drawSmithApron(g, smith, hips, shoulder);
    }
    // A fighter's clothes go over the body and under the near arm.
    if (look?.garb) drawGarb(g, look, hips, shoulder, p.feet);
    if (watch) drawMantle(g, watch, shoulder);
    if (dealer) drawDealer(g, dealer, hips, shoulder, fidget);
    if (armour)
      drawArmour(g, armour, hips, shoulder, [
        [nearHip, p.feet.near],
        [farHip, p.feet.far],
      ]);
    const headwear =
      look?.accessory === 'hood' ||
      look?.accessory === 'strawhat' ||
      look?.accessory === 'cap' ||
      look?.accessory === 'cowl' ||
      look?.accessory === 'ironhat' ||
      look?.accessory === 'tallhat';
    const showTails = !headwear && !robe && !watch && !dealer;
    const showSash = !!smith || (!robe && !dealer);
    const knot = { x: head.x - 17 * (1 - f) * profile, y: head.y };
    let upperTail = knot,
      lowerTail = knot,
      sashEnd = hips;
    if (showTails || showSash) {
      const flutter = p.cloth;
      const lerp = (a: Point, b: Point): Point => ({
        x: a.x + (b.x - a.x) * f,
        y: a.y + (b.y - a.y) * f,
      });
      const s = this.root.scaleX || 1,
        ox = ((this.base.x + this.offset.x) / s) * this.facing,
        oy = (this.base.y + this.offset.y) / s - this.lift;
      [upperTail, lowerTail, sashEnd] = this.clothSim.drag(
        [
          lerp(
            { x: head.x - 42 * profile, y: head.y + 7 + flutter },
            { x: head.x - 11, y: head.y + 25 },
          ),
          lerp(
            { x: head.x - 37 * profile, y: head.y + 17 - flutter },
            { x: head.x + 11, y: head.y + 25 },
          ),
          lerp(
            { x: hips.x - 25 * profile, y: hips.y + 16 + flutter },
            { x: hips.x + 13, y: hips.y + 19 },
          ),
        ],
        [knot, knot, hips],
        ox,
        oy,
        this.step,
        still,
      );
    }
    const drawSash = () => {
      if (smith) stroke({ x: hips.x - 12, y: hips.y - 2 }, sashEnd, 5, accent);
      // A long robe has its own belt. A sash end below a cloak reads as one more
      // knife, and below a breastplate as a spear's butt: those keep the band
      // and lose the tie.
      else if (!robe && !dealer && look?.garb !== 'robe') {
        const tied = look?.garb !== 'cloak' && look?.garb !== 'plate';
        // The sash spans the waist: wider round armour or a burly belly.
        const girthExtra = armour ? 11 : (bulk.belly - 1) * 13;
        stroke(
          { x: hips.x - 8 - 2 * f - girthExtra, y: hips.y - 4 },
          { x: hips.x + 8 + 2 * f + girthExtra, y: hips.y - 4 },
          armour || bulk.belly > 1 ? 9 : 8,
          accent,
        );
        const tie = {
            x: hips.x + (10 + girthExtra * 0.7) * f,
            y: hips.y - 3 * f,
          },
          tail = { x: sashEnd.x + girthExtra * 0.7, y: sashEnd.y };
        if (tied) stroke(tie, tail, 5, accent);
        if (f > 0.5 && tied) {
          stroke(tie, { x: tail.x - 5, y: tail.y - 7 }, 4, accent);
          g.fillStyle(accent, 1).fillCircle(tie.x, tie.y, 5);
        }
      }
    };
    // Over a fighter's own clothes, the belt goes under the near arm too.
    const sashUnderArm = !!look?.garb;
    if (sashUnderArm) drawSash();
    // A shield gripped in the off hand goes over the body and under the
    // near arm.
    if (held && held !== 'round' && held !== 'tower' && !sleeved) {
      const forearm = farArm.upper + farArm.lower + p.lean;
      const playerShield = held === this.guarded.item;
      const pose = carriedShieldPose(
        held,
        backHand,
        forearm,
        playerShield ? 1.35 : (this.look?.shieldScale ?? 1),
      );
      if (playerShield) {
        pose.size *= 1.15;
        // Hang 65% of the shield below the grip, then lift it 7 scene pixels.
        pose.at = end(backHand, pose.top + 180, pose.size * 0.3);
        pose.at.y -= 7 / size;
      }
      const texture = shieldTexture(this.root.scene, held);
      if (texture) {
        this.shieldSprite ??= new ShieldSprite(this.root, this.rim, texture);
        g = this.shieldSprite.draw(
          texture,
          pose,
          cracks,
          this.ink.scaleX,
          alpha,
          rimming ? rimWidth : 0,
          rimColor,
        );
      } else drawCarriedShield(g, held, pose, cracks);
      this.guarded.at = playerShield ? pose.at : backHand;
      this.guarded.colours = shieldColours(held);
    }
    // A weapon goes under the arm that holds it and over the rest of the
    // body: gripped, not pasted on top.
    const heldEarly = !sleeved && !restingHand;
    const nearWeapon = heldEarly
      ? holdWeapon(handAt(nearShoulder, p.arms.near), backHand)
      : undefined;
    drawArmMultiples(g, before, fast, black);
    const hand =
      restingHand ??
      (sleeved
        ? folded
        : drawArm(
            g,
            nearShoulder,
            p.arms.near,
            p.lean,
            p.stretch,
            width(14, 12, true) * bulk.arm,
            black,
            angle,
          ));
    if (armour)
      drawArmourOverArms(g, armour, shoulder, p.lean, p.stretch, [
        [nearShoulder, p.arms.near, hand],
        [farShoulder, farArm, backHand],
      ]);
    if (robe)
      drawRobe(
        g,
        robe,
        hips,
        shoulder,
        head,
        attention,
        fidget,
        this.age,
        still,
      );
    if (look?.garb)
      drawGarbOverArms(g, look, p.lean, p.stretch, [
        [nearShoulder, p.arms.near, hand, width(14, 12, true) * bulk.arm],
      ]);

    const drawTails = () => {
      stroke(knot, upperTail, 4, accent);
      stroke(knot, lowerTail, 3, accent);
    };
    const tailsBehind = f >= 0.5 || depth > 0;
    if (showTails && tailsBehind) drawTails();
    g.fillStyle(ink, 1).fillCircle(head.x, head.y, 21);
    if (smith)
      g.fillStyle(ink, 1).fillTriangle(
        head.x + 20,
        head.y + 6,
        head.x + 4,
        head.y + 15,
        head.x + 15,
        head.y + 30,
      );
    if (robe) drawRobeHead(g, robe, head, fidget);
    else if (watch) drawWatchHat(g, watch, head);
    else if (dealer) drawDealerCap(g, dealer, head);
    else if (!headwear) {
      stroke(
        { x: head.x - 19, y: head.y - 3 + f },
        { x: head.x + 19, y: head.y - 1 - f },
        7,
        accent,
      );
      if (!tailsBehind) drawTails();
    }
    drawAccessory(g, look?.accessory, head, accent, light, black);
    if (!sashUnderArm) drawSash();
    if (this.back)
      g.fillStyle(accent).fillCircle(head.x - 15 * (1 - f), head.y, 4);
    drawNpcProp(
      g,
      this.npcProp,
      this.outfit,
      hand,
      backHand,
      this.blow,
      this.age,
      this.raise,
    );

    if (sleeved) drawOffHandWeapon(weaponAt(hand, backHand));
    const { tip, reach } = nearWeapon ?? holdWeapon(hand, backHand);

    // The figure ends here; what follows are effects, which get no rim.
    g.rimming = false;
    const guarded = this.guarded;
    if (guarded.burst >= 0) {
      const since = this.age - guarded.burst;
      if (since < SHARD_SECONDS && !still)
        drawShards(g, guarded.at, since, guarded.colours);
      else guarded.burst = -1;
    }
    const pop = guarded.pop >= 0 ? (this.age - guarded.pop) / 0.45 : 0;
    if (pop >= 1) guarded.pop = -1;
    if (guarded.ward > 0.01 || pop > 0)
      drawWard(
        g,
        { x: (hips.x + head.x) / 2, y: (hips.y + head.y) / 2 + 12 },
        guarded.ward,
        still ? 0 : pop,
        this.age,
      );
    this.points = { hips, chest, shoulder, head, hand, tip };
    if (tip) drawWeaponSmear(g, path, reach, fast, p.slash, light);
    drawPostRimEffects(
      g,
      p,
      hand,
      backHand,
      tip,
      accent,
      light,
      this.motion,
      this.elapsed,
      this.age,
      still,
    );
    if (carried && !restingHand)
      drawCarriedShot(g, carried, hand, sinceCatch, depth);
    drawShots(
      g,
      this.motion,
      this.hits,
      this.elapsed,
      this.ranges,
      this.root.scaleX,
      light,
      this.shotReturn,
    );
  }

  destroy() {
    this.clearSpeedStrike();
    this.pending.length = 0;
    this.dust.destroy();
    this.legLayer?.root.destroy(true);
    this.root.destroy(true);
  }
}
