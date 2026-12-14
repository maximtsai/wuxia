import type Phaser from 'phaser';
import { MAX_FRAME_SECONDS } from '../../../core/time';
import { smooth } from '../kinematics';
import {
  PALM_WINDUP,
  PUSH,
  SHOT_HALF_WINDOW,
  SHOT_RELEASE,
  SHOT_WINDUP,
  TURN,
  TURN_WINDUP,
} from '../poses/borrowedForce';

const MELEE = {
  lead: 0.2,
  approachRate: 0.39,
  turnRate: 1.5,
  releaseRate: 1.55,
};
const PROJECTILE = {
  lead: 0.11,
  approachRate: 0.325,
  turnRate: 0.7,
  releaseRate: 0.675,
};

// The pivot turns a runner toward another foe. A reflected flurry ends
// with the shorter palm motion after all the quick brushes have landed.
const motions = {
  pivot: {
    timing: MELEE,
    windup: TURN_WINDUP,
    hold: TURN,
    halfWindow: 0.02,
    anticipation: 0.16,
  },
  palm: {
    timing: MELEE,
    windup: PALM_WINDUP,
    hold: PUSH,
    halfWindow: 0.015,
    anticipation: 0.12,
  },
  projectile: {
    timing: PROJECTILE,
    windup: SHOT_WINDUP,
    hold: SHOT_RELEASE,
    halfWindow: SHOT_HALF_WINDOW,
    anticipation: 0.16,
  },
};

/** Both rigs race into the windup, drift through it, then snap out.
 * Each phase consumes the same pose time at every frame rate. */
function releasePhases(motion: keyof typeof motions) {
  const { timing, windup, hold, halfWindow, anticipation } = motions[motion];
  const { turnRate, releaseRate } = timing;
  return [
    { duration: (windup - halfWindow) / turnRate, rate: turnRate },
    { duration: anticipation, rate: (2 * halfWindow) / anticipation },
    {
      duration: (hold - windup - halfWindow) / releaseRate,
      rate: releaseRate,
    },
  ];
}

/** A long return can still be airborne as the next shot slows down.
 * Keep its flight at full speed and schedule the hit on the same clock. */
export function returnFlight(seconds: number, untilNextCatch = Infinity) {
  const { lead, approachRate } = PROJECTILE;
  const fullSpeed = untilNextCatch - lead * approachRate;
  const overlap = Math.max(0, seconds - fullSpeed);
  return {
    duration: seconds - overlap * (1 - approachRate),
    progress(elapsed: number) {
      const slow = Math.max(0, elapsed - fullSpeed);
      return Math.max(0, elapsed + slow * (1 / approachRate - 1)) / seconds;
    },
  };
}

// The player moves at full speed during the slowed approach. Spend the extra
// time in the opening stance so the hands still arrive exactly on contact.
export function reactionWait(ranged: boolean) {
  const { lead, approachRate } = ranged ? PROJECTILE : MELEE;
  return lead * (1 - approachRate);
}

/** Time each returned projectile or the single decisive turn of a melee action. */
export class Interception {
  private elapsed: number;
  private readonly timing: typeof MELEE | typeof PROJECTILE;
  private readonly phases: ReturnType<typeof releasePhases>;
  private readonly contacts: number[];
  private readonly releaseEnd: number;
  private readonly pullBack: number;
  private zoomed = false;
  playerStep = 0;

  constructor(
    private camera: Phaser.Cameras.Scene2D.Camera,
    catches: readonly number[],
    motion: keyof typeof motions,
    private x: number,
    private y: number,
  ) {
    // Convert stage times to real time relative to the first catch.
    const ranged = motion === 'projectile';
    this.timing = motions[motion].timing;
    const first = catches[0];
    const wait = reactionWait(ranged);
    this.elapsed = -first - wait;
    this.phases = releasePhases(motion);
    // The initial approach is slowed once. Reflect the intermediate
    // blows at normal speed, saving the moving hold for the final palm.
    if (motion === 'palm' && catches.length > 1)
      this.phases.unshift({ duration: catches.at(-1)! - first, rate: 1 });
    this.releaseEnd = this.phases.reduce(
      (sum, phase) => sum + phase.duration,
      0,
    );
    const extra = wait + this.releaseEnd - motions[motion].hold;
    this.contacts = ranged
      ? catches.map((at, i) => at - first + i * extra)
      : [0];
    // Ease out of the first melee catch without zooming through the flurry.
    this.pullBack = ranged ? 0 : Math.min(0.32, this.releaseEnd);
  }

  /** Split frames crossing a boundary so even a short hold lands on the
   * catch pose. Everything except the player's preparation uses stage time. */
  advance(dt: number, cameraMotion: boolean) {
    const from = this.elapsed;
    const to = (this.elapsed += dt);
    const { lead, approachRate } = this.timing;
    const overlap = (start: number, end: number) =>
      Math.max(0, Math.min(to, end) - Math.max(from, start));
    let slow = 0;
    let step = dt;
    for (const at of this.contacts) {
      if (to <= at - lead) break;
      if (from >= at + this.releaseEnd) continue;
      slow += overlap(at - lead, at);
      let start = at;
      for (const { duration, rate } of this.phases) {
        step += overlap(start, start + duration) * (rate - 1);
        start += duration;
      }
    }
    this.playerStep = Math.min(MAX_FRAME_SECONDS, step);
    if (cameraMotion && this.pullBack > 0 && to > -lead && to < this.pullBack) {
      const focus = smooth(1 + to / lead) * (1 - smooth(to / this.pullBack));
      const zoom = 1 + 0.03 * focus;
      const k = 1 - 1 / zoom;
      // Keep the catching hand still on screen as the view closes in.
      this.camera
        .setZoom(zoom)
        .setScroll(
          (this.x - this.camera.width / 2) * k,
          (this.y - this.camera.height / 2) * k,
        );
      this.zoomed = true;
    } else this.reset();
    return Math.max(0, this.playerStep - slow * (1 - approachRate));
  }

  get done() {
    return this.elapsed >= this.contacts.at(-1)! + this.releaseEnd;
  }

  reset() {
    if (this.zoomed) this.camera.setZoom(1).setScroll(0, 0);
    this.zoomed = false;
  }
}
