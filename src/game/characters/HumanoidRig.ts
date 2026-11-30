import type Phaser from 'phaser';
import type { EnemyLook } from '../../content/enemies';
import type { ClassId } from '../../content/phase2';
import { approach, frameSeconds } from '../../core/time';
import { clamp01, smooth, solveLeg, type Point } from './kinematics';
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
  drawPostRimEffects,
  drawShots,
  drawWeaponSmear,
  SMEAR_FULL,
  SMEAR_MIN,
  SMEAR_SECONDS,
  SMEAR_STEPS,
} from './rig/combatFx';
import { ClothSim, DustEmitter } from './rig/dustAndCloth';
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
import { end, InkPen, mixColor, PAPER, RIM } from './rig/pen';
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
import { drawHeldWeapon } from './rig/weapons';
import {
  contactTimes,
  impactTimes,
  isStrike,
  melee,
  travelWindow,
} from './strikes/timing';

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
};
type Segment = {
  motion: Motion;
  hits?: number;
  travel?: Travel;
  ranges?: number[];
  duration?: number;
};

/** Procedural stick skeleton. The public interface is shared by combat and travel. */
export class HumanoidRig {
  readonly root: Phaser.GameObjects.Container;
  private shade: Phaser.GameObjects.Ellipse;
  private rim: Phaser.GameObjects.Graphics;
  private ink: Phaser.GameObjects.Graphics;
  private pen: InkPen;
  private outline: { shown: number; wanted: number } | null = null;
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
  private alert = false;
  private aiming = false;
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
  private pending: { delay: number; run: () => void }[] = [];
  private origin: ClassId = 'balanced';
  private facing = 1;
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
  setLimp(on: boolean) {
    this.limping = on;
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

  leaveCombat() {
    this.pending.length = 0;
    this.queue.length = 0;
    this.dust.clear();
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
    if (facing !== this.facing && this.placed) {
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

  rest(seconds: number) {
    this.start([{ motion: 'meditate', duration: seconds }]);
  }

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
        Math.max(0.3, ...this.pending.map((p) => p.delay + 0.25)),
      );
    if (!dead && this.dead) {
      this.pending.length = 0;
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
      this.begin(this.queue.shift()!);
      this.elapsed = over;
    }
    if (this.motion !== 'defeat' && this.elapsed >= this.duration())
      this.settle();
    if (this.travel) {
      const { from, to, start, end: finish, arc } = this.travel;
      const u = clamp01(
        (this.elapsed / this.duration() - start) / (finish - start),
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
    const target = stillInfinite
      ? samplePose(motion === 'run' ? 'walk' : motion, 0, this.origin, {
          stride: this.stride,
        })
      : samplePose(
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
    const folding = weight < 1 && (!!this.blendFrom.legs || !!target.legs);
    const p = stillInfinite
      ? target
      : blendPose(
          folding ? this.withLegs(this.blendFrom) : this.blendFrom,
          folding ? this.withLegs(target) : target,
          weight,
        );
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
      for (const cue of groundCues(this.motion, this.hits))
        if (cue.at > this.before && cue.at <= this.elapsed)
          this.dust.kickUp(
            cue,
            p,
            this.root.x,
            this.base.y + this.offset.y,
            this.root.scaleX,
            this.facing,
            this.random,
          );
      if (this.motion === 'fire') {
        const shot = contactTimes('fire', 1)[0];
        if (shot > this.before && shot <= this.elapsed) this.smoke = true;
      }
    }
    this.before = this.elapsed;
    this.dust.step(dt, visible, this.base.depth + 0.6, render);
    if (render) this.draw(p, still, showOutline);
  }

  private random = () => {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  };

  private draw(pose: RigPose, still: boolean, showOutline: boolean) {
    const look = this.look;
    const f = pose.legs ? 0 : this.front,
      p = f > 0.001 ? faceViewer(pose, f, this.motion, this.raise) : pose;
    const alpha = p.alpha * (look?.alpha ?? 1);
    const struck =
      this.motion === 'hit' && this.elapsed < HIT_STOP + 0.015 && !still;
    const size = Math.abs(this.root.scaleX) || 1;
    this.rim
      .clear()
      .setAlpha(alpha ** 3)
      .setScale(this.ink.scaleX, this.ink.scaleY);
    this.ink.clear().setAlpha(alpha);

    const rim = this.outline?.shown ?? 1;
    const rimming = showOutline && rim > 0.02;
    const rimWidth =
      (rim * Math.max(RIM.small, RIM.px * Math.min(1, size))) / size;
    const rimColor = struck ? RIM.struck : RIM.color;
    const g = this.pen.begin(rimWidth, rimColor, rimming);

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
      light = look?.accent ?? characterSkins[this.origin].accent;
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
    );
    const backHand = sleeved
      ? folded
      : drawArm(
          g,
          farShoulder,
          p.arms.far,
          p.lean,
          p.stretch,
          width(14, 12, false) * bulk.arm,
          rear,
        );
    const restingHand =
      this.motion === 'watch' && !sleeved
        ? drawArm(
            g,
            nearShoulder,
            p.arms.near,
            p.lean,
            p.stretch,
            width(14, 12, true),
            black,
          )
        : null;
    if (look?.accessory === 'shield')
      drawEnemyShield(g, backHand, accent, light);
    stroke(farHip, nearHip, 16, body);
    drawLeg(
      legs,
      nearHip,
      p.feet.near,
      width(16, 14, true) * bulk.leg,
      black,
      f,
      p.legs?.near,
    );
    const girth = 1 - p.squash * 0.7;
    stroke(hips, chest, 21 * girth * bulk.belly, body);
    stroke(chest, shoulder, 20 * girth * bulk.chest, body);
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
    if (watch) drawMantle(g, watch, shoulder);
    if (dealer) drawDealer(g, dealer, hips, shoulder, fidget);
    if (armour)
      drawArmour(g, armour, hips, shoulder, [
        [nearHip, p.feet.near],
        [farHip, p.feet.far],
      ]);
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
          ));
    if (armour)
      drawArmourOverArms(g, armour, shoulder, p.lean, p.stretch, [
        [nearShoulder, p.arms.near, hand],
        [farShoulder, p.arms.far, backHand],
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

    const headwear =
      look?.accessory === 'hood' ||
      look?.accessory === 'strawhat' ||
      look?.accessory === 'cap';
    const showTails = !headwear && !robe && !watch && !dealer;
    const showSash = !!smith || (!robe && !dealer);
    const knot = { x: head.x - 17 * (1 - f), y: head.y };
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
            { x: head.x - 42, y: head.y + 7 + flutter },
            { x: head.x - 11, y: head.y + 25 },
          ),
          lerp(
            { x: head.x - 37, y: head.y + 17 - flutter },
            { x: head.x + 11, y: head.y + 25 },
          ),
          lerp(
            { x: hips.x - 25, y: hips.y + 16 + flutter },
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
    const drawTails = () => {
      stroke(knot, upperTail, 4, accent);
      stroke(knot, lowerTail, 3, accent);
    };
    if (showTails && f >= 0.5) drawTails();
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
      if (f < 0.5) drawTails();
    }
    drawAccessory(g, look?.accessory, head, accent, light, black);
    if (smith) stroke({ x: hips.x - 12, y: hips.y - 2 }, sashEnd, 5, accent);
    else if (!robe && !dealer) {
      const girthExtra = armour ? 11 : 0;
      stroke(
        { x: hips.x - 8 - 2 * f - girthExtra, y: hips.y - 4 },
        { x: hips.x + 8 + 2 * f + girthExtra, y: hips.y - 4 },
        armour ? 9 : 8,
        accent,
      );
      const tie = {
          x: hips.x + (10 + girthExtra * 0.7) * f,
          y: hips.y - 3 * f,
        },
        tail = { x: sashEnd.x + girthExtra * 0.7, y: sashEnd.y };
      stroke(tie, tail, 5, accent);
      if (f > 0.5) {
        stroke(tie, { x: tail.x - 5, y: tail.y - 7 }, 4, accent);
        g.fillStyle(accent, 1).fillCircle(tie.x, tie.y, 5);
      }
    }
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

    const { tip, reach } = drawHeldWeapon({
      g,
      p,
      hand,
      backHand,
      accent,
      light,
      look,
      weapon: this.weapon,
      armed: this.armed,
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

    // The figure ends here; what follows are effects, which get no rim.
    g.rimming = false;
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
    drawShots(
      g,
      this.motion,
      this.hits,
      this.elapsed,
      this.ranges,
      this.root.scaleX,
      light,
    );
  }

  destroy() {
    this.pending.length = 0;
    this.dust.destroy();
    this.legLayer?.root.destroy(true);
    this.root.destroy(true);
  }
}
