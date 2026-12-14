/**
 * State-diffing audio & visual feedback for `SliceScene`: command click/refusal
 * sounds, screen transitions, resource/gold glows and flying rewards, and
 * combat impact haptics/slow-motion/crit zoom.
 */
import type { ClassId } from '../../content/phase2';
import { rooms, type Interactable, type RoomId } from '../../content/world';
import type { Session } from '../../core/session';
import { buzz } from '../../platform/device';
import { t } from '../../text';
import { HEAVY_HIT, type Landed } from '../characters/CharacterStage';
import { reducedMotion } from '../characters/HumanoidRig';
import { icon } from '../icons';
import type { Sfx, SoundName } from '../sfx';
import { type Feedback, visible, type Tone } from '../ui/feedback';
import type { Menu } from '../ui/menus';

/** The state the sound cues compare between renders. */
interface Heard {
  session: Session;
  classed: boolean;
  room: RoomId;
  battle: boolean;
  level: number;
  gold: number;
  charges: number;
  points: number;
  life: number;
  mana: number;
  energy: number;
  menu: Menu | null;
  card: Interactable | null;
  options: boolean;
}

/** Commands that never click: combat, and ones whose result has its own sound. */
const QUIET = new Set([
  'use',
  'target',
  'return',
  'interact',
  'options',
  'close-card',
]);

/** Commands that do something; one that made no sound was refused. */
const ACTIONS = new Set([
  'buy',
  'buy-item',
  'gear-sell-confirm',
  'eat',
  'watch-supper',
  'rest',
  'tree-allocate',
  'fight',
]);

/** Each class card answers a click with its own sound. */
export const CLASS_SOUNDS: Record<ClassId, SoundName> = {
  warrior: 'hit-heavy', // a heavy strike
  caster: 'qi-cast', // something magical
  shadow: 'dodge', // a quick dodge
  balanced: 'swing', // a weapon swish
};

export interface FreshState {
  menu: boolean;
  options: boolean;
  card: boolean;
  notice: boolean;
}

export class SceneFeedback {
  /** What opened since the last render, so the HUD animates it in once. */
  fresh: FreshState = {
    menu: false,
    options: false,
    card: false,
    notice: false,
  };
  private heard: Heard | null = null;
  private effects: (() => void)[] = [];
  private soundPlayed = false;
  private commandDepth = 0;

  constructor(
    private sfx: Sfx,
    readonly fx: Feedback,
    private panel: HTMLElement,
    private countGold: (from: number, to: number) => void,
    private setSlowMotion: (ms: number) => void,
  ) {}

  play(name: SoundName, options?: { volume?: number; detune?: number }) {
    this.soundPlayed = true;
    this.sfx.play(name, options);
  }

  /** Suppresses the default refusal/click cue for the current command. */
  markHandledSound() {
    this.soundPlayed = true;
  }

  queue(effect: () => void) {
    this.effects.push(effect);
  }

  flush() {
    for (const effect of this.effects.splice(0)) effect();
  }

  /**
   * Wraps command execution so outer UI commands automatically emit click or
   * refusal sounds and glow/shake feedback on the clicked control.
   */
  runCommand(
    command: string,
    value: string | undefined,
    state: {
      inBattle(): boolean;
      isWalking(): boolean;
      notice(): string;
    },
    execute: () => void,
  ) {
    const outer = this.commandDepth++ === 0;
    if (outer) this.soundPlayed = false;
    const inBattle = state.inBattle();
    try {
      execute();
    } finally {
      this.commandDepth--;
    }
    if (!outer) return;
    // Walking over to a service first: a click now, its own sound on arrival.
    const walking = state.isWalking();
    const nowInBattle = state.inBattle();
    const refused =
      !this.soundPlayed &&
      !inBattle &&
      !nowInBattle &&
      ACTIONS.has(command) &&
      !walking;
    if (!this.soundPlayed && !inBattle && !nowInBattle && !QUIET.has(command))
      this.play(refused ? 'ui-denied' : 'ui-click');
    const control = visible(
      value === undefined
        ? `[data-command="${command}"]`
        : `[data-command="${command}"][data-value="${value}"]`,
    );
    if (refused) {
      this.fx.shake(control);
      if (/gold/i.test(state.notice()))
        this.fx.glow(visible('.gold-counter', '.service-wallet'), 'deny');
    } else if (ACTIONS.has(command) && !walking && !inBattle)
      this.fx.glow(control, 'gain');
    this.soundPlayed = false;
  }

  /**
   * A blow landing on screen: a buzz when the player is hit, a quick push in
   * toward a critical hit, slow motion on the blow that wins the fight.
   */
  landed(
    landed: Landed,
    where: (id: string) => { x: number; y: number } | null | undefined,
  ) {
    if (landed.targetId === 'player' && landed.amount > 0)
      buzz(landed.amount >= HEAVY_HIT ? 70 : 35);
    if (landed.final) {
      buzz([30, 50, 90]);
      if (!reducedMotion()) this.setSlowMotion(600);
    }
    if (landed.gunshot) {
      buzz([60, 40, 110]);
      if (!reducedMotion()) {
        this.setSlowMotion(520);
        this.fx.darken(document.querySelector('#game'));
      }
    }
    if (landed.heavyBlow && !reducedMotion()) this.setSlowMotion(320);
    if (landed.shieldBreak) {
      buzz([40, 30, 70]);
      if (!reducedMotion()) this.setSlowMotion(380);
    }
    const still =
      reducedMotion() ||
      document.documentElement.dataset.screenShake === 'false';
    const at = where(landed.targetId);
    if (!landed.crit || landed.amount <= 0 || still || !at) return;
    buzz(25);
    const stage = this.panel.parentElement!;
    stage.animate(
      [
        { scale: '1', offset: 0 },
        { scale: '1.035', offset: 0.25, easing: 'ease-in-out' },
        { scale: '1' },
      ],
      { duration: 380, easing: 'ease-out' },
    );
    stage.style.transformOrigin = `${(at.x / 16).toFixed(1)}% ${(at.y / 9).toFixed(1)}%`;
  }

  /** Diffs render state and queues SFX + DOM feedback for what changed. */
  listen(
    s: Session,
    menu: Menu,
    interacting: Interactable | null,
    optionsOpen: boolean,
    notice: string,
  ) {
    const p = s.player;
    const now: Heard = {
      session: s,
      classed: !!p.classId,
      room: s.world.room,
      battle: !!s.battle,
      level: p.level,
      gold: p.gold,
      charges: p.bottles.reduce((n, b) => n + b.charges, 0),
      points: p.tree.allocated.length,
      life: p.life,
      mana: p.mana,
      energy: Math.floor(p.energy),
      menu,
      card: interacting,
      options: optionsOpen,
    };
    const was = this.heard;
    this.heard = now;
    this.fresh = {
      menu: !!now.menu && now.menu !== was?.menu,
      options: now.options && !was?.options,
      card: !!now.card && now.card !== was?.card,
      notice: false,
    };
    // Nothing on the first render, a loaded save, the class screen, or the
    // render that leaves it (stats fill in then, which is no gain).
    if (!was || was.session !== s || !now.classed || !was.classed) return;
    if (now.battle && !was.battle) this.play('portal');
    else if (now.room !== was.room) this.play('door-slide');
    if (now.level > was.level) {
      this.play('level-up', { volume: 0.8 });
      buzz([40, 70, 60]);
    } else if (now.points > was.points) this.play('skill-learn');
    if (now.charges < was.charges) this.play('potion-drink');
    if (
      now.gold !== was.gold &&
      !now.battle &&
      !was.battle &&
      !this.soundPlayed
    )
      this.play('coins');
    this.queueStateFeedback(s, was, now, notice);
    if (now.options && !was.options) this.play('ui-open-menu');
    else if (
      (now.menu && now.menu !== was.menu) ||
      (now.card && now.card !== was.card)
    )
      this.play('ui-open-popup');
    else if (
      (was.menu && !now.menu) ||
      (was.card && !now.card) ||
      (was.options && !now.options)
    )
      this.play('ui-close');
  }

  private queueStateFeedback(
    s: Session,
    was: Heard,
    now: Heard,
    notice: string,
  ) {
    const fx = this.fx,
      queue = (effect: () => void) => this.effects.push(effect);
    const inRooms = !now.battle && !was.battle;
    const stage = () => document.querySelector('#game');
    if (now.battle !== was.battle) queue(() => fx.wipe(stage()));
    else if (inRooms && now.room !== was.room)
      queue(() => {
        fx.fade(stage());
        fx.banner(stage(), rooms[now.room].name);
      });
    const bars: [keyof Heard, string[]][] = [
      [
        'life',
        ['.player-hud .resource.life', '.service-vitals > span:nth-child(1)'],
      ],
      [
        'mana',
        ['.player-hud .resource.mana', '.service-vitals > span:nth-child(2)'],
      ],
      [
        'energy',
        ['.player-hud .training-energy', '.service-vitals > span:nth-child(3)'],
      ],
    ];
    if (inRooms)
      for (const [key, selectors] of bars)
        if ((now[key] as number) > (was[key] as number))
          queue(() => fx.glow(visible(...selectors), 'gain'));
    if (inRooms && now.charges > was.charges)
      queue(() =>
        document
          .querySelectorAll('.bottle-slot')
          .forEach((slot) => fx.glow(slot, 'gain')),
      );
    if (inRooms && now.gold !== was.gold) {
      const tone: Tone = now.gold > was.gold ? 'gain' : 'loss',
        diff = now.gold - was.gold;
      queue(() => {
        const wallet = visible('.gold-counter', '.service-wallet');
        fx.glow(wallet, tone);
        fx.drift(
          wallet,
          `${diff > 0 ? '+' : '−'}${Math.abs(diff)}${icon('gold')}`,
          tone,
        );
      });
    }
    const result = s.encounterResult;
    if (was.battle && !now.battle && result?.outcome === 'victory') {
      const from = { x: innerWidth / 2, y: innerHeight * 0.4 };
      if (result.gold)
        queue(() => {
          this.countGold(was.gold, was.gold);
          fx.fly(
            `+${result.gold}${icon('gold')}`,
            from,
            visible('.gold-counter', '.service-wallet'),
            0,
            () => this.countGold(was.gold, now.gold),
          );
        });
      if (result.xp)
        queue(() =>
          fx.fly(
            `+${result.xp} EXP`,
            from,
            visible('.xp-ring', '.xp-bar'),
            220,
          ),
        );
    }
    if (notice === t('save.auto') || notice === t('save.manual'))
      queue(() =>
        fx.stamp(visible('.gold-counter', '.service-wallet'), icon('stamp')),
      );
  }
}
