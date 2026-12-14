import { TURN_TIME, type HumanoidRig, type Segment } from '../HumanoidRig';
import {
  BRUSH,
  CATCH,
  PUSH,
  SHOT_REACH,
  SHOT_RELEASE,
  TURN,
} from '../poses/borrowedForce';
import { durationOf } from '../poses/stances';
import { SHOT_SPIN, type CarriedShot } from '../rig/combatFx';
import type { Impact } from './combatMapper';
import { reactionWait, returnFlight } from './interception';
import {
  contactTimes,
  fixedDuration,
  keyedDuration,
  projectileSpeed,
  travelWindow,
  type StrikeMotion,
} from '../strikes/timing';

const home = { x: 0, y: 0 };

/** The player's hands meet each incoming contact. Only the last melee
 * deflection drives the attacker away. Every projectile gets its own push. */
function deflect(
  player: HumanoidRig,
  catches: number[],
  style: 'melee' | 'palm' | Omit<CarriedShot, 'phase'>,
  wait: number,
) {
  const shot = typeof style === 'object' ? style : undefined;
  const lead = shot ? SHOT_REACH : BRUSH;
  // The hands prepare at full speed on each slowed approach. Give every
  // spin that extra time so the next reach still ends on its own catch.
  const nextWait = shot ? wait : 0;
  const hands: Segment[] = [
    { motion: 'receive', duration: catches[0] - lead + wait },
  ];
  catches.forEach((at, i) => {
    const last = i === catches.length - 1;
    let motion: Segment['motion'];
    if (shot) motion = i % 2 ? 'sweepLow' : 'sweepHigh';
    else if (style === 'palm') motion = 'returnShot';
    else if (last) motion = 'returnPalm';
    else motion = i % 2 ? 'brushOut' : 'brushIn';
    hands.push({
      motion,
      carriedShot: shot && { ...shot, phase: at * SHOT_SPIN + i },
      duration: last ? undefined : catches[i + 1] - at + nextWait,
    });
  });
  player.start(hands);
}

/** Stage one already-resolved enemy move. All returned times are measured
 * from the same frame, so hit reactions, badges and numbers stay in sync. */
export function borrowedForce(
  player: HumanoidRig,
  actor: HumanoidRig,
  target: HumanoidRig,
  motion: StrikeMotion,
  impacts: Impact[],
  reach: number,
  still: boolean,
) {
  const from = actor.home.x,
    to = target.home.x;
  const hits = Math.max(1, impacts.length);
  const contacts = contactTimes(motion, hits);
  const recoils = (lands: number[]) =>
    lands.slice(0, -1).filter((_, i) => impacts[i].type === 'damage');
  const speed = projectileSpeed[motion];
  const self = actor === target;
  const wait = still ? 0 : reactionWait(!!speed);
  if (speed) {
    const hold = still ? PUSH : SHOT_RELEASE;
    const grip = still
      ? undefined
      : player.handPosition('sweepHigh', SHOT_REACH);
    const palm = grip?.x ?? player.home.x + 84 * player.root.scaleX;
    const range = from - palm;
    const flight = Math.max(0.16, (to - palm) / speed) / 1.5;
    const catches = contacts.map((t) => t + range / speed);
    const flights = catches.map((t, i) =>
      returnFlight(
        flight,
        still || i === hits - 1 ? Infinity : catches[i + 1] - t - hold,
      ),
    );
    const lands = catches.map((t, i) => t + hold + flights[i].duration);
    actor.start([
      {
        motion,
        hits,
        ranges: [range],
        duration: Math.max(keyedDuration(motion, hits), lands[hits - 1] + 0.06),
        shotReturn: {
          hold,
          flights,
          to: from - to,
          palmHeight: grip ? grip.y - actor.home.y : -148 * player.root.scaleX,
          sweep: still
            ? undefined
            : {
                origin: actor.home,
                release: [
                  player.handPosition('sweepHigh', SHOT_REACH + hold),
                  player.handPosition('sweepLow', SHOT_REACH + hold),
                ],
              },
        },
        recoils: self ? recoils(lands) : undefined,
      },
    ]);
    deflect(
      player,
      catches,
      still
        ? 'palm'
        : {
            motion,
            color: actor.accent,
            scale: actor.root.scaleX / player.root.scaleX,
          },
      wait,
    );
    return {
      interception: 'projectile' as const,
      catches,
      lands,
      settled: lands[hits - 1] + durationOf('hit'),
    };
  }

  const approach = still ? 0 : fixedDuration.dash;
  const segments: Segment[] = [];
  if (!still) {
    // Leave room for the incoming swing to pass in front of the player's
    // torso. For the turn, get close enough to touch the runner's shoulder.
    const stop = player.home.x + (self ? reach + 46 : 102 * player.root.scaleX);
    segments.push({
      motion: 'dash',
      travel: { to: { x: stop - from, y: 0 }, ...travelWindow.dash },
    });
  }
  if (self) {
    const catches = contacts.map((t) => approach + t);
    const lands = catches.map((t, i) => t + (i === hits - 1 ? PUSH : 0.055));
    segments.push({
      motion,
      hits,
      recoils: recoils(lands).map((t) => t - approach),
    });
    actor.start(segments);
    deflect(player, catches, 'melee', wait);
    const recovery =
      impacts.at(-1)?.type === 'attack-avoided'
        ? durationOf('guard') + fixedDuration.retreat
        : durationOf('hit');
    return {
      interception: 'palm' as const,
      catches,
      lands,
      settled: lands[hits - 1] + recovery,
    };
  }

  // Catch the runner once, turn them through front view and send them into
  // the marked foe. Use the opening wind-up itself as the second dash.
  // Catch the runner as their feet touch down, before the dash recovers.
  const caught = still ? CATCH : approach * travelWindow.dash.end;
  const release = caught + TURN;
  player.start(
    still
      ? [{ motion: 'guide' }]
      : [
          { motion: 'receive', duration: caught - CATCH + wait },
          { motion: 'guide', guiding: actor },
        ],
  );
  if (still) {
    // No travel or turning in reduced motion.
    segments.push({ motion: 'ready', duration: release }, { motion, hits });
  } else {
    const offset = to - reach - from;
    const beyond = offset < 0;
    segments.push(
      {
        motion: 'pivot',
        duration: release - approach,
        facing: 1,
        travel: {
          to: { x: player.home.x + 104 * player.root.scaleX - from, y: 0 },
          start: 0.12,
          end: 1,
          arc: 7,
        },
      },
      {
        motion,
        hits,
        facing: 1,
        travel: {
          to: { x: offset, y: 0 },
          start: 0,
          end:
            Math.min(0.46, contacts[0] - 0.055) / keyedDuration(motion, hits),
          arc: 24,
          launched: true,
        },
      },
      {
        motion: beyond ? 'dash' : 'retreat',
        facing: 1,
        travel: beyond
          ? { ...travelWindow.dash, to: home, arc: 142 }
          : { ...travelWindow.retreat, to: home },
      },
      { motion: 'ready', duration: TURN_TIME },
    );
  }
  actor.start(segments);
  return {
    interception: 'pivot' as const,
    catches: [caught],
    lands: contacts.map((t) => release + t),
    release,
    settled: segments.reduce(
      (total, part) =>
        total + (part.duration ?? durationOf(part.motion, part.hits)),
      0,
    ),
  };
}
