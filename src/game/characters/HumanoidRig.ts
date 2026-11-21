import Phaser from 'phaser';
import type { EnemyLook } from '../../content/enemies';
import type { ClassId } from '../../content/phase2';
import {
  characterSkins,
  cycleDistance,
  durationOf,
  FOOT,
  HIP_HEIGHT,
  hipOffset,
  runCycleDistance,
  samplePose,
  shoulderOffset,
  blendPose,
  type Foot,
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
import type { NpcProp } from './npcPresentation';

type Point = { x: number; y: number };
const end = (p: Point, angle: number, length: number): Point => ({
  x: p.x - Math.sin((angle * Math.PI) / 180) * length,
  y: p.y + Math.cos((angle * Math.PI) / 180) * length,
});
/** A point as an x, y pair, for Phaser's triangle helpers. */
const pair = (q: Point): [number, number] => [q.x, q.y];
const reducedMotion = () =>
  document.documentElement.classList.contains('reduced-motion') ||
  matchMedia('(prefers-reduced-motion: reduce)').matches;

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
/** Seconds to turn around; the figure narrows through side-on as it does. */
const TURN_TIME = 0.16;
/** How long the blade ribbon lingers behind the tip. */
const TRAIL_SECONDS = 0.12;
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
  private running = false;
  private pending: { delay: number; run: () => void }[] = [];
  private origin: ClassId = 'balanced';
  private facing = 1;
  private turn = { from: 1, age: Infinity };
  private placed = false;
  private back = false;
  private walking = false;
  private distance = 0;
  private dead = false;
  private weapon = 'starter';
  /** Enemy appearance; null draws the plain class-coloured figure. */
  private look: EnemyLook | null = null;
  private npcProp: NpcProp | null = null;
  private base = { x: 0, y: 0, depth: 10 };
  private offset: Point = { x: 0, y: 0 };
  private lift = 0;
  /** Blade-tip ribbon; points expire by age, not by frame count. */
  private trail: (Point & { at: number })[] = [];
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
    this.ink = scene.add.graphics();
    this.root.add(this.ink);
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
  /** Fighters wait in the ready stance; everyone else stands at ease. */
  setAlert(alert: boolean) {
    this.alert = alert;
  }
  /** Cancel fight effects and lower the guard through the existing pose blend. */
  leaveCombat() {
    this.pending = [];
    this.queue = [];
    this.trail = [];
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
    if (facing !== this.facing && this.placed)
      this.turn = { from: this.ink.scaleX, age: 0 };
    else if (!this.placed) this.ink.setScale(facing, 1);
    this.placed = true;
    this.facing = facing;
    this.back = back;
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
    this.trail = [];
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
      from === 'meditate' || to === 'meditate'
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
    const turned = reducedMotion() ? 1 : smooth(this.turn.age / TURN_TIME);
    this.ink.setScale(
      this.turn.from + (this.facing - this.turn.from) * turned,
      1,
    );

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
          ? this.running
            ? 'run'
            : 'walk'
          : this.alert
            ? 'ready'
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
    this.displayed = p;
    this.draw(p);
  }
  private draw(p: RigPose) {
    const look = this.look;
    const g = this.ink.clear().setAlpha(p.alpha * (look?.alpha ?? 1));
    // Three ink values read as depth: near limbs darkest, torso a step lighter
    // so an overlapping near arm still shows a seam, far limbs lightest.
    const black = 0x101316,
      body = 0x232a31,
      rear = 0x30383d;
    const accent = look?.cloth ?? characterSkins[this.origin].cloth,
      light = look?.accent ?? characterSkins[this.origin].accent;
    const stroke = (a: Point, b: Point, width: number, color = black) => {
      g.lineStyle(width, color, 1).lineBetween(a.x, a.y, b.x, b.y);
      g.fillStyle(color, 1)
        .fillCircle(a.x, a.y, width / 2)
        .fillCircle(b.x, b.y, width / 2);
    };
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
      this.drawShots(g, light);
      return;
    }
    if (look?.form === 'crawler') {
      this.drawCrawler(g, p, accent, light);
      this.drawShots(g, light);
      return;
    }
    const hips = { x: p.x, y: HIP_HEIGHT + p.y };
    const chest = end(hips, 180 + p.lean, 26);
    const shoulder = end(chest, 180 + p.lean + p.spine, 28 + p.breath);
    const head = end(shoulder, 180 + p.lean + p.spine + p.head, 34);
    const nearHip = { x: hips.x + hipOffset(p.twist, true), y: hips.y };
    const farHip = { x: hips.x + hipOffset(p.twist, false), y: hips.y };
    const nearShoulder = {
      x: shoulder.x + shoulderOffset(p.twist, true),
      y: shoulder.y,
    };
    const farShoulder = {
      x: shoulder.x + shoulderOffset(p.twist, false),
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
      const knee = end(hip, angles.thigh, 54);
      const ankle = end(knee, angles.thigh + angles.shin, 54);
      stroke(hip, knee, width, color);
      stroke(knee, ankle, width, color);
      // `toe` is degrees of plantarflexion about the ankle: positive points down.
      const toe = (foot.toe * Math.PI) / 180;
      stroke(
        ankle,
        {
          x: ankle.x + Math.cos(toe) * FOOT,
          y: ankle.y + Math.sin(toe) * FOOT,
        },
        width - 1,
        color,
      );
    };
    const arm = (origin: Point, limb: Limb, width: number, color: number) => {
      const elbow = end(origin, limb.upper + p.lean, UPPER_ARM);
      const hand = end(elbow, limb.upper + limb.lower + p.lean, FOREARM);
      stroke(origin, elbow, width, color);
      stroke(elbow, hand, width, color);
      g.fillStyle(color, 1).fillCircle(hand.x, hand.y, width * 0.66);
      return hand;
    };
    leg(farHip, p.feet.far, 14, rear, p.legs?.far);
    const backHand = arm(farShoulder, p.arms.far, 12, rear);
    // The Keeper's near arm also sits behind the torso.
    const restingHand =
      this.motion === 'watch'
        ? arm(nearShoulder, p.arms.near, 14, black)
        : null;
    if (look?.accessory === 'shield') {
      g.fillStyle(accent, 1).fillCircle(backHand.x, backHand.y, 24);
      g.lineStyle(4, light, 1).strokeCircle(backHand.x, backHand.y, 24);
      g.fillStyle(light, 1).fillCircle(backHand.x, backHand.y, 6);
    }
    stroke(farHip, nearHip, 16, body);
    leg(nearHip, p.feet.near, 16, black, p.legs?.near);
    stroke(hips, chest, 21, body);
    stroke(chest, shoulder, 20, body);
    stroke(shoulder, head, 11, body);
    const hand = restingHand ?? arm(nearShoulder, p.arms.near, 14, black);
    g.fillStyle(black, 1).fillCircle(head.x, head.y, 21);
    // Small accessories carry class color without turning the silhouette into clothing.
    const headwear =
      look?.accessory === 'hood' ||
      look?.accessory === 'strawhat' ||
      look?.accessory === 'cap';
    const flutter = p.cloth;
    if (!headwear) {
      stroke(
        { x: head.x - 19, y: head.y - 3 },
        { x: head.x + 19, y: head.y - 1 },
        7,
        accent,
      );
      stroke(
        { x: head.x - 17, y: head.y },
        { x: head.x - 42, y: head.y + 7 + flutter },
        4,
        accent,
      );
      stroke(
        { x: head.x - 17, y: head.y },
        { x: head.x - 37, y: head.y + 17 - flutter },
        3,
        accent,
      );
    }
    this.drawAccessory(g, head, accent, light, black);
    stroke(
      { x: hips.x - 8, y: hips.y - 4 },
      { x: hips.x + 8, y: hips.y - 4 },
      8,
      accent,
    );
    stroke(hips, { x: hips.x - 25, y: hips.y + 16 + flutter }, 5, accent);
    if (this.back) g.fillStyle(accent).fillCircle(head.x - 15, head.y, 4);
    this.drawNpcProp(g, hand, backHand);
    let tip: Point | undefined;
    if (p.bottle) {
      g.fillStyle(accent).fillRoundedRect(hand.x - 6, hand.y - 10, 12, 18, 3);
      g.fillStyle(0xf5e7cc).fillRect(hand.x - 3, hand.y - 14, 6, 5);
    } else {
      const kind = look?.weapon ?? (this.weapon === 'none' ? 'none' : 'blade');
      const held = look?.weapon ? true : this.armed;
      if (held && kind !== 'none' && !p.palm) {
        const dir = p.wrist + p.arms.near.upper + p.arms.near.lower;
        if (kind === 'blade') {
          tip = end(hand, dir, 65);
          stroke(hand, tip, 5, accent);
        } else if (kind === 'spear') {
          tip = end(hand, dir, 105);
          stroke(end(hand, dir + 180, 30), tip, 4, 0x7b5b38);
          const point = end(hand, dir, 124);
          g.fillStyle(light, 1).fillTriangle(
            point.x,
            point.y,
            ...pair(end(tip, dir + 90, 6)),
            ...pair(end(tip, dir - 90, 6)),
          );
        } else if (kind === 'staff') {
          tip = end(hand, dir, 78);
          stroke(end(hand, dir + 180, 42), tip, 6, 0x6b4a2b);
          g.fillStyle(light, 1).fillCircle(tip.x, tip.y, 6);
        } else if (kind === 'club') {
          tip = end(hand, dir, 55);
          stroke(hand, tip, 9, 0x5b4029);
          g.fillStyle(0x5b4029, 1).fillCircle(tip.x, tip.y, 10);
        } else {
          // Twin knives: one in each hand.
          tip = end(hand, dir, 30);
          stroke(hand, tip, 4, light);
          stroke(
            backHand,
            end(backHand, p.wrist + p.arms.far.upper + p.arms.far.lower, 26),
            4,
            light,
          );
        }
      }
    }
    // The blade leaves a short fading ribbon through each blow, which reads as
    // the arc of a slash, the line of a thrust or the fall of a chop.
    if (tip && p.slash > 0.05) {
      this.trail.push({ ...tip, at: this.age });
    }
    // The ribbon always covers the same span of time, at any frame rate.
    this.trail = this.trail.filter((v) => this.age - v.at <= TRAIL_SECONDS);
    if (this.trail.length > 1) {
      for (let i = 1; i < this.trail.length; i++) {
        const f = 1 - (this.age - this.trail[i].at) / TRAIL_SECONDS;
        g.lineStyle(2 + 5 * f, light, 0.75 * f).lineBetween(
          this.trail[i - 1].x,
          this.trail[i - 1].y,
          this.trail[i].x,
          this.trail[i].y,
        );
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
  /** One plain held object identifies a service without adding clothing detail. */
  private drawNpcProp(
    g: Phaser.GameObjects.Graphics,
    hand: Point,
    backHand: Point,
  ) {
    const { x, y } = hand;
    if (this.npcProp === 'hammer') {
      g.lineStyle(5, 0x8f6841).lineBetween(x, y + 8, x + 3, y - 28);
      g.fillStyle(0x85857a).fillRoundedRect(x - 14, y - 43, 34, 18, 2);
      g.lineStyle(3, 0x30251d).strokeRoundedRect(x - 14, y - 43, 34, 18, 2);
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
      motion === 'burst' ? { x: 30, y: 0 } : { x: 48, y: HIP_HEIGHT - 50 };
    contactTimes(motion, this.hits).forEach((c, k) =>
      ranges.forEach((r) => {
        const f = (this.elapsed - c) / (r / speed);
        if (f < 0 || f > 1) return;
        const x = launch.x + (r / scale - launch.x) * f,
          y = launch.y;
        if (motion === 'throw') {
          const spin = this.elapsed * 28 + k;
          g.lineStyle(3, 0xd8dde2, 1);
          for (let j = 0; j < 4; j++) {
            const a = spin + (j * Math.PI) / 2;
            g.lineBetween(x, y, x + Math.cos(a) * 10, y + Math.sin(a) * 10);
          }
          g.fillStyle(0x101316, 1).fillCircle(x, y, 3);
        } else if (motion === 'bolt') {
          g.lineStyle(5, color, 0.35).lineBetween(x - 34, y, x, y);
          g.fillStyle(color, 0.25).fillCircle(x, y, 17);
          g.fillStyle(color, 1).fillCircle(x, y, 8);
        } else {
          g.lineStyle(6, color, 1 - f * 0.6);
          g.beginPath();
          g.arc(x - 34, -30, 44, -0.9, 0.9);
          g.strokePath();
          g.lineStyle(3, color, 0.4 * (1 - f)).lineBetween(x - 70, -2, x, -2);
        }
      }),
    );
  }
  destroy() {
    this.pending = [];
    this.root.destroy(true);
  }
}
