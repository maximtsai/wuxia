import Phaser from 'phaser';
import { HumanoidRig, IN_PLACE_CADENCE, TURN_TIME } from './HumanoidRig';
import { characterSkins, durationOf, type Motion } from './poses/stances';
import { preloadShieldSprites } from './rig/shieldSprites';
import { isStrike, melee } from './strikes/timing';
import { MIN_FRAME_RATE } from '../../core/time';
import {
  enemyTypes,
  type EnemyType,
  type EnemyTypeId,
} from '../../content/enemies';

const motions: Motion[] = [
  'idle',
  'ready',
  'walk',
  'run',
  'attack',
  'thrust',
  'jab',
  'smack',
  'slice',
  'chop',
  'uppercut',
  'throw',
  'bolt',
  'burst',
  'shatter',
  'hit',
  'guard',
  'drink',
  'qi',
  'salute',
  'purchase',
  'meditate',
  'defeat',
  'brace',
  'roar',
  'spin',
  'rise',
];
import { classes, type ClassId } from '../../content/phase2';

/** Art/animation review page: /?rigPreview=1. No game progress is loaded or saved. */
export class RigPreviewScene extends Phaser.Scene {
  private rigs: HumanoidRig[] = [];
  /** Set by the contact sheets, whose figures must not go on moving. */
  private frozen = false;
  private motion: Motion = 'idle';
  private back = false;
  private hits = 1;
  private dash = false;
  constructor() {
    super('RigPreview');
  }

  preload() {
    preloadShieldSprites(this);
  }

  create() {
    document.title = 'Character rig workshop';
    const params = new URLSearchParams(location.search);
    if (params.has('enemies')) return this.lineup();
    const sheet = params.get('sheet');
    if (sheet === 'turn') return this.turnSheet();
    if (sheet && motions.includes(sheet as Motion))
      return this.sheet(sheet as Motion);

    const panel = document.querySelector<HTMLElement>('#interface')!;
    panel.innerHTML = `<section style="pointer-events:auto;padding:16px;background:#18232b"><strong>Character rig workshop</strong><p>Stick skeleton · round joints · distance-driven walking · four origin palettes</p>${motions.map((m) => `<button data-motion="${m}">${m}</button>`).join('')}<button data-back>Front / back</button><button data-hits>Hits ×1</button><button data-dash>Dash: off</button><a href="./">Return to game</a></section>`;
    const listener = (event: Event) => {
      const el = (event.target as HTMLElement).closest('button');
      if (!el) return;
      if (el.hasAttribute('data-back')) this.back = !this.back;
      else if (el.hasAttribute('data-hits')) {
        this.hits = this.hits === 1 ? 2 : this.hits === 2 ? 4 : 1;
        el.textContent = `Hits ×${this.hits}`;
      } else if (el.hasAttribute('data-dash')) {
        this.dash = !this.dash;
        el.textContent = `Dash: ${this.dash ? 'on' : 'off'}`;
      } else this.motion = el.dataset.motion as Motion;
      this.rigs.forEach((r, i) => {
        const facing = i === 3 ? -1 : 1;
        r.place(260 + i * 360, 685, 1.6, facing, this.back);
        if (!isStrike(this.motion)) return r.play(this.motion);
        r.perform(this.motion, {
          hits: this.hits,
          reach: this.dash ? { x: 150 * facing, y: 0 } : undefined,
          ranges: melee.has(this.motion) ? [] : [320],
        });
      });
    };
    panel.addEventListener('click', listener);
    this.add.rectangle(800, 690, 1460, 2, 0x44545c);
    (['warrior', 'caster', 'shadow', 'balanced'] as ClassId[]).forEach(
      (id, i) => {
        this.add.rectangle(
          260 + i * 360,
          445,
          340,
          510,
          characterSkins[id].cloth,
          0.9,
        );
        const rig = new HumanoidRig(this);
        rig.setSkin(id);
        rig.place(260 + i * 360, 685, 1.6, i === 3 ? -1 : 1);
        this.rigs.push(rig);
        this.add
          .text(260 + i * 360, 750, classes[id].name, {
            fontSize: '26px',
            fontFamily: 'Marcellus, serif',
            color: '#' + characterSkins[id].accent.toString(16),
          })
          .setOrigin(0.5);
      },
    );
    this.events.once('shutdown', () => {
      panel.removeEventListener('click', listener);
      this.rigs.forEach((r) => r.destroy());
      this.rigs = [];
    });
  }
  /**
   * Contact sheet: `?rigPreview=1&sheet=chop&hits=2&dash=1` lays one motion out
   * at eight evenly spaced moments, frozen, for reviewing every key pose.
   */
  private sheet(motion: Motion) {
    this.frozen = true;
    const params = new URLSearchParams(location.search);
    const hits = Number(params.get('hits') ?? 1) || 1,
      dash = params.has('dash');
    const frames = 8,
      gait = motion === 'walk' || motion === 'run',
      length = Number.isFinite(durationOf(motion, hits))
        ? durationOf(motion, hits) + (dash && melee.has(motion) ? 0.8 : 0)
        : 1;
    // A gait is laid out as one whole cycle starting at `&from=` (0..1), after
    // a few cycles of lead-in so the blend out of idle has finished. Any other
    // motion can be zoomed in on with `&from=` and `&span=` in seconds, to see
    // the few frames of a blow that an even spread would step over.
    const from = Number(params.get('from')) || 0,
      span = Number(params.get('span')) || length - from,
      skin = (params.get('skin') ?? 'warrior') as ClassId;
    // `&look=<enemy type id>` dresses the figure as that enemy and lets it
    // settle into its own stance first, so the sheet shows the blow as it
    // is made in a fight.
    const type = (enemyTypes as Record<string, EnemyType>)[
      params.get('look') ?? ''
    ];
    for (let i = 0; i < frames; i++) {
      const x = 200 + (i % 4) * 400,
        y = i < 4 ? 420 : 870;
      this.add.rectangle(x, y - 190, 392, 440, 0xd8d2c4);
      this.add.rectangle(x, y, 392, 2, 0x44545c);
      const rig = new HumanoidRig(this);
      rig.setSkin(skin in characterSkins ? skin : 'warrior');
      rig.place(x - 70, y, 1.2, 1);
      if (type?.look) {
        rig.setLook(type.look);
        for (let k = 0; k < 40; k++) rig.tick(16, false);
      }
      if (isStrike(motion))
        rig.perform(motion, {
          hits,
          reach: dash ? { x: 90, y: 0 } : undefined,
          ranges: melee.has(motion) ? [] : [230],
        });
      else rig.play(motion);
      // Step to this frame's moment in small ticks so blends and trails settle.
      // `&step=66` replays at the slowest frame the game still keeps pace
      // with; every frame should match the default 60 fps stepping.
      const ms = Math.min(
        1000 / MIN_FRAME_RATE,
        Number(params.get('step')) || 16,
      );
      const at = gait
        ? (3 + from + i / frames) / IN_PLACE_CADENCE[motion as 'walk' | 'run']
        : from + (span * i) / (frames - 1);
      let t = 0;
      do {
        const step = Math.min(ms, at * 1000 - t);
        const next = t + Math.max(step, 1);
        rig.tick(step, next >= at * 1000);
        t = next;
      } while (t < at * 1000);
      this.rigs.push(rig);
      const label = gait
        ? `cycle ${((from + i / frames) % 1).toFixed(3)}`
        : `${at.toFixed(3)}s`;
      this.add.text(x - 186, y - 400, `${motion} · ${label}`, {
        fontSize: '20px',
        color: '#1a1f24',
      });
    }
  }
  /**
   * A turn from facing right to facing left, frozen at eight even moments:
   * `?rigPreview=1&sheet=turn`, optionally `&while=run` (or another looping
   * motion) to turn mid-stride and `&skin=` for a class.
   */
  private turnSheet() {
    this.frozen = true;
    const params = new URLSearchParams(location.search);
    const during = params.get('while') as Motion | null,
      skin = (params.get('skin') ?? 'warrior') as ClassId,
      frames = 8,
      span = Number(params.get('span')) || TURN_TIME;
    for (let i = 0; i < frames; i++) {
      const x = 200 + (i % 4) * 400,
        y = i < 4 ? 420 : 870;
      this.add.rectangle(x, y - 190, 392, 440, 0xd8d2c4);
      this.add.rectangle(x, y, 392, 2, 0x44545c);
      const rig = new HumanoidRig(this);
      rig.setSkin(skin in characterSkins ? skin : 'warrior');
      rig.place(x, y, 1.2, 1);
      if (during && motions.includes(during)) rig.play(during);
      for (let t = 0; t < 600; t += 16) rig.tick(16, false);
      rig.place(x, y, 1.2, -1);
      const at = (span * i) / (frames - 1);
      if (at === 0) rig.tick(0, true);
      else
        for (let t = 0; t < at * 1000; t += 8) {
          const step = Math.min(8, at * 1000 - t);
          rig.tick(step, t + 8 >= at * 1000);
        }
      this.rigs.push(rig);
      this.add.text(x - 186, y - 400, `turn · ${at.toFixed(3)}s`, {
        fontSize: '20px',
        color: '#1a1f24',
      });
    }
  }
  /**
   * Enemy line-up: `?rigPreview=1&enemies=1` shows every authored enemy type in
   * its look, idle, with buttons to play an attack, a hit or a qi motion.
   */
  private lineup() {
    const types = (Object.keys(enemyTypes) as EnemyTypeId[]).filter(
      (id) => (enemyTypes[id] as EnemyType).look,
    );
    const perRow = 7,
      width = 1600 / perRow;
    const panel = document.querySelector<HTMLElement>('#interface')!;
    panel.innerHTML = `<section style="pointer-events:auto;padding:16px">${(['idle', 'attack', 'thrust', 'bolt', 'hit', 'guard', 'qi', 'defeat'] as Motion[]).map((m) => `<button data-motion="${m}">${m}</button>`).join('')}<a href="./">Return to game</a></section>`;
    const listener = (event: Event) => {
      const el = (event.target as HTMLElement).closest('button');
      if (!el) return;
      const motion = el.dataset.motion as Motion;
      this.rigs.forEach((r) => {
        if (r.busy()) return;
        if (isStrike(motion))
          r.perform(motion, {
            hits: 1,
            ranges: melee.has(motion) ? [] : [120],
          });
        else r.play(motion);
      });
    };
    panel.addEventListener('click', listener);
    types.forEach((id, i) => {
      const t = enemyTypes[id] as EnemyType,
        look = t.look!,
        x = width * (i % perRow) + width / 2,
        y = 250 + Math.floor(i / perRow) * 300;
      this.add.rectangle(x, y + 1, width - 12, 2, 0x5e462c);
      const rig = new HumanoidRig(this);
      rig.setSkin('balanced');
      rig.setLook(look);
      rig.place(x - 10, y, 0.72 * (look.scale ?? 1), 1);
      this.rigs.push(rig);
      this.add
        .text(x, y + 26, t.name, {
          fontSize: '20px',
          fontFamily: 'Noto Sans, sans-serif',
          color: '#' + look.accent.toString(16).padStart(6, '0'),
        })
        .setOrigin(0.5, 0);
    });
    this.events.once('shutdown', () => {
      panel.removeEventListener('click', listener);
      this.rigs.forEach((r) => r.destroy());
      this.rigs = [];
    });
  }
  update(_time: number, delta: number) {
    // A contact sheet's figures stay at the moments they were stepped to.
    if (this.frozen) return;
    this.rigs.forEach((r) => r.tick(delta));
  }
}
