import Phaser from 'phaser';
import motionsFile from '../../content/data/motions.json' with { type: 'json' };
import { enemyTypes, type EnemyType } from '../../content/enemies';
import { classes, type ClassId } from '../../content/phase2';
import { STAND_OFF } from '../../game/characters/CharacterStage';
import { HumanoidRig } from '../../game/characters/HumanoidRig';
import { preloadShieldSprites } from '../../game/characters/rig/shieldSprites';
import { loadMotions } from '../../game/characters/strikes/evaluator';
import {
  contactTimes,
  fixedDuration,
  keyedDuration,
  melee,
  strikeTiming,
  type GestureMotion,
  type KeyedMotion,
  type MotionData,
  type StrikeMotion,
  type TravelMotion,
} from '../../game/characters/strikes/timing';
import { keyHolder, keyIds, kindOf, motionOf, type Holder } from './fields';
import { MotionPanel, type EditorState, type PanelHost } from './panel';
import { usersOf } from './usage';
import './motionEditor.css';

const CLASS_IDS: ClassId[] = ['warrior', 'caster', 'shadow', 'balanced'];
/** The strike a travel motion is shown carrying the fighter in to. */
const CARRIER: StrikeMotion = 'attack';
/** Screen pixels per unit of figure scale: the leap in, and a ranged target. */
const REACH = 140,
  RANGE = 220;
const LIVE = { x: 520, y: 592, scale: 1.65 };
const STRIP = { y: 872, width: 200, scale: 0.6, frames: 8, step: 40 };
/** The same way of travel for a bold fighter and a nervous one. */
const TRAVEL_PAIR: Record<TravelMotion, TravelMotion> = {
  dash: 'approach',
  approach: 'dash',
  retreat: 'withdraw',
  withdraw: 'retreat',
};
/** Seconds the finished motion is held before it plays again. */
const LOOP_REST = 0.6;
/** Seconds without a change that end one undo step, as a drag pauses. */
const EDIT_PAUSE = 0.8;

/** The data before a change, and where the change was made. */
type Step = { data: string; motion: KeyedMotion; key: string };

type Timeline = {
  strike: StrikeMotion | null;
  leap: boolean;
  by: TravelMotion;
  home: TravelMotion;
  lead: number;
  body: number;
  total: number;
};

/**
 * The motion editor, `/?motionEditor=1` on the dev server: one keyed motion
 * on a live figure with a scrub bar, eight frames of it below, and a slider
 * for every channel of the chosen key. Edits apply at once through
 * `loadMotions`; Save writes them into `motions.json`.
 */
export class MotionEditorScene extends Phaser.Scene implements PanelHost {
  readonly saved = structuredClone(motionsFile) as MotionData;
  draft = structuredClone(motionsFile) as MotionData;
  readonly state: EditorState = {
    motion: 'jab',
    key: 'hit',
    figure: 'warrior',
    hits: 1,
    dash: false,
    playing: true,
    speed: 1,
    time: 0,
  };
  readonly figures = [
    ...CLASS_IDS.map((id) => ({
      id,
      name: classes[id].name,
      group: 'Classes',
    })),
    ...Object.entries(enemyTypes as Record<string, EnemyType>)
      .filter(([, t]) => t.look)
      .map(([id, t]) => ({ id, name: t.name, group: 'Enemies' })),
  ];
  private panel!: MotionPanel;
  private live?: HumanoidRig;
  private strip: HumanoidRig[] = [];
  private stripCells: Phaser.GameObjects.Rectangle[] = [];
  private stripLabels: Phaser.GameObjects.Text[] = [];
  private stripTimes: number[] = [];
  private marker!: Phaser.GameObjects.Rectangle;
  /** Set when the paused figure must be stepped again to the playhead. */
  private stale = false;
  /** Time of the last edit, so the strip is rebuilt once typing pauses. */
  private stripDue = 0;
  /** A faint fighter where the blow lands. */
  private dummy?: HumanoidRig;
  private undos: Step[] = [];
  private redos: Step[] = [];
  /** When the open undo step last changed; 0 once it is closed. */
  private editing = 0;
  /** The class shown for the player's own actions. */
  private lastClass: ClassId = 'warrior';
  private keydown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement).tagName,
      typing = tag === 'INPUT' || tag === 'SELECT',
      letter = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && (letter === 'z' || letter === 'y')) {
      e.preventDefault();
      if (letter === 'y' || e.shiftKey) this.redo();
      else this.undo();
    } else if (typing) return;
    else if (e.code === 'Space') {
      e.preventDefault();
      this.transport({ playing: !this.state.playing });
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      this.step(e.key === 'ArrowRight' ? 1 : -1, e.shiftKey);
    }
  };

  constructor() {
    super('MotionEditor');
  }

  preload() {
    preloadShieldSprites(this);
  }

  create() {
    document.title = 'Motion editor';
    document.body.classList.add('motion-editor');
    this.readAddress();
    const panel = document.querySelector<HTMLElement>('#interface')!;
    this.panel = new MotionPanel(panel, this);
    this.add.rectangle(800, 310, 1600, 620, 0xd8d2c4);
    this.add.rectangle(800, LIVE.y, 1600, 2, 0x44545c);
    for (let i = 0; i < STRIP.frames; i++) {
      const x = STRIP.width * (i + 0.5);
      const cell = this.add
        .rectangle(x, STRIP.y - 118, STRIP.width - 6, 240, 0xd8d2c4)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () =>
          this.transport({ playing: false, time: this.stripTimes[i] }),
        );
      this.stripCells.push(cell);
      this.add.rectangle(x, STRIP.y, STRIP.width - 6, 2, 0x44545c);
      this.stripLabels.push(
        this.add.text(x - STRIP.width / 2 + 8, STRIP.y - 234, '', {
          fontSize: '15px',
          color: '#5a5040',
        }),
      );
    }
    this.marker = this.add
      .rectangle(0, STRIP.y - 118, STRIP.width - 6, 240)
      .setStrokeStyle(3, 0xc8573b)
      .setDepth(50);
    document.addEventListener('keydown', this.keydown);
    this.events.once('shutdown', () => {
      document.removeEventListener('keydown', this.keydown);
      document.body.classList.remove('motion-editor');
      this.panel.destroy();
      this.live?.destroy();
      this.dummy?.destroy();
      this.strip.forEach((r) => r.destroy());
    });
    this.choose({});
    // The page's layout changed under the canvas: fit it again.
    requestAnimationFrame(() => this.scale.refresh());
  }

  // ---- what the panel asks for ----

  choose(change: Partial<EditorState>) {
    const s = this.state;
    Object.assign(s, change);
    const kind = kindOf(this.draft, s.motion);
    // Approach and withdraw are the walk of a nervous fighter, and only one
    // shows them; dash and retreat need a bold one.
    const nervous = this.look()?.stance === 'nervous',
      walks = s.motion === 'approach' || s.motion === 'withdraw';
    if (kind === 'travel' && walks !== nervous) {
      // A new figure keeps its own way of travel; a new motion its figure.
      if (change.figure) s.motion = TRAVEL_PAIR[s.motion as TravelMotion];
      else
        s.figure = walks
          ? (this.figures.find((f) => this.lookOf(f.id)?.stance === 'nervous')
              ?.id ?? s.figure)
          : 'warrior';
    }
    const ids = keyIds(this.draft, s.motion);
    if (!ids.includes(s.key)) s.key = ids[1] ?? ids[0] ?? '';
    // A second blow, or a later wind-up, needs a blow before it.
    if (kind === 'strike' && s.hits < 2 && /second|later/.test(s.key))
      s.hits = 2;
    if (change.motion) s.playing = true;
    if (change.key) s.playing = false;
    if (change.key || change.motion || change.figure || change.hits) {
      const at = change.key ? this.keyTime(s.key) : undefined;
      s.time = at ?? (s.playing ? 0 : Math.min(s.time, this.timeline().total));
    }
    if (!this.look()) this.lastClass = s.figure as ClassId;
    this.writeAddress();
    this.panel.render();
    this.placeDummy();
    this.seek();
    this.stripDue = 0;
    this.buildStrip();
  }

  edited() {
    loadMotions(this.draft);
    if (!this.state.playing) this.stale = true;
    this.stripDue = this.time.now + 180;
    this.panel.ticks();
  }

  transport(change: Partial<EditorState>) {
    const s = this.state,
      wasPlaying = s.playing;
    Object.assign(s, change);
    if (change.time !== undefined) {
      s.time = Phaser.Math.Clamp(change.time, 0, this.timeline().total);
      this.stale = true;
    }
    // Playing on from a scrubbed spot replays up to it first.
    if (s.playing && !wasPlaying && s.time >= this.timeline().total - 1e-3)
      s.time = 0;
    if (s.playing && !wasPlaying) this.stale = true;
    this.panel.controls();
    this.marker.setX(this.nearestFrameX());
  }

  timeline(): Timeline & { keys: { id: string; time: number }[] } {
    const t = this.plan();
    return {
      ...t,
      keys: keyIds(this.draft, this.state.motion).flatMap((id) => {
        const time = this.keyTime(id, t);
        return time === undefined ? [] : [{ id, time }];
      }),
    };
  }

  revert() {
    this.beforeEdit(true);
    const m = this.state.motion;
    const fresh = structuredClone(motionOf(this.saved, m));
    const kind = kindOf(this.draft, m);
    const table = (kind === 'strike'
      ? this.draft.strikes
      : kind === 'travel'
        ? this.draft.travel
        : this.draft.gestures) as unknown as Record<string, Holder>;
    table[m] = fresh;
    this.edited();
    this.panel.render();
  }

  beforeEdit(alone = false) {
    if (alone || !this.editing) {
      this.undos.push(this.snapshot());
      if (this.undos.length > 300) this.undos.shift();
      this.redos.length = 0;
    }
    this.editing = alone ? 0 : this.time.now;
  }

  endEdit() {
    this.editing = 0;
  }

  undo() {
    const step = this.undos.pop();
    if (!step) return;
    this.redos.push({ ...this.snapshot(), motion: step.motion, key: step.key });
    this.restore(step);
  }

  redo() {
    const step = this.redos.pop();
    if (!step) return;
    this.undos.push({ ...this.snapshot(), motion: step.motion, key: step.key });
    this.restore(step);
  }

  history() {
    return { undo: this.undos.length > 0, redo: this.redos.length > 0 };
  }

  uses() {
    return usersOf(this.state.motion);
  }

  showUse(enemy: string) {
    if (enemy) {
      if (this.lookOf(enemy)) this.choose({ figure: enemy });
    } else if (this.look()) this.choose({ figure: this.lastClass });
  }

  private snapshot(): Step {
    const { motion, key } = this.state;
    return { data: JSON.stringify(this.draft), motion, key };
  }

  /** Puts the data back as it was, and shows the key that changed. */
  private restore(step: Step) {
    Object.assign(this.draft, JSON.parse(step.data) as MotionData);
    this.editing = 0;
    loadMotions(this.draft);
    this.choose({ motion: step.motion, key: step.key });
  }

  /** Arrow keys: a frame either way, or with Shift the key before or after. */
  private step(way: 1 | -1, byKey: boolean) {
    const s = this.state;
    if (!byKey)
      return this.transport({ playing: false, time: s.time + way / 60 });
    const keys = this.timeline().keys.sort((a, b) => a.time - b.time),
      here = keys.findIndex((k) => k.id === s.key),
      next =
        here >= 0
          ? keys[here + way]
          : way > 0
            ? keys.find((k) => k.time > s.time + 1e-4)
            : [...keys].reverse().find((k) => k.time < s.time - 1e-4);
    if (next) this.choose({ key: next.id });
  }

  async save() {
    const patches = diff(this.saved, this.draft, []);
    if (!patches.length) return;
    this.panel.status('…');
    try {
      const res = await fetch('/__motions/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patches }),
      });
      const reply = (await res.json()) as { issues?: string[] };
      if (!res.ok) throw new Error(reply.issues?.join('; ') ?? res.statusText);
      // The dev server reloads the page once it sees the file change.
      Object.assign(this.saved, structuredClone(this.draft));
      this.panel.render();
      this.panel.status('✓');
    } catch (error) {
      this.panel.status(
        `✕ ${error instanceof Error ? error.message : String(error)}`,
        true,
      );
    }
  }

  // ---- figures ----

  update(_time: number, delta: number) {
    const s = this.state,
      total = this.plan().total;
    if (this.editing && this.time.now - this.editing > EDIT_PAUSE * 1000)
      this.editing = 0;
    if (this.stale) {
      this.stale = false;
      this.seek();
    } else if (s.playing && this.live) {
      const step = delta * s.speed;
      s.time += step / 1000;
      if (s.time > total + LOOP_REST) {
        s.time = 0;
        this.seek();
      } else this.live.tick(step);
    }
    if (this.stripDue && this.time.now >= this.stripDue) {
      this.stripDue = 0;
      this.buildStrip();
    }
    this.panel.time(Math.min(s.time, total), total);
    this.marker.setX(this.nearestFrameX());
  }

  private lookOf(id: string) {
    return (enemyTypes as Record<string, EnemyType>)[id]?.look ?? null;
  }
  private look() {
    return this.lookOf(this.state.figure);
  }

  /** What plays, and for how long: any leap in, the strike, the way home. */
  private plan(): Timeline {
    const { motion, hits, dash } = this.state;
    const nervous = this.look()?.stance === 'nervous';
    const by: TravelMotion = nervous ? 'approach' : 'dash',
      home: TravelMotion = nervous ? 'withdraw' : 'retreat';
    const kind = kindOf(this.draft, motion);
    if (kind === 'gesture') {
      const length = fixedDuration[motion as GestureMotion];
      return {
        strike: null,
        leap: false,
        by,
        home,
        lead: 0,
        body: length,
        total: length,
      };
    }
    const strike = kind === 'travel' ? CARRIER : (motion as StrikeMotion);
    const leap = kind === 'travel' || (dash && melee.has(strike));
    const lead = leap ? fixedDuration[by] : 0,
      body = keyedDuration(strike, hits);
    return {
      strike,
      leap,
      by,
      home,
      lead,
      body,
      total: lead + body + (leap ? fixedDuration[home] : 0),
    };
  }

  /** Seconds into the plan at which key `id` is posed exactly. */
  private keyTime(id: string, t = this.plan()): number | undefined {
    const { motion, hits } = this.state;
    const kind = kindOf(this.draft, motion);
    if (kind !== 'strike') {
      const at = keyHolder(motionOf(this.draft, motion), id)?.at;
      if (typeof at !== 'number') return undefined;
      const length = fixedDuration[motion as TravelMotion | GestureMotion];
      if (kind === 'gesture' || motion === t.by) return at * length;
      if (motion === t.home) return t.lead + t.body + at * length;
      return undefined;
    }
    const { snap, stop, follow } = strikeTiming[motion as StrikeMotion];
    const [c0, c1] = contactTimes(motion as StrikeMotion, hits);
    const settled = c0 + stop + follow;
    const at: Record<string, number | undefined> = {
      // The wind pose itself is met halfway to the snap, then held deeper.
      wind: (c0 - snap) * 0.5,
      hit: c0,
      follow: settled,
      'second.hit': c1,
      'second.follow': c1 === undefined ? undefined : c1 + stop + follow,
      laterWind:
        c1 === undefined ? undefined : settled + (c1 - snap - settled) * 0.7,
    };
    const time = at[id];
    return time === undefined ? undefined : t.lead + time;
  }

  /** A figure in the chosen look, settled into its stance and set going. */
  private figure(x: number, y: number, scale: number, step = 16) {
    const rig = new HumanoidRig(this),
      look = this.look();
    rig.setSkin(look ? 'balanced' : (this.state.figure as ClassId));
    if (look) rig.setLook(look);
    // Big looks are shown only a little bigger, so they stay in view.
    rig.place(x, y, scale * Math.min(look?.scale ?? 1, 1.1), 1);
    for (let t = 0; t < 640; t += step) rig.tick(step, false);
    const { motion, hits } = this.state,
      plan = this.plan();
    if (!plan.strike) rig.play(motion);
    else
      rig.perform(plan.strike, {
        hits,
        reach: plan.leap ? { x: REACH * scale, y: 0 } : undefined,
        ranges: melee.has(plan.strike) ? [] : [RANGE * scale],
      });
    return rig;
  }

  /**
   * Steps a fresh figure to `seconds`, drawing only the last step. The strip
   * takes longer steps; the game keeps pace down to 15 fps, so they match.
   */
  private advance(rig: HumanoidRig, seconds: number, size = 16) {
    const ms = seconds * 1000;
    if (ms <= 0) return rig.tick(0, true);
    for (let t = 0; t < ms;) {
      const step = Math.min(size, ms - t);
      t += step;
      rig.tick(step, t >= ms);
    }
  }

  /**
   * A faint fighter facing the live one where its blow lands: one blade's
   * reach past where a melee strike ends up, or where a projectile arrives.
   */
  private placeDummy() {
    this.dummy?.destroy();
    this.dummy = undefined;
    const plan = this.plan();
    if (!plan.strike) return;
    const size = LIVE.scale * Math.min(this.look()?.scale ?? 1, 1.1),
      x = melee.has(plan.strike)
        ? LIVE.x + (plan.leap ? REACH * LIVE.scale : 0) + STAND_OFF * size
        : LIVE.x + RANGE * LIVE.scale;
    const dummy = new HumanoidRig(this);
    dummy.setSkin('balanced');
    dummy.place(x, LIVE.y, LIVE.scale, -1);
    for (let t = 0; t < 640; t += 40) dummy.tick(40, false);
    dummy.tick(0, true);
    dummy.root.setAlpha(0.22).setDepth(1);
    this.dummy = dummy;
  }

  /** Replays the live figure up to the playhead. */
  private seek() {
    this.live?.destroy();
    this.live = this.figure(LIVE.x, LIVE.y, LIVE.scale);
    this.advance(this.live, this.state.time);
  }

  private buildStrip() {
    this.strip.forEach((r) => r.destroy());
    this.strip = [];
    const total = this.plan().total;
    this.stripTimes = [];
    // Frames spread over the whole plan, the last on its final settle.
    for (let i = 0; i < STRIP.frames; i++) {
      const at = (total * i) / (STRIP.frames - 1),
        x = STRIP.width * (i + 0.5);
      const rig = this.figure(x - 45, STRIP.y, STRIP.scale, STRIP.step);
      this.advance(rig, at, STRIP.step);
      this.strip.push(rig);
      this.stripTimes.push(at);
      this.stripLabels[i].setText(at.toFixed(2));
    }
  }

  private nearestFrameX() {
    const total = this.plan().total,
      i = Math.round(
        (Math.min(this.state.time, total) / total) * (STRIP.frames - 1),
      );
    return STRIP.width * (i + 0.5);
  }

  // ---- the address keeps the selection across the reload after a save ----

  private readAddress() {
    const q = new URLSearchParams(location.search),
      s = this.state;
    const motion = q.get('motion') ?? '';
    if (motion in strikeTiming || motion in fixedDuration)
      s.motion = motion as KeyedMotion;
    const figure = q.get('figure') ?? '';
    if (this.figures.some((f) => f.id === figure)) s.figure = figure;
    s.key = q.get('key') ?? s.key;
    s.hits = Math.min(4, Math.max(1, Number(q.get('hits')) || 1));
    s.dash = q.get('dash') === '1';
  }

  private writeAddress() {
    const s = this.state,
      q = new URLSearchParams(location.search);
    q.set('motion', s.motion);
    q.set('key', s.key);
    q.set('figure', s.figure);
    q.set('hits', String(s.hits));
    if (s.dash) q.set('dash', '1');
    else q.delete('dash');
    history.replaceState(null, '', `?${q}`);
  }
}

export type MotionPatch = {
  path: (string | number)[];
  /** Left out to remove the value. */
  value?: number | number[] | string;
};

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Every value of `next` that differs from `was`, as paths into the file. */
function diff(
  was: unknown,
  next: unknown,
  path: (string | number)[],
): MotionPatch[] {
  if (isObject(was) && isObject(next))
    return [...new Set([...Object.keys(was), ...Object.keys(next)])].flatMap(
      (k) =>
        !(k in next)
          ? [{ path: [...path, k] }]
          : !(k in was)
            ? [{ path: [...path, k], value: next[k] as MotionPatch['value'] }]
            : diff(was[k], next[k], [...path, k]),
    );
  // Lists of keys are walked; arm directions go whole.
  if (
    Array.isArray(was) &&
    Array.isArray(next) &&
    was.length === next.length &&
    was.some(isObject)
  )
    return next.flatMap((v, i) => diff(was[i], v, [...path, i]));
  return JSON.stringify(was) === JSON.stringify(next)
    ? []
    : [{ path, value: next as MotionPatch['value'] }];
}
