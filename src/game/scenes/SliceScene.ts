import { roomArt, roomArtFiles, type RoomArt } from '../../content/roomArt';
import { RoomAtmosphere } from './RoomAtmosphere';
import { showWalkMarker } from '../ui/walkMarker';
import { combatArt } from '../../content/combatArt';
import {
  applyPreferences,
  loadPreferences,
  savePreferences,
  UI_SIZES,
  type Preferences,
} from '../../platform/preferences';
import { SettingsPanel } from '../ui/settingsPanel';
import { classSelection, previewClassInPlace } from '../classSelection';
import {
  CharacterStage,
  HEAVY_HIT,
  type Landed,
} from '../characters/CharacterStage';
import { buzz } from '../../platform/device';
import { reducedMotion } from '../characters/HumanoidRig';
import { typedLine } from '../ui/dialogueBox';
import { PhaseAudio } from '../phaseAudio';
import { Music } from '../music';
import { GamepadInput } from '../gamepad';
import { Hints } from '../ui/hints';
import { preloadSfx, Sfx, type SoundName } from '../sfx';
import { Feedback, visible, type Tone } from '../ui/feedback';
import { icon, itemFrame, itemIcon, potionFrames } from '../icons';
import { sprite } from '../ui/atlas';

import {
  rooms,
  doorways,
  doorwayInteractRadius,
  type ExitDirection,
  type RoomId,
  nearestInteractable,
  roomObjects,
  serviceSpot,
  standSpot,
  type Interactable,
  roomBounds,
  ERRAND_REWARD,
  TEA_BONUS,
  SWORDSMAN_GIFT,
  SUPPER_PRICE,
  SUPPER_TIP,
  WATCH_POT,
  type Watch,
} from '../../content/world';
import {
  travel,
  travelReason,
  nearbyDoorway,
  delivery,
  errand,
  tea,
  swordGift,
  watch,
  buyItem,
  buyReason,
  sellerHere,
} from '../../core/world';
import Phaser from 'phaser';
import {
  theme,
  type PotionId,
  foods,
  potions,
  isItem,
  itemKind,
  type FoodId,
  type ItemId,
  type ItemKind,
} from '../../content/catalog';
import {
  classes,
  activeSkills,
  encounters,
  type ClassId,
  type CombatAction,
} from '../../content/phase2';
import {
  beginBattle,
  buyPotion,
  equipPotion,
  unequipPotion,
  swapPotionSlots,
  equip,
  move,
  newSession,
  type Session,
  rest,
  eat,
  restReason,
  returnToRoom,
} from '../../core/session';
import { dispatchCombatCommand } from '../../core/combat/commands';
import {
  freeSkillPoints,
  selectClass,
  respec,
  hasSkill,
  allocateNode,
  treeNodeReason,
  takeOff,
  sellItem,
  sellReason,
  bagFull,
  wearReason,
  needsGold,
} from '../../core/progression';
import { gearDrag } from '../ui/gearDrag';
import { bossOf } from '../../core/preview';
import { BOSS_BEAT_MS } from '../ui/feedback';
import { language, t } from '../../text';
import { DELIVERY_PAY } from '../../content/balance';
import {
  AUTOSAVE_KEY,
  load,
  SAVE_KEY,
  save,
  saveSlots,
  type SaveSlot,
  type StoragePort,
} from '../../platform/save';
import { frameSeconds } from '../../core/time';
import {
  enemyReach,
  enemyX,
  floatingUi,
  INTENT_Y,
  NAME_Y,
} from '../battleLayout';
import { combatPanel } from '../ui/combatPanel';
import {
  detailMarkup,
  intentDetail,
  type CombatDetail,
} from '../ui/combatDetails';
import { levelUpPopup } from '../ui/levelUpPopup';
import { INTENT_BADGE_SIZE, intentBadge } from '../ui/fieldMarks';
import { giftPopup } from '../ui/giftPopup';
import { type Menu } from '../ui/menus';
import type { ShopPrompt } from '../ui/shops';
import { bottleDrag } from '../ui/bottleDrag';
import { overworldHud, type OverworldView } from '../ui/overworldHud';
import { talks } from '../../content/dialogue';
import {
  advanceTalk,
  beginTalk,
  chooseTalk,
  talkChoices,
  type TalkState,
} from '../../core/dialogue';
import { doorwayHint, doorwaySigns, exitsFrom } from '../ui/doorwaySigns';
import { drawCanvas, type CanvasDecoration } from './canvas';
/** The state the sound cues compare between renders. */
interface Heard {
  session: Session;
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
/**
 * Game units per footstep: one jog step at full stride (the overworld covers
 * 378 a second, about 3.3 steps), so each sound lands with a foot.
 */
const STRIDE = 113;
const COMBAT_HELP_KEY = 'wandering-path.combat-touch-help';
function needsCombatHelp() {
  try {
    return localStorage.getItem(COMBAT_HELP_KEY) !== 'seen';
  } catch {
    return true;
  }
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
  'swap',
  'buy-item',
  'gear-sell-confirm',
  'eat',
  'watch-supper',
  'rest',
  'tree-allocate',
  'fight',
]);

/** Each class card answers a click with its own sound. */
const CLASS_SOUNDS: Record<ClassId, SoundName> = {
  warrior: 'hit-heavy', // a heavy strike
  caster: 'qi-cast', // something magical
  shadow: 'dodge', // a quick dodge
  balanced: 'swing', // a weapon swish
};

/** True while a dev jump link is in use: saves are not written. */
let sandboxed = false;
const storage: StoragePort = {
  getItem: (k) => localStorage.getItem(k),
  setItem: (k, v) => {
    if (sandboxed && (k === SAVE_KEY || k === AUTOSAVE_KEY)) return;
    localStorage.setItem(k, v);
  },
};
/** Slots that hold a save, newest first; empty when storage is unavailable. */
const savedSlots = (): SaveSlot[] => {
  try {
    return saveSlots(storage);
  } catch {
    return [];
  }
};
export class SliceScene extends Phaser.Scene {
  private session = newSession();
  private graphics!: Phaser.GameObjects.Graphics;
  private labels: CanvasDecoration[] = [];
  private pending: {
    command: string;
    value?: string;
    spot: { x: number; y: number };
  } | null = null;
  private target: { x: number; y: number } | null = null;
  private keys = new Set<string>();
  private paused = false;
  private enemyWait = 800;
  /** Milliseconds left of a boss's entrance, while nobody may act. */
  private bossBeat = 0;
  private panel!: HTMLElement;
  private exitOverlay!: HTMLElement;
  private exitMarkup = '';
  private notice = '';
  private menu: Menu = null;
  /** Top-right options menu: commands that are not needed right now. */
  private optionsOpen = false;
  private respecOpen = false;
  private treeSelected: string | null = null;
  private foodSelected: FoodId = 'riceBall';
  /** The seller's open question: buy a draught, or pick a bottle to replace. */
  private shopPrompt: ShopPrompt | null = null;
  /** Equipment shop: the sell slot is armed, or an item awaits a sell answer. */
  private sellMode = false;
  /** Which equipment seller the shop is open with (two share the Master Forge). */
  private seller: string | null = null;
  private selling: ItemId | null = null;
  private characters!: CharacterStage;
  private audio = new PhaseAudio(loadPreferences(localStorage));
  private sfx!: Sfx;
  private music!: Music;
  /** What the last render showed, for the sounds of what changed since. */
  private heard: Heard | null = null;
  /** Glows, shakes and flying rewards over the interface. */
  private fx!: Feedback;
  /** What opened since the last render, so the HUD animates it in once. */
  private fresh = { menu: false, options: false, card: false, notice: false };
  /** Effects found by `listen()`, played once the new panel is on screen. */
  private effects: (() => void)[] = [];
  /** Set while a gear drag is being dropped: the item already moved with the pointer. */
  private gearDropped = false;
  /** A sound already played for the current command. */
  private soundPlayed = false;
  private commandDepth = 0;
  /** Distance walked since the last footstep. */
  private stride = 0;
  private returnTimer = 0;
  private previewClass: ClassId | null = null;
  /** True while blows are still landing on screen; actions wait for them. */
  private settling = false;
  /** Enemy under the pointer in a fight, whose name and move are shown. */
  private hovered: string | null = null;
  /** Milliseconds this fight has been on screen, for the stage plaque. */
  private fightAge = 0;
  /** A long press on a touch action shows its details instead of using it. */
  private suppressClick = false;
  private touchHint = needsCombatHelp();
  /** Shown on a new game until the player first moves. */
  private walkHint = false;
  /** Set when a menu opens so its main action takes focus. */
  private focusMenu = false;
  /** The conversation on screen while the `dialogue` menu is open. */
  private talk: TalkState | null = null;
  /** How often each character has been talked to, per game in progress: a
   * new game or a loaded save is a new session, and starts the count over. */
  private talkedTo = new WeakMap<object, Map<string, number>>();
  /** The line last drawn, so each line writes itself out only once. */
  private talkDrawn: TalkState | null = null;
  /** When the line on show began typing, and for how long it types (ms). */
  private talkTyping = { from: 0, ms: 0 };
  /** 2 when Fast combat is on: animations and enemy turns run twice as fast. */
  private combatSpeed = loadPreferences(localStorage).fastCombat ? 2 : 1;
  /** Sliders and switches; a dialog beside the panel. */
  private settings!: SettingsPanel;
  /** Multiplies --ui-scale and --panel-scale (the Interface size setting). */
  private uiSize = UI_SIZES[loadPreferences(localStorage).uiSize];
  private resizeUi = () => {};
  private gamepad = new GamepadInput(
    () =>
      !this.paused &&
      !this.menu &&
      !this.interacting &&
      !this.optionsOpen &&
      !this.settings.isOpen &&
      !this.session.battle &&
      !this.celebrating &&
      !!this.session.player.classId,
  );
  /** First-time pointers (see ui/hints.ts). */
  private hints!: Hints;
  /** Milliseconds of slow motion left after a fight's final blow. */
  private slowMotion = 0;
  /**
   * Items just given to the player (a boss's equipment, the Swordsman's
   * sword), each celebrated in turn before any level-up.
   */
  private gifts: ItemId[] = [];
  /** The gift on screen now. */
  private get gift() {
    return this.gifts[0] ?? null;
  }
  /** A level-up or a gift is on screen and the room waits for it. */
  private get celebrating() {
    return !!this.session.levelUp || !!this.gift;
  }
  /** Notices fade after a few seconds. */
  private shownNotice = '';
  private noticeTimer = 0;
  /** Object whose card is showing; re-rendered only when this changes. */
  private nearby: Interactable | null = null;
  /** Object whose card the player opened with E / Space / Enter or a tap. */
  private interacting: Interactable | null = null;
  /** Background and prop images per painted room (see content/roomArt.ts). */
  private roomImages: Partial<Record<RoomId, Phaser.GameObjects.Image[]>> = {};
  private battleBackground!: Phaser.GameObjects.Image;
  private atmosphere!: RoomAtmosphere;
  constructor() {
    super('Slice');
  }

  preload() {
    preloadSfx(this);
    const ui = `${import.meta.env.BASE_URL}images/ui/`;
    this.load.atlas('ink-ui', `${ui}ink-ui.png`, `${ui}ink-ui.json`);
    for (const [id, path] of Object.entries(combatArt))
      this.load.image(`combat-${id}`, `${import.meta.env.BASE_URL}${path}`);
    for (const id of Object.keys(roomArt) as RoomId[])
      for (const [key, path] of roomArtFiles(id))
        this.load.image(key, `${import.meta.env.BASE_URL}images/rooms/${path}`);
  }
  create() {
    const jump = this.registry.get('jump') as Session | undefined;
    if (jump) {
      this.session = jump;
      sandboxed = true;
    }
    // Backgrounds sit behind everything; props sit just in front of the
    // characters unless marked `behind`.
    for (const [id, art] of Object.entries(roomArt) as [RoomId, RoomArt][])
      this.roomImages[id] = [
        this.add
          .image(800, 450, `room-${id}-background`)
          .setDisplaySize(1600, 900)
          .setDepth(-2)
          .setVisible(false),
        ...(art.props ?? []).map((p) =>
          this.add
            .image(p.x, p.y, `room-${id}-${p.file}`)
            .setDisplaySize(p.width, p.height)
            .setFlipX(p.flipX ?? false)
            .setDepth(
              p.behind ? -1 : 10 + (p.sortY ?? p.y + p.height / 2) / 1000,
            )
            .setVisible(false),
        ),
      ];
    this.battleBackground = this.add
      .image(800, 450, 'combat-courtyard')
      .setDisplaySize(1600, 900)
      .setDepth(-2)
      .setVisible(false);
    // Combat sounds are timed by the animation, so each lands with its blow.
    this.characters = new CharacterStage(
      this,
      (cue) => this.sfx.play(cue),
      (landed) => this.landed(landed),
    );
    this.events.once('shutdown', () => this.characters.destroy());
    this.atmosphere = new RoomAtmosphere(this, this.roomImages);
    this.events.once('shutdown', () => this.atmosphere.destroy());
    this.panel = document.querySelector<HTMLElement>('#interface')!;
    this.sfx = new Sfx(this, loadPreferences(storage).soundEffects);
    this.music = new Music(this, loadPreferences(storage).music);
    this.events.once('shutdown', () => this.music.destroy());
    document.title = theme.title;
    this.graphics = this.add.graphics();
    this.scale.on('resize', () => {
      this.hovered = null;
      const detail = this.panel.querySelector('.last-log');
      detail?.classList.remove('showing-detail');
      detail?.replaceChildren();
      this.draw();
    });
    const abort = new AbortController(),
      options = { signal: abort.signal };
    const unlockAudio = () => this.audio.unlock();
    window.addEventListener('pointerdown', unlockAudio, options);
    window.addEventListener('keydown', unlockAudio, options);
    const stopAudio = () => {
      this.audio.destroy();
      window.clearTimeout(this.returnTimer);
      this.panel.parentElement?.classList.remove('returning-to-room');
    };
    this.events.once('shutdown', stopAudio);
    this.fx = new Feedback();
    this.events.once('shutdown', () => this.fx.destroy());
    // HUD sizes follow the stage, not the window. --ui-scale grows with the
    // square root of the stage's width over the 1600 it is designed at, so a
    // phone's small stage keeps readable controls (about 0.66 at 693 wide).
    const stageBox = this.panel.parentElement!;
    this.resizeUi = () => {
      const width = stageBox.getBoundingClientRect().width;
      stageBox.style.setProperty(
        '--ui-scale',
        String(
          Math.max(0.6, Math.min(1.25, Math.sqrt(width / 1600))) * this.uiSize,
        ),
      );
      // Shops and menus are laid out for a stage at least 1280 wide; on a
      // smaller one (a phone in landscape) they shrink to fit it whole.
      stageBox.style.setProperty(
        '--panel-scale',
        String(Math.max(0.45, Math.min(1, width / 1280)) * this.uiSize),
      );
    };
    const resized = new ResizeObserver(() => this.resizeUi());
    resized.observe(stageBox);
    this.settings = new SettingsPanel(stageBox, {
      read: () => loadPreferences(storage),
      change: (next) => this.applySettings(next),
      preview: () => this.play('ui-click'),
      closed: () => this.render(),
    });
    this.events.once('shutdown', () => this.settings.destroy());
    this.hints = new Hints();
    this.events.once('shutdown', () => this.hints.destroy());
    this.events.once('shutdown', () => resized.disconnect());
    this.events.once('destroy', stopAudio);
    this.exitOverlay = document.createElement('div');
    this.exitOverlay.className = 'doorway-signs';
    this.game.canvas.parentElement!.append(this.exitOverlay);
    this.events.once('shutdown', () => this.exitOverlay.remove());
    this.exitMarkup = '';
    this.exitOverlay.addEventListener(
      'click',
      (event) => {
        const sign = (event.target as HTMLElement).closest<HTMLButtonElement>(
          '.doorway-sign',
        );
        if (!sign || this.paused || this.menu || this.session.battle) return;
        const direction = sign.dataset.direction as ExitDirection;
        const destination = exitsFrom(this.session)[direction];
        if (!destination) return;
        this.stopMovement();
        if (travelReason(this.session, destination)) {
          this.notice = doorwayHint(this.session, direction);
          this.play('ui-denied');
          this.render();
          return;
        }
        this.target = doorways[direction];
        this.dismissWalkHint();
      },
      options,
    );
    window.addEventListener(
      'keydown',
      (e) => {
        if (!this.session.player.classId) return;
        if (this.settings.isOpen) {
          if (e.key === 'Escape' && !e.repeat) this.settings.close();
          return;
        }
        if (this.gift) return;
        if (this.session.levelUp) {
          if (e.key === 'Escape' && !e.repeat) {
            e.preventDefault();
            this.command('level-up-continue');
          }
          return;
        }
        const shortcut = (
          {
            m: 'map',
            j: 'journal',
            c: 'progression',
            i: 'equipment',
            k: 'skills',
          } as Record<string, string>
        )[e.key.toLowerCase()];
        if (
          shortcut &&
          !e.repeat &&
          !this.paused &&
          !this.session.battle &&
          !(e.target as HTMLElement)?.closest?.('input, textarea, select')
        ) {
          e.preventDefault();
          this.command(shortcut);
          return;
        }
        if (
          e.key.toLowerCase() === 'o' &&
          !e.repeat &&
          !this.paused &&
          !(e.target as HTMLElement)?.closest?.('input, textarea, select')
        ) {
          this.command('options');
          return;
        }
        if (e.key === 'Escape' && !e.repeat) {
          if (this.floatInfo?.matches('.hud-detail.showing-detail')) {
            this.floatDetail(null);
            return;
          }
          if (this.optionsOpen) this.optionsOpen = false;
          else if (this.shopPrompt) this.shopPrompt = null;
          else if (this.selling) this.selling = null;
          else if (this.sellMode) this.sellMode = false;
          else if (this.menu) this.menu = null;
          else if (this.interacting) this.interacting = null;
          else this.paused = !this.paused;
          this.stopMovement();
          this.render();
          return;
        }
        const onButton = (e.target as HTMLElement | null)?.closest?.('button');
        // In a conversation E, Space and Enter bring the next line, and the
        // number keys pick a choice.
        if (
          this.menu === 'dialogue' &&
          this.talk &&
          !e.repeat &&
          !this.paused &&
          !this.optionsOpen
        ) {
          const pick = Number(e.key) - 1;
          if (pick >= 0 && pick < talkChoices(this.talk).length) {
            e.preventDefault();
            this.command('dialogue-choose', String(pick));
            return;
          }
          if (
            ['e', 'E', ' ', 'Enter'].includes(e.key) &&
            // Enter / Space on a focused button keep their native click.
            !(onButton && e.key !== 'e' && e.key !== 'E')
          ) {
            e.preventDefault();
            this.command('dialogue-next');
            return;
          }
        }
        if (
          ['e', 'E', ' ', 'Enter'].includes(e.key) &&
          !e.repeat &&
          !this.paused &&
          !this.menu &&
          !this.optionsOpen &&
          !this.session.battle &&
          this.nearby
        ) {
          // Enter / Space on a focused button keep their native click.
          if (onButton && e.key !== 'e' && e.key !== 'E') return;
          e.preventDefault();
          if (!this.interacting) this.interact();
          else if ((e.key === 'e' || e.key === 'E') && this.nearby.actions[0])
            this.command(this.nearby.actions[0]);
          return;
        }
        if (
          e.key.toLowerCase() === 'e' &&
          !e.repeat &&
          !this.paused &&
          !this.menu &&
          !this.optionsOpen &&
          !this.session.battle
        ) {
          const door = nearbyDoorway(this.session);
          if (door) {
            e.preventDefault();
            this.stopMovement();
            if (travelReason(this.session, door.destination)) {
              this.notice = doorwayHint(this.session, door.direction);
              this.render();
            } else this.command('travel', door.destination);
            return;
          }
        }
        // Left and right step the target through the living enemies.
        if (
          this.session.battle?.turn === 'player' &&
          (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
        ) {
          const b = this.session.battle,
            living = b.enemies.filter((v) => v.life > 0),
            at = living.findIndex((v) => v.id === b.selectedTarget),
            next =
              living[
                (at + (e.key === 'ArrowRight' ? 1 : living.length - 1)) %
                  living.length
              ];
          if (next) this.command('target', next.id);
          e.preventDefault();
          return;
        }
        if (this.session.battle && !e.repeat && /^[1-9]$/.test(e.key)) {
          const learned = activeSkills.filter((id) =>
            hasSkill(this.session.player, id),
          );
          const id = learned[Number(e.key) - 1];
          if (id) this.command('use', id, this.session.battle.token);
          return;
        }
        if (
          !this.paused &&
          !this.menu &&
          !this.session.battle &&
          this.session.player.classId &&
          [
            'ArrowUp',
            'ArrowDown',
            'ArrowLeft',
            'ArrowRight',
            'w',
            'a',
            's',
            'd',
          ].includes(e.key)
        ) {
          e.preventDefault();
          this.keys.add(e.key);
          this.dismissWalkHint();
        }
      },
      options,
    );
    window.addEventListener('keyup', (e) => this.keys.delete(e.key), options);
    const pause = () => {
      if (!this.session.player.classId) return;
      this.paused = true;
      this.stopMovement();
      this.render();
    };
    // Clicking outside the window does not pause; it only releases held keys,
    // whose keyup would otherwise never arrive and leave the player walking.
    window.addEventListener('blur', () => this.keys.clear(), options);
    // Hiding the tab or minimising still pauses.
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) pause();
      },
      options,
    );
    // Inspection never queues an action. Touch details stay after releasing
    // a long press, until the next touch or a new combat state.
    let pinnedDetail = false;
    const showDetail = (el: HTMLElement | null) => {
      // Nothing explains itself under a drag.
      if (document.querySelector('.bottle-ghost, .gear-ghost')) el = null;
      // Shop tiles in a scrolling panel use a box on the page itself.
      const float = el?.closest<HTMLElement>('[data-float-detail]') ?? null;
      this.floatDetail(float);
      if (float) return;
      // The potion seller has its own info box; elsewhere it is the log line.
      const line =
        this.panel.querySelector<HTMLElement>('.shop-info') ??
        this.panel.querySelector<HTMLElement>('.last-log');
      if (!line) return;
      const detail = el?.closest<HTMLElement>('[data-detail]')?.dataset.detail;
      line.innerHTML = detail
        ? detailMarkup(JSON.parse(detail) as CombatDetail)
        : '';
      line.classList.toggle('showing-detail', !!detail);
      const tile = el?.closest<HTMLElement>('[data-detail]');
      // An enemy's move plaque sits high on the field, so its box goes
      // beside it, clear of the buttons in the top corner.
      if (detail && tile?.closest('.intent-spots')) {
        const at = tile.getBoundingClientRect(),
          box = this.panel.getBoundingClientRect();
        this.placeBeside(line, {
          left: at.left - box.left,
          right: at.right - box.left,
          top: at.top - box.top,
          bottom: at.bottom - box.top,
        });
      } else if (detail && tile) {
        const at = tile.getBoundingClientRect(),
          box = this.panel.getBoundingClientRect(),
          shop = line.classList.contains('shop-info');
        // Your slots sit at the top, so their box hangs below them.
        const below = tile.classList.contains('carried-slot');
        this.placeTag(
          line,
          at.left + at.width / 2 - box.left,
          below ? at.bottom - box.top + 10 : at.top - box.top - 10,
          shop,
          below,
        );
      }
    };
    let press = 0;
    let pressStart = { x: 0, y: 0 };
    this.panel.addEventListener(
      'pointerover',
      (e) => {
        if (e.pointerType !== 'touch') {
          pinnedDetail = false;
          showDetail(e.target as HTMLElement);
        }
      },
      options,
    );
    this.panel.addEventListener(
      'focusin',
      (e) => showDetail(e.target as HTMLElement),
      options,
    );
    this.panel.addEventListener(
      'focusout',
      (e) => {
        if ((e.target as HTMLElement).closest('[data-float-detail]'))
          this.floatDetail(null);
      },
      options,
    );
    this.panel.addEventListener(
      'pointerout',
      (e) => {
        if (e.pointerType === 'touch' || pinnedDetail) return;
        if (
          !(e.relatedTarget as HTMLElement | null)?.closest?.('[data-detail]')
        )
          showDetail(null);
      },
      options,
    );
    this.panel.addEventListener(
      'pointerdown',
      (e) => {
        if (e.pointerType === 'touch') {
          this.suppressClick = false;
          pinnedDetail = false;
          showDetail(null);
        }
        const el = (e.target as HTMLElement).closest<HTMLElement>(
          '[data-detail]',
        );
        if (e.pointerType !== 'touch' || !el) return;
        pressStart = { x: e.clientX, y: e.clientY };
        press = window.setTimeout(() => {
          showDetail(el);
          pinnedDetail = true;
          this.suppressClick = true;
          if (this.session.battle) this.dismissCombatHelp();
        }, 450);
      },
      options,
    );
    this.panel.addEventListener(
      'pointermove',
      (e) => {
        if (
          e.pointerType === 'touch' &&
          Math.hypot(e.clientX - pressStart.x, e.clientY - pressStart.y) > 10
        )
          window.clearTimeout(press);
      },
      options,
    );
    for (const type of ['pointerup', 'pointercancel', 'pointerleave'])
      this.panel.addEventListener(
        type,
        () => window.clearTimeout(press),
        options,
      );
    this.panel.addEventListener(
      'click',
      (e) => {
        if (this.suppressClick) {
          this.suppressClick = false;
          return;
        }
        const b = (e.target as HTMLElement).closest<HTMLButtonElement>(
          'button',
        );
        // Any click outside an open options menu dismisses it.
        if (
          this.optionsOpen &&
          !b &&
          !(e.target as HTMLElement).closest('.options')
        ) {
          this.optionsOpen = false;
          this.render();
          return;
        }
        // A dimmed shop tile or supper order still answers: its refusal
        // says why (rule 13).
        if (
          b &&
          !b.disabled &&
          (b.getAttribute('aria-disabled') !== 'true' ||
            b.dataset.command === 'buy-item' ||
            b.dataset.command === 'watch-supper')
        )
          this.command(
            b.dataset.command!,
            b.dataset.value,
            Number(b.dataset.token),
          );
      },
      options,
    );
    // Pointing at an enemy, on the field or at its card, shows its name
    // over its head and names its next move in the detail line: the words
    // the badges leave out, on demand.
    const point = (id: string | null) => {
      if (id === this.hovered) return;
      this.hovered = id;
      this.game.canvas.style.cursor = id ? 'pointer' : '';
      this.draw();
      this.describeHovered();
    };
    this.input.on('pointermove', (p: Phaser.Input.Pointer) =>
      point(this.enemyAt(p.x, p.y)?.id ?? null),
    );
    this.panel.addEventListener(
      'pointerover',
      (event) => {
        const card = (event.target as Element).closest<HTMLElement>(
          '.target-button',
        );
        if (card && event.pointerType !== 'touch')
          point(card.dataset.value ?? null);
      },
      options,
    );
    this.panel.addEventListener(
      'pointerout',
      (event) => {
        const card = (event.target as Element).closest('.target-button');
        if (card && !card.contains(event.relatedTarget as Node)) point(null);
      },
      options,
    );
    gearDrag(
      this.panel,
      (from, to) => {
        this.gearDropped = true;
        if (to === 'sell') this.command('gear-sell', from.id);
        else if (to === 'bag') this.command('gear-off', itemKind(from.id));
        else this.command('gear-wear', from.id);
        this.gearDropped = false;
      },
      abort.signal,
    );
    bottleDrag(
      this.panel,
      (from, to) => {
        if ('type' in from) {
          if (to !== 'table')
            this.command('carry-potion', `${from.type}:${to}`);
        } else if (to === 'table')
          this.command('uncarry-potion', String(from.slot));
        else if (this.menu === 'shop') this.command('swap-slots');
        else if (!this.paused && swapPotionSlots(this.session)) {
          // The HUD's bottles, or the Equipment menu's.
          this.play('ui-click');
          this.render();
        }
      },
      abort.signal,
    );
    this.input.on('pointerdown', (p: Phaser.Input.Pointer, over: unknown[]) => {
      if (over.length) return; // tapped the interact button, not the floor
      if (this.optionsOpen) {
        this.optionsOpen = false;
        this.render();
        return;
      }
      // In a fight, clicking an enemy (anywhere from its badge to its Life
      // bar) makes it the target.
      const fight = this.session.battle;
      if (fight && !this.paused && fight.turn === 'player') {
        const aimed = this.enemyAt(p.x, p.y);
        if (aimed) this.command('target', aimed.id);
        return;
      }
      if (
        !this.paused &&
        !this.menu &&
        !this.session.battle &&
        !this.celebrating &&
        this.session.player.classId
      ) {
        // Clicking an object walks to where it is used, not onto it.
        const o = roomObjects(this.session.world.room, this.session.world).find(
          (i) => Math.hypot(p.x - i.x, p.y - i.y) < 90,
        );
        this.target = o ? standSpot(o) : { x: p.x, y: p.y };
        // Marked where the walk will actually end: inside the walkable floor.
        const room = this.session.world.room;
        showWalkMarker(
          this,
          Phaser.Math.Clamp(this.target.x, roomBounds.left, roomBounds.right),
          Phaser.Math.Clamp(
            this.target.y,
            roomArt[room]?.walkTop ?? roomBounds.top,
            roomBounds.bottom,
          ),
        );
        this.dismissWalkHint();
      }
    });
    this.events.once('shutdown', () => abort.abort());
    this.events.once('destroy', () => abort.abort());
    this.render();
  }
  private dismissWalkHint() {
    if (!this.walkHint) return;
    this.walkHint = false;
    this.render();
  }
  private stopMovement() {
    this.target = null;
    this.pending = null;
    this.keys.clear();
  }
  private play(
    name: SoundName,
    options?: { volume?: number; detune?: number },
  ) {
    this.soundPlayed = true;
    this.sfx.play(name, options);
  }
  /**
   * Runs a command. Outside combat, a button that made no other sound
   * clicks, and an action that did not happen sounds refused.
   */
  private command(command: string, value?: string, token?: number) {
    if (command === 'dismiss-combat-help') {
      this.dismissCombatHelp();
      return;
    }
    const outer = this.commandDepth++ === 0;
    if (outer) this.soundPlayed = false;
    const inBattle = !!this.session.battle;
    try {
      this.handleCommand(command, value, token);
    } finally {
      this.commandDepth--;
    }
    if (!outer) return;
    // Walking over to a service first: a click now, its own sound on arrival.
    const walking = !!this.pending;
    const refused =
      !this.soundPlayed &&
      !inBattle &&
      !this.session.battle &&
      ACTIONS.has(command) &&
      !walking;
    if (
      !this.soundPlayed &&
      !inBattle &&
      !this.session.battle &&
      !QUIET.has(command)
    )
      this.play(refused ? 'ui-denied' : 'ui-click');
    // The control that was used shakes when refused and glows when it worked.
    const control = visible(
      value === undefined
        ? `[data-command="${command}"]`
        : `[data-command="${command}"][data-value="${value}"]`,
    );
    if (refused) {
      this.fx.shake(control);
      if (/gold/i.test(this.notice))
        this.fx.glow(visible('.gold-counter', '.service-wallet'), 'deny');
    } else if (ACTIONS.has(command) && !walking && !inBattle)
      this.fx.glow(control, 'gain');
    this.soundPlayed = false;
  }
  /**
   * A blow landing on screen: a buzz when the player is hit, a quick push in
   * toward a critical hit, slow motion on the blow that wins the fight.
   */
  private landed(landed: Landed) {
    if (landed.targetId === 'player' && landed.amount > 0)
      buzz(landed.amount >= HEAVY_HIT ? 70 : 35);
    if (landed.final) {
      buzz([30, 50, 90]);
      if (!reducedMotion()) this.slowMotion = 600;
    }
    // A gunshot finding the player: the field darkens for a moment and the
    // blow lands in slow motion.
    if (landed.gunshot) {
      buzz([60, 40, 110]);
      if (!reducedMotion()) {
        this.slowMotion = Math.max(this.slowMotion, 520);
        this.fx.darken(document.querySelector('#game'));
      }
    }
    // A heavy overhead blow on the player: a short slowed beat as it lands.
    if (landed.heavyBlow && !reducedMotion())
      this.slowMotion = Math.max(this.slowMotion, 320);
    // A shield smashed by a shield-breaking move: a moment held in slow motion.
    if (landed.shieldBreak) {
      buzz([40, 30, 70]);
      if (!reducedMotion()) this.slowMotion = Math.max(this.slowMotion, 380);
    }
    const still =
      reducedMotion() ||
      document.documentElement.dataset.screenShake === 'false';
    const at = this.characters.where(landed.targetId);
    if (!landed.crit || landed.amount <= 0 || still || !at) return;
    buzz(25);
    // The whole stage, HUD included, so markers over fighters stay on them.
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
  /** Saves the settings and applies them at once. */
  private applySettings(next: Preferences) {
    try {
      savePreferences(storage, next);
    } catch {
      /* Settings still apply for this session. */
    }
    const wasIn = language();
    applyPreferences(next);
    // A new language redraws everything already on screen.
    if (language() !== wasIn) this.render();
    this.audio.setPreferences(next);
    this.sfx.volume = next.soundEffects;
    this.music.setVolume(next.music);
    this.combatSpeed = next.fastCombat ? 2 : 1;
    this.uiSize = UI_SIZES[next.uiSize];
    this.resizeUi();
    this.audio.unlock();
  }
  private handleCommand(command: string, value?: string, token?: number) {
    // A gift on screen takes only its own two answers.
    if (this.gift) {
      if (command !== 'gift-continue' && command !== 'gift-equip') return;
      const id = this.gift,
        from = this.panel
          .querySelector('.gift-art .ui-sprite')
          ?.getBoundingClientRect();
      this.gifts.shift();
      // The next gift or the level-up follows at once.
      const more = this.celebrating;
      if (command === 'gift-equip' && equip(this.session, id))
        this.characters.gesture('purchase');
      // Kept for later: it goes to the bag, behind the menu button.
      else if (from && !more)
        this.effects.push(() =>
          this.fx.fly(
            `<span class="fx-gift">${itemIcon(id)}</span>`,
            { x: from.left + from.width / 2, y: from.top + from.height / 2 },
            this.panel.querySelector('.options-toggle'),
            0,
            // The menu button, where the bag is, swells as it catches it.
            () =>
              this.fx.bump(
                this.panel.querySelector<HTMLElement>('.options-toggle'),
              ),
          ),
        );
      this.stopMovement();
      this.render();
      if (!more)
        this.panel
          .querySelector<HTMLButtonElement>('.options-toggle')
          ?.focus({ preventScroll: true });
      return;
    }
    // Nobody acts while a boss's name is still on the field.
    if (command === 'use' && this.bossBeat > 0 && this.session.battle) {
      this.soundPlayed = true;
      return;
    }
    if (command === 'use' && value === 'attack')
      this.hints?.done('first-fight');
    if (command === 'use' && value?.startsWith('potion'))
      this.hints?.done('potion');
    if (command === 'skills') this.hints?.done('skill-point');
    if (this.session.levelUp) {
      if (!['level-up-continue', 'level-up-skills'].includes(command)) return;
      this.session.levelUp = null;
      this.session.encounterResult = null;
      this.paused = false;
      this.stopMovement();
      this.menu = command === 'level-up-skills' ? 'skills' : null;
      this.focusMenu = !!this.menu;
      this.render();
      if (!this.menu)
        this.panel
          .querySelector<HTMLButtonElement>('.options-toggle')
          ?.focus({ preventScroll: true });
      return;
    }
    if (command === 'options') {
      this.optionsOpen = !this.optionsOpen;
      this.render();
      return;
    }
    this.optionsOpen = false;
    if (command === 'settings') {
      this.stopMovement();
      this.settings.open();
      this.render();
      return;
    }
    if (command === 'audio-toggle') {
      const preferences = loadPreferences(storage);
      const volume = this.audio.enabled ? 0 : 0.8;
      const next = { ...preferences, music: volume, soundEffects: volume };
      try {
        savePreferences(storage, next);
      } catch {
        /* Keep the current session usable. */
      }
      this.audio.setPreferences(next);
      this.sfx.volume = next.soundEffects;
      this.music.setVolume(next.music);
      this.audio.unlock();
      this.render();
      return;
    }
    if (command === 'dismiss-rewards') {
      this.session.encounterResult = null;
      this.render();
      return;
    }
    if (command === 'fast-combat') {
      this.combatSpeed = this.combatSpeed === 2 ? 1 : 2;
      try {
        savePreferences(storage, {
          ...loadPreferences(storage),
          fastCombat: this.combatSpeed === 2,
        });
      } catch {
        // Preferences are a convenience; the toggle still applies this session.
      }
      this.render();
      return;
    }
    if (command === 'close-card') {
      this.interacting = null;
      this.render();
      return;
    }
    // Resume is the same toggle, shown with a play icon.
    if (command === 'pause' || command === 'resume') {
      this.paused = !this.paused;
      this.stopMovement();
      this.render();
      return;
    }
    if (this.paused) return;
    if (
      command === 'inspect-food' &&
      this.menu === 'food' &&
      value &&
      Object.hasOwn(foods, value)
    ) {
      this.foodSelected = value as FoodId;
      this.render();
      return;
    }
    if (this.menu === 'shop' && this.shopCommand(command, value)) {
      this.render();
      this.flyBottle();
      return;
    }
    const services = [
      'rest',
      'shop',
      'food',
      'vendor',
      'library',
      'field-notes',
      'delivery',
      'dialogue',
      'encounters',
      'respec-preview',
    ];
    // Whoever the player stands beside serves them; with nobody in reach
    // who offers this, the first in the room who does.
    const beside = [this.interacting, this.nearby].find((o) =>
        o?.actions.includes(command),
      ),
      spot = beside
        ? standSpot(beside)
        : serviceSpot(this.session.world.room, command, this.session.world);
    if (
      !this.session.battle &&
      !this.menu &&
      services.includes(command) &&
      Math.hypot(
        this.session.position.x - spot.x,
        this.session.position.y - spot.y,
      ) > 150
    ) {
      this.pending = { command, value, spot };
      this.target = spot;
      this.render();
      return;
    }
    this.stopMovement();
    const s = this.session,
      p = s.player;
    if (command === 'interact') {
      this.interact();
      return;
    }
    // The Rift stairway: walk up it, or say why it is sealed.
    if (command === 'climb') {
      const reason = travelReason(s, 'rift');
      if (reason) {
        this.notice = reason;
        this.play('ui-denied');
        this.render();
      } else {
        this.target = doorways.up;
        this.play('ui-click');
      }
      return;
    }
    if (
      command === 'preview-class' &&
      !p.classId &&
      value &&
      value in classes
    ) {
      this.previewClass = value as ClassId;
      this.play(CLASS_SOUNDS[this.previewClass]);
      if (!previewClassInPlace(this.panel, this.previewClass)) this.render();
      this.panel
        .querySelector<HTMLButtonElement>(
          `[data-command="preview-class"][data-value="${value}"]`,
        )
        ?.focus({ preventScroll: true });
      return;
    }
    if (
      command === 'class' &&
      !p.classId &&
      !s.battle &&
      value === this.previewClass &&
      value
    ) {
      selectClass(p, value as ClassId);
      this.walkHint = true;
    }
    if (command === 'fight' && beginBattle(s, value || 'practice')) {
      this.menu = null;
      this.enemyWait = 800;
      this.notice = '';
      // A boss enters with its name across the field; the fight waits.
      const boss = bossOf(encounters[s.battle!.encounterId]);
      if (boss) {
        this.bossBeat = BOSS_BEAT_MS;
        this.enemyWait += BOSS_BEAT_MS;
        this.effects.push(() =>
          this.fx.bossBanner(
            document.querySelector('#game'),
            t('boss.label'),
            boss.name,
          ),
        );
      }
    }
    if (
      command === 'retry' &&
      !this.characters.settling() &&
      dispatchCombatCommand(s, { type: 'retry-prepared', token: Number(value) })
    ) {
      this.enemyWait = 800;
      this.fightAge = 0;
      this.slowMotion = 0;
      this.notice = '';
      this.optionsOpen = false;
      this.characters.sync(s);
    }
    if (
      command === 'target' &&
      s.battle?.turn === 'player' &&
      s.battle.enemies.some((e) => e.id === value && e.life > 0)
    )
      s.battle.selectedTarget = value!;
    if (
      command === 'use' &&
      s.battle &&
      !this.characters.settling() &&
      dispatchCombatCommand(
        s,
        {
          type: 'use-action',
          actionId: value as CombatAction,
          token: token!,
          targetId: s.battle.selectedTarget,
        },
        Math.random,
      )
    )
      this.enemyWait = 800;
    // Collect all pending rewards before saving; training progress is saved too.
    const won =
      command === 'return' &&
      s.battle?.turn === 'victory' &&
      !encounters[s.battle.encounterId].training;
    const earnedXP = s.battle?.earned.xp ?? 0;
    if (command === 'return' && this.characters.settling()) return;
    if (command === 'return' && returnToRoom(s)) {
      this.enemyWait = 800;
      this.menu = null;
      this.interacting = null;
      this.characters.sync(s);
      this.audio.setPhase('peace');
      this.audio.returnCue(won);
      const main = this.panel.parentElement!;
      main.classList.remove('returning-to-room');
      // Restart the short reveal without holding up input or the reward popup.
      void main.offsetWidth;
      main.classList.add('returning-to-room');
      window.clearTimeout(this.returnTimer);
      this.returnTimer = window.setTimeout(
        () => main.classList.remove('returning-to-room'),
        450,
      );
      if ((won || earnedXP > 0) && save(storage, s, 'auto') === t('save.auto'))
        this.notice = t('save.auto');
      // Equipment won in the fight is celebrated first, one piece at a time.
      if (won) this.gifts.push(...(s.encounterResult?.items ?? []));
    }
    if (!s.battle) {
      if (command === 'travel' && travel(s, value as RoomId)) {
        s.encounterResult = null;
        this.menu = null;
        this.notice = rooms[s.world.room].landmark;
      }
      if (command === 'delivery') {
        const done = delivery(s);
        if (done) this.characters.gesture('salute');
        else this.play('ui-denied');
        this.notice = done
          ? s.world.delivery
            ? `Parcel taken. The Library pays ${DELIVERY_PAY} gold for it.`
            : `Parcel delivered. +${DELIVERY_PAY} gold.`
          : 'Nothing to deliver here.';
      }
      if (command === 'buy-item' && value && isItem(value)) {
        // A buy lands in the bag beside the stock; the slot says enough.
        // The seller the shop shows: the one picked, else the room's first.
        const seller = sellerHere(s, this.seller)?.id ?? null,
          why = buyReason(s, seller, value),
          from = this.itemRect(`.item-tile[data-value="${value}"]`);
        if (buyItem(s, seller, value)) {
          this.characters.gesture('purchase');
          this.flyGear(value, from, `.gear-bag [data-gear-item="${value}"]`);
        } else this.showReason(`.item-tile[data-value="${value}"]`);
        this.notice = why === 'Owned' ? 'You already own it.' : (why ?? '');
      }
      if (command === 'rest') {
        const restored = rest(s);
        if (restored) {
          this.characters.gesture('rest');
          this.play('recover');
        }
        this.notice = restored ? s.log.at(-1)! : (restReason(s) ?? '');
      }
      if (command === 'watch-supper') this.runWatch();
      if (command === 'eat' && value && eat(s, value as FoodId)) {
        this.characters.gesture('purchase');
        this.play('eat');
        // The bars that rose glow; their numbers need no repeating here.
        this.notice = '';
      }
      if (
        [
          'equipment',
          'skills',
          'shop',
          'food',
          'progression',
          'encounters',
          'vendor',
          'library',
          'field-notes',
          'map',
          'journal',
          'dialogue',
        ].includes(command)
      ) {
        const menu = command as Menu;
        this.menu = this.menu === menu ? null : menu;
        // The seller the player stands by, else the room's first.
        if (command === 'vendor')
          this.seller =
            sellerHere(
              s,
              [this.interacting, this.nearby].find((o) =>
                o?.actions.includes('vendor'),
              )?.id,
            )?.id ?? null;
        this.focusMenu = !!this.menu;
        this.respecOpen = false;
        this.notice = '';
        // Greeting whoever tends this room as the conversation opens.
        if (this.menu === 'dialogue') this.characters.gesture('salute');
        // Whoever the player stands beside speaks; with nobody who has
        // anything to say, no conversation opens.
        if (command === 'dialogue') {
          const here = roomObjects(s.world.room, s.world),
            who =
              [this.interacting, this.nearby].find((o) => o && talks[o.id]) ??
              here.find((o) => o.actions.includes('dialogue') && talks[o.id]);
          this.talk = null;
          if (this.menu && who) {
            // Some speakers say something else once they have been heard.
            const counts = this.talkedTo.get(s) ?? new Map<string, number>(),
              times = counts.get(who.id) ?? 0;
            this.talkedTo.set(s, counts.set(who.id, times + 1));
            this.talk = beginTalk(
              who.id,
              talks[who.id](s.world, {
                level: s.player.level,
                potions: s.player.potionSlots.filter(Boolean).length,
                heard: times,
                gold: s.player.gold,
              }),
            );
          }
          if (!this.talk) this.menu = null;
        }
      }
      // A click anywhere brings the next line; the last one ends the talk.
      if (
        command === 'dialogue-next' &&
        this.menu === 'dialogue' &&
        this.talk
      ) {
        const said = this.talk.talk,
          typing = this.talkTyping;
        if (performance.now() < typing.from + typing.ms) {
          // Still typing: this click shows the rest of the line at once, and
          // the next one moves on.
          typing.ms = 0;
        } else {
          this.talk = advanceTalk(this.talk);
          if (!this.talk) this.menu = null;
          this.focusMenu = !!this.talk;
          // What the speaker did as they finished (took a letter, paid).
          if (!this.talk && said.effect === 'errand') this.runErrand();
          else if (!this.talk && said.effect === 'gift') this.runGift();
          else if (!this.talk && said.effect === 'watch') this.runWatch();
          else if (!this.talk && said.effect) {
            this.command(said.effect);
            return;
          }
        }
      }
      // A choice may lead to an answer and may run a command of its own.
      if (
        command === 'dialogue-choose' &&
        this.menu === 'dialogue' &&
        this.talk
      ) {
        const { next, effect } = chooseTalk(this.talk, Number(value));
        this.talk = next;
        if (!next) this.menu = null;
        this.focusMenu = !!next;
        // An errand changes hands while the speaker goes on talking; any
        // other effect opens a screen in place of the conversation.
        if (effect === 'errand') this.runErrand();
        else if (effect === 'tea') this.runTea();
        else if (effect === 'watch') this.runWatch();
        else if (effect) {
          this.menu = null;
          this.command(effect);
          return;
        }
      }
      if (command === 'tree-select') this.treeSelected = value ?? null;
      if (command === 'tree-allocate' && value) {
        this.treeSelected = value;
        const reason = treeNodeReason(p, value);
        this.notice = allocateNode(p, value)
          ? 'Tree node allocated.'
          : (reason ?? 'Cannot allocate this node.');
      }
      if (command === 'gear-wear' && value && isItem(value)) {
        const why = wearReason(p, value),
          kind = itemKind(value),
          old = p[kind],
          from = this.itemRect(`.gear-bag [data-gear-item="${value}"]`),
          slot = this.itemRect(`[data-gear-slot="${kind}"]`);
        if (!equip(s, value)) {
          this.play('ui-denied');
          this.showReason(`.gear-bag [data-gear-item="${value}"]`, true);
        } else {
          // It goes to its slot; what it replaces takes its place in the bag.
          this.flyGear(value, from, `[data-gear-slot="${kind}"]`);
          if (old)
            this.flyGear(old, slot, `.gear-bag [data-gear-item="${old}"]`);
        }
        this.notice = why ?? '';
      }
      if (command === 'gear-off' && value) {
        const full = bagFull(p),
          id = p[value as ItemKind],
          from = this.itemRect(`[data-gear-slot="${value}"]`);
        if (!takeOff(p, value as ItemKind)) this.play('ui-denied');
        else if (id)
          this.flyGear(id, from, `.gear-bag [data-gear-item="${id}"]`);
        this.notice = full ? 'Your bag is full' : '';
      }
      if (command === 'gear-sell-mode') {
        this.sellMode = !this.sellMode;
        this.selling = null;
      }
      if (command === 'gear-sell' && value && isItem(value)) {
        const why = sellReason(p, value);
        if (why) {
          this.play('ui-denied');
          this.notice = why;
        } else this.selling = value;
      }
      if (command === 'gear-sell-cancel') this.selling = null;
      if (command === 'gear-sell-confirm' && value && isItem(value)) {
        const from = this.itemRect(`[data-gear-item="${value}"]`),
          gold = p.gold;
        if (sellItem(p, value)) {
          this.characters.gesture('purchase');
          // Into the coin slot, then the gold counts up as it lands; until
          // then the counters keep showing what it was.
          this.effects.push(() => this.countGold(gold, gold));
          this.flyGear(value, from, '[data-gear-sell]', () =>
            this.countGold(gold, p.gold),
          );
        }
        this.selling = null;
        this.sellMode = false;
        this.notice = '';
      }
      if (command === 'respec-preview' && s.world.room === 'upstairs')
        this.respecOpen = !this.respecOpen;
      if (
        command === 'respec-confirm' &&
        s.world.room === 'upstairs' &&
        respec(p)
      ) {
        this.notice = 'Your points are back to spend.';
        this.respecOpen = false;
      }
      if (command === 'save') {
        this.notice = sandboxed ? t('save.jumpLink') : save(storage, s);
        this.play(this.notice === t('save.manual') ? 'save' : 'ui-denied');
      }
      if (command === 'load') {
        const slot: SaveSlot = value === 'auto' ? 'auto' : 'manual';
        const r = load(storage, slot);
        if (r.ok) {
          this.session = r.session;
          this.menu = null;
          this.notice = slot === 'auto' ? 'Autosave loaded.' : r.session.log[0];
        } else this.notice = r.message;
      }
    }
    this.render();
  }
  update(time: number, delta: number) {
    this.music.update(delta);
    this.gamepad.poll(time);
    this.hints.follow();
    if (this.music.ready) this.audio.rest();
    if (this.paused) return;
    // Only the plaque's fade needs the field redrawn between events.
    if (this.session.battle) {
      const before = this.titleAlpha();
      this.fightAge += delta;
      if (this.bossBeat > 0) this.bossBeat -= delta;
      if (this.titleAlpha() !== before) this.draw();
    } else if (this.fightAge) {
      this.fightAge = 0;
      this.hovered = null;
      this.game.canvas.style.cursor = '';
    }
    this.atmosphere.update(this.session, delta);
    this.characters.sync(this.session);
    // The final blow of a fight plays at a third of the speed for a moment.
    let step = delta;
    if (this.slowMotion > 0) {
      this.slowMotion -= delta;
      step = delta / 3;
    }
    for (let i = 0; i < this.combatSpeed; i++) this.characters.tick(step);
    // Readouts follow the animation, so a landing blow refreshes the panel.
    const settling = !!this.session.battle && this.characters.settling();
    if (settling !== this.settling) {
      this.settling = settling;
      this.render();
    }
    if (
      this.session.battle &&
      ['enemy', 'shadow'].includes(this.session.battle.turn)
    ) {
      this.enemyWait -= frameSeconds(delta) * 1000 * this.combatSpeed;
      // Let the last blow land before the next fighter starts; it need not
      // wait for the one before to recover and walk home.
      if (this.enemyWait <= 0 && !this.characters.engaged()) {
        dispatchCombatCommand(this.session, {
          type: 'resolve-npc-turn',
          token: this.session.battle.token,
        });
        this.enemyWait = 800;
        this.render();
      }
      return;
    }
    if (
      this.session.battle ||
      this.celebrating ||
      this.menu ||
      this.settings.isOpen ||
      !this.session.player.classId
    )
      return;
    const x =
        Number(this.keys.has('d') || this.keys.has('ArrowRight')) -
        Number(this.keys.has('a') || this.keys.has('ArrowLeft')),
      y =
        Number(this.keys.has('s') || this.keys.has('ArrowDown')) -
        Number(this.keys.has('w') || this.keys.has('ArrowUp')),
      p = this.session.position,
      t = x || y ? { x: p.x + x * 100, y: p.y + y * 100 } : this.target;
    if (t) {
      const room = this.session.world.room,
        from = { x: p.x, y: p.y };
      move(this.session, t.x, t.y, delta / 1000);
      // A soft step every stride, varied in pitch so it never sounds looped.
      const to = this.session.position;
      this.stride += Math.hypot(to.x - from.x, to.y - from.y);
      if (this.stride >= STRIDE) {
        this.stride %= STRIDE;
        this.play('step-wood', {
          volume: 0.35,
          detune: Phaser.Math.Between(-150, 150),
        });
        this.atmosphere.puff(to.x, to.y);
      }
      if (this.session.world.room !== room) {
        this.stopMovement();
        this.notice = rooms[this.session.world.room].landmark;
        this.render();
        return;
      }
      this.draw();
      this.syncDoorwayHints();
      this.pointHints();
      const near = nearestInteractable(
        this.session.world.room,
        this.session.position,
        this.session.world,
      );
      if (near !== this.nearby) {
        this.interacting = null;
        this.render();
      }
      const pending = this.pending;
      const spot = pending?.spot;
      if (pending && spot && Math.hypot(p.x - spot.x, p.y - spot.y) <= 150) {
        this.pending = null;
        this.command(pending.command, pending.value);
        return;
      }
      if (
        Math.hypot(
          t.x - this.session.position.x,
          t.y - this.session.position.y,
        ) < 3
      )
        this.target = null;
    }
  }
  /** Opens the nearby object's card and focuses its first action. */
  /** The next step of the Gate Guard's errand, and what the player is told. */
  private runErrand() {
    const s = this.session;
    if (!errand(s)) return;
    this.characters.gesture('purchase');
    this.notice =
      s.world.errand === 'carrying'
        ? 'Letter taken. The Tea Lady is in the Mentor’s Loft.'
        : s.world.errand === 'answered'
          ? 'Letter delivered. Take her answer to the Gate Guard.'
          : s.world.errand === 'done'
            ? `Answer delivered. +${ERRAND_REWARD} gold.`
            : s.world.errand === 'flask'
              ? 'Flask taken. It is for the Gate Guard.'
              : 'Flask delivered. The Tea Lady’s tea is free for you now.';
  }
  /** The Resting Swordsman's sword changes hands. */
  private runGift() {
    if (!swordGift(this.session)) return;
    this.characters.gesture('purchase');
    this.play('skill-learn');
    this.notice = '';
    this.gifts.push(SWORDSMAN_GIFT);
    this.stopMovement();
  }
  /**
   * The next step of the Temple Guards' supper and bets (core/world.ts
   * `watch`), and what the player is told.
   */
  private runWatch() {
    const s = this.session;
    if (!watch(s)) {
      this.play('ui-denied');
      // Ordering supper the player cannot pay for: say what is missing.
      if (s.world.watch === 'hungry' && s.player.gold < SUPPER_PRICE)
        this.notice = needsGold(s.player, SUPPER_PRICE);
      return;
    }
    const told: Record<Watch, string> = {
      none: '',
      hungry: 'Supper wanted. The Food Seller is in the Provision Hall.',
      supper: 'Supper bought. Take it to the Temple Guards.',
      fed: `Supper delivered. +${SUPPER_PRICE + SUPPER_TIP} gold.`,
      bet1: 'Bet taken. Ask the Keeper at the Entry.',
      known1: 'Answer heard. Tell the Temple Guards.',
      even1: 'Bet settled.',
      bet2: 'Bet taken. Ask the Tea Lady in the Mentor’s Loft.',
      known2: 'Answer heard. Tell the Temple Guards.',
      even2: 'Bet settled.',
      bet3: 'Bet taken. Ask the Mentor in his loft.',
      known3: 'Answer heard. Tell the Temple Guards.',
      settled: `The guards’ pot is yours. +${WATCH_POT} gold.`,
    };
    const at = s.world.watch;
    this.characters.gesture('purchase');
    this.play(
      at === 'supper' || at === 'fed' || at === 'settled'
        ? 'coins'
        : 'ui-click',
    );
    this.notice = told[at];
  }
  /** A cup of the Tea Lady's tea, and what the player is told. */
  private runTea() {
    if (!tea(this.session)) {
      this.play('ui-denied');
      return;
    }
    this.characters.gesture('purchase');
    this.notice = `Tea drunk. +${TEA_BONUS} Life and +${TEA_BONUS} Qi at the start of your next fight.`;
  }
  private interact() {
    this.hints.done('interact');
    if (
      !this.nearby ||
      this.paused ||
      this.menu ||
      this.session.battle ||
      this.celebrating
    )
      return;
    // A single-action object just does it; the card is for choices.
    if (this.nearby.actions.length === 1) {
      this.stopMovement();
      this.command(this.nearby.actions[0]);
      return;
    }
    this.interacting = this.nearby;
    this.stopMovement();
    this.render();
    this.panel
      .querySelector<HTMLButtonElement>(
        '.interact-actions button:not([disabled])',
      )
      ?.focus({ preventScroll: true });
  }
  /** Sounds for what changed since the last render. */
  private listen() {
    const s = this.session,
      p = s.player;
    const now: Heard = {
      session: s,
      room: s.world.room,
      battle: !!s.battle,
      level: p.level,
      gold: p.gold,
      charges: p.bottles.reduce((n, b) => n + b.charges, 0),
      points: p.tree.allocated.length,
      life: p.life,
      mana: p.mana,
      energy: Math.floor(p.energy),
      menu: this.menu,
      card: this.interacting,
      options: this.optionsOpen,
    };
    const was = this.heard;
    this.heard = now;
    this.fresh = {
      menu: !!now.menu && now.menu !== was?.menu,
      options: now.options && !was?.options,
      card: !!now.card && now.card !== was?.card,
      notice: false,
    };
    // Nothing on the first render, a loaded save, or the class screen.
    if (!was || was.session !== s || !p.classId) return;
    if (now.battle && !was.battle) this.play('portal');
    else if (now.room !== was.room) this.play('door-slide');
    if (now.level > was.level) {
      this.play('level-up', { volume: 0.8 });
      buzz([40, 70, 60]);
    } else if (now.points > was.points) this.play('skill-learn');
    if (now.charges < was.charges) this.play('potion-drink');
    // Gold spent or earned in the rooms; a paid service plays its own sound.
    if (
      now.gold !== was.gold &&
      !now.battle &&
      !was.battle &&
      !this.soundPlayed
    )
      this.play('coins');
    this.feedback(was, now);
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
  /**
   * Glows and tokens for what changed, queued until the new panel is drawn:
   * bars and bottles that rose, gold spent or earned, rewards flying home
   * after a win, and a seal stamp on saving.
   */
  private feedback(was: Heard, now: Heard) {
    const fx = this.fx,
      queue = (effect: () => void) => this.effects.push(effect);
    const inRooms = !now.battle && !was.battle;
    // Screen changes: an ink wipe into and out of a fight, a quick dip from
    // dark between rooms with the new room's name on a passing plaque.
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
    // Back from a win: the gold and EXP earned fly into their counters.
    const result = this.session.encounterResult;
    if (was.battle && !now.battle && result?.outcome === 'victory') {
      const from = { x: innerWidth / 2, y: innerHeight * 0.4 };
      // The purse keeps its old total until the gold lands, then counts up.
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
    if (this.notice === t('save.auto') || this.notice === t('save.manual'))
      queue(() =>
        fx.stamp(visible('.gold-counter', '.service-wallet'), icon('stamp')),
      );
  }
  /**
   * The potion seller. Clicking a draught you do not own asks to buy it;
   * one you own goes into a free slot, or asks which bottle it replaces.
   * Dragging does the same straight onto a chosen slot, takes a carried
   * bottle back to the table, or swaps the two slots.
   * Returns false for commands that are not the seller's.
   */
  private shopCommand(command: string, value?: string) {
    const s = this.session,
      owned = (type: string) => s.player.bottles.some((b) => b.type === type),
      // Carry an owned draught: into `slot`, else a free slot, else ask.
      carry = (type: PotionId, slot?: number, fly = true) => {
        const target = slot ?? s.player.potionSlots.indexOf(null);
        if (target < 0) {
          this.shopPrompt = { kind: 'replace', type };
          return;
        }
        if (equipPotion(s, type, target)) {
          this.play('refill');
          this.hints.done('potion-slots');
          if (fly) this.queueFlight(type, target);
        }
        this.shopPrompt = null;
      };
    if (
      command === 'inspect-potion' &&
      value &&
      Object.hasOwn(potions, value)
    ) {
      const type = value as PotionId;
      if (owned(type)) carry(type);
      else {
        this.shopPrompt = { kind: 'buy', type };
        this.play('ui-open-popup');
      }
      return true;
    }
    if (command === 'buy' && this.shopPrompt?.kind === 'buy') {
      const { type, slot } = this.shopPrompt;
      if (buyPotion(s, type)) {
        this.characters.gesture('purchase');
        this.play('coins');
        carry(type, slot);
      } else this.play('ui-denied');
      return true;
    }
    if (command === 'replace' && this.shopPrompt?.kind === 'replace') {
      carry(this.shopPrompt.type, Number(value));
      return true;
    }
    if (command === 'carry-potion' && value) {
      // A draught dropped on a slot: `type:slot`. One not yet owned asks to
      // be bought for that slot.
      const [type, slot] = value.split(':');
      if (!Object.hasOwn(potions, type)) return true;
      if (owned(type)) carry(type as PotionId, Number(slot), false);
      else {
        this.shopPrompt = {
          kind: 'buy',
          type: type as PotionId,
          slot: Number(slot),
        };
        this.play('ui-open-popup');
      }
      return true;
    }
    if (command === 'uncarry-potion') {
      if (unequipPotion(s, Number(value))) {
        this.play('ui-click');
        this.hints.done('potion-slots');
      }
      this.shopPrompt = null;
      return true;
    }
    if (command === 'swap-slots') {
      if (swapPotionSlots(s)) {
        this.play('ui-click');
        this.hints.done('potion-slots');
      }
      this.shopPrompt = null;
      return true;
    }
    if (command === 'shop-cancel') {
      this.shopPrompt = null;
      return true;
    }
    return false;
  }
  /** A bottle to fly from the table into its slot once the shop has redrawn. */
  private flight: { type: PotionId; from: DOMRect; slot: number } | null = null;
  private queueFlight(type: PotionId, slot: number) {
    const from = this.panel
      .querySelector(`.table-bottle[data-value="${type}"] .table-object`)
      ?.getBoundingClientRect();
    if (from?.width) this.flight = { type, from, slot };
  }
  /** Flies the queued bottle from where it stood on the table into its slot. */
  private flyBottle() {
    const f = this.flight;
    this.flight = null;
    const art = f
      ? this.panel.querySelector<HTMLElement>(
          `.carried-slot[data-slot="${f.slot}"] .bottle-art`,
        )
      : null;
    const to = art?.getBoundingClientRect();
    if (!f || !art || !to?.width || reducedMotion()) return;
    // Drawn at the slot's size and place, then started from the table.
    const bottle = document.createElement('div');
    bottle.className = 'bottle-flight';
    bottle.setAttribute('aria-hidden', 'true');
    bottle.innerHTML = sprite(potionFrames[f.type], 'bottle-art');
    Object.assign(bottle.style, {
      left: `${to.left}px`,
      top: `${to.top}px`,
      width: `${to.width}px`,
      height: `${to.height}px`,
    });
    // A sprite's size is its width.
    bottle.style.setProperty('--flight-size', `${to.width}px`);
    document.body.append(bottle);
    // The slot shows its new bottle only once the flying one lands.
    art.style.setProperty('opacity', '0');
    const dx = f.from.left + f.from.width / 2 - (to.left + to.width / 2),
      dy = f.from.top + f.from.height / 2 - (to.top + to.height / 2),
      scale = f.from.width / to.width;
    bottle
      .animate(
        [
          { transform: `translate(${dx}px, ${dy}px) scale(${scale})` },
          {
            transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 60}px) scale(${(1 + scale) / 2}) rotate(-8deg)`,
            offset: 0.5,
          },
          { transform: 'translate(0, 0) scale(1)' },
        ],
        { duration: 420, easing: 'ease-in-out' },
      )
      .finished.finally(() => {
        bottle.remove();
        art.style.removeProperty('opacity');
      });
    const slot = this.panel.querySelector(
      `.carried-slot[data-slot="${f.slot}"]`,
    );
    slot?.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1)', offset: 0.75 },
        { transform: 'scale(1.12)', offset: 0.88 },
        { transform: 'scale(1)' },
      ],
      { duration: 560, easing: 'ease-out' },
    );
  }
  /**
   * After the redraw, a refused tile or slot shows its hover box (its reason
   * in red) where the player is looking; `shake` also shakes it, for refusals
   * the command's own feedback does not cover.
   */
  private showReason(selector: string, shake = false) {
    this.effects.push(() => {
      const el = this.panel.querySelector<HTMLElement>(selector);
      if (!el) return;
      if (shake) this.fx.shake(el);
      this.floatDetail(el);
    });
  }
  /** Where an item's picture is now, to fly it from after the redraw. */
  private itemRect(selector: string) {
    const el = this.panel.querySelector(selector);
    return (el?.querySelector('.ui-sprite') ?? el)?.getBoundingClientRect();
  }
  /**
   * After the redraw, flies an item's picture from `from` to the element at
   * `to` (rule 15 of gamedesign.md); a bag or equipment slot hides its own
   * picture until it lands. Dropped drags and reduced motion skip it.
   */
  private flyGear(
    id: ItemId,
    from: DOMRect | undefined,
    to: string,
    landed?: () => void,
  ) {
    if (!from?.width || this.gearDropped || reducedMotion()) {
      // Still after the redraw, so it follows anything queued before it.
      if (landed) this.effects.push(landed);
      return;
    }
    this.effects.push(() => {
      const target = this.panel.querySelector<HTMLElement>(to),
        art = target?.matches('[data-gear-item]')
          ? target.querySelector<HTMLElement>('.ui-sprite')
          : null,
        end = (art ?? target)?.getBoundingClientRect();
      if (!target || !end?.width) {
        landed?.();
        return;
      }
      // Into a slot it lands at the slot's picture size; into the coin
      // slot it shrinks away.
      const into = art ? end : from,
        size = art ? end.width : from.width,
        flight = document.createElement('div');
      flight.className = 'gear-flight';
      flight.setAttribute('aria-hidden', 'true');
      flight.innerHTML = sprite(itemFrame(id), 'item-icon');
      flight.style.setProperty('--flight-size', `${size}px`);
      Object.assign(flight.style, {
        left: `${into.left}px`,
        top: `${into.top}px`,
        width: `${size}px`,
        height: `${size}px`,
      });
      document.body.append(flight);
      art?.style.setProperty('opacity', '0');
      const cx = (r: DOMRect) => r.left + r.width / 2,
        cy = (r: DOMRect) => r.top + r.height / 2,
        dx = cx(from) - cx(into),
        dy = cy(from) - cy(into),
        ex = cx(end) - cx(into),
        ey = cy(end) - cy(into),
        start = from.width / size;
      flight
        .animate(
          [
            { transform: `translate(${dx}px, ${dy}px) scale(${start})` },
            {
              transform: `translate(${(dx + ex) / 2}px, ${(dy + ey) / 2 - 50}px) scale(${art ? (1 + start) / 2 : 0.8}) rotate(-8deg)`,
              offset: 0.5,
            },
            art
              ? { transform: 'translate(0, 0) scale(1)' }
              : {
                  transform: `translate(${ex}px, ${ey}px) scale(0.2)`,
                  opacity: 0.2,
                },
          ],
          { duration: 380, easing: 'ease-in-out' },
        )
        .finished.finally(() => {
          flight.remove();
          art?.style.removeProperty('opacity');
          target.animate(
            [
              { transform: 'scale(1)' },
              { transform: 'scale(1.12)', offset: 0.4 },
              { transform: 'scale(1)' },
            ],
            { duration: 220, easing: 'ease-out' },
          );
          landed?.();
        });
    });
  }
  /** Gold counts up from `from` to `to` on the counters that show it. */
  private countGold(from: number, to: number) {
    const counters = [
      ...document.querySelectorAll<HTMLElement>(
        '.gear-shop-head .shop-wallet, .world-tools .gold-counter',
      ),
    ];
    // The amount is the counter's text that is a number.
    const numbers = counters
      .map((c) => {
        const walker = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode())
          if (/\d/.test(n.textContent ?? '')) return n;
        return null;
      })
      .filter((n): n is Node => !!n);
    const show = (amount: number) => {
      for (const n of numbers)
        if (n.isConnected)
          n.textContent = (n.textContent ?? '').replace(
            /\d[\d,]*/,
            String(amount),
          );
    };
    show(from);
    if (to <= from || reducedMotion()) {
      show(to);
      return;
    }
    const began = performance.now(),
      ms = 450;
    const tick = (now: number) => {
      const t = Math.min(1, (now - began) / ms);
      show(Math.round(from + (to - from) * t));
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  private render() {
    if (this.menu !== 'shop') this.shopPrompt = null;
    if (this.menu !== 'vendor') {
      this.sellMode = false;
      this.selling = null;
    }
    // A redraw replaces the hovered tile; its box goes until the next hover.
    this.floatInfo?.classList.remove('showing-detail');
    this.listen();
    this.audio.setPhase(
      this.paused || !this.session.player.classId
        ? 'quiet'
        : this.session.battle
          ? 'combat'
          : 'peace',
    );
    // The temple theme also plays on the class screen; a pause lowers it.
    this.music.play(this.session.battle ? 'combat' : 'temple');
    this.music.duck(this.paused);
    // Keep the native modal and its focus intact during notice/animation updates.
    const open = this.panel.querySelector<HTMLDialogElement>(
      '.level-up-dialog[open]',
    );
    // Only while it is still the one due: gifts come one by one, then the
    // level-up.
    if (open && this.celebrating && (open.dataset.gift ?? null) === this.gift) {
      this.draw();
      return;
    }
    const s = this.session,
      p = s.player,
      b = s.battle;
    const focus = document.activeElement as HTMLButtonElement | null;
    const focused = focus?.dataset.command
      ? { command: focus.dataset.command, value: focus.dataset.value }
      : null;
    const wasSelecting = document.body.classList.contains('choosing-class');
    const wasInCombat = document.body.classList.contains('in-combat');
    const selecting = !p.classId;
    document.body.classList.toggle('in-overworld', !b && !selecting);
    document.body.classList.toggle('in-combat', !!b);
    // A red edge pulses while the player is near defeat (Life on screen,
    // so it waits for the blow that causes it), and in the rooms while you
    // are down to 1 Life and limping.
    const shownLife = p.life + this.characters.pendingLife('player');
    document.body.classList.toggle(
      'low-life',
      b
        ? b.turn !== 'defeat' && shownLife > 0 && shownLife <= p.maxLife * 0.25
        : !!p.classId && p.life <= 1,
    );
    // Waiting dims the action tiles without removing their place on screen.
    document.body.classList.toggle(
      'combat-waiting',
      !!b && !this.paused && !(b.turn === 'player' && !this.settling),
    );
    if (this.notice !== this.shownNotice) {
      this.shownNotice = this.notice;
      this.fresh.notice = !!this.notice;
      window.clearTimeout(this.noticeTimer);
      const text = this.notice;
      if (text)
        this.noticeTimer = window.setTimeout(() => {
          if (this.notice !== text) return;
          this.notice = '';
          this.render();
        }, 4000);
    }
    document.body.classList.toggle('choosing-class', selecting);
    document
      .querySelector('main')!
      .classList.toggle('overworld', !b && !selecting);
    const exitMarkup =
      !b &&
      !selecting &&
      !this.paused &&
      !this.menu &&
      !this.optionsOpen &&
      !this.celebrating
        ? doorwaySigns(s)
        : '';
    if (exitMarkup !== this.exitMarkup) {
      this.exitOverlay.innerHTML = exitMarkup;
      this.exitMarkup = exitMarkup;
    }
    this.syncDoorwayHints();
    if (selecting)
      this.panel.innerHTML = classSelection(
        this.notice,
        this.previewClass,
        savedSlots(),
        !wasSelecting,
      );
    else if (!b)
      this.panel.innerHTML =
        overworldHud(this.overworldView()) +
        (this.gift
          ? giftPopup(this.gift, !wearReason(p, this.gift))
          : s.levelUp
            ? levelUpPopup(s.levelUp, s.encounterResult)
            : '');
    else
      this.panel.innerHTML = combatPanel({
        session: s,
        paused: this.paused,
        settling: this.settling,
        optionsOpen: this.optionsOpen,
        combatSpeed: this.combatSpeed,
        audioEnabled: this.audio.enabled,
        notice: this.notice,
        pendingLife: (id) => this.characters.pendingLife(id),
        touchHint: this.touchHint,
      });
    const celebration =
      this.panel.querySelector<HTMLDialogElement>('.level-up-dialog');
    if (celebration) {
      celebration.addEventListener('keydown', (event) => {
        if (
          event.key !== 'Tab' ||
          event.ctrlKey ||
          event.altKey ||
          event.metaKey
        )
          return;
        const buttons = Array.from(
          celebration.querySelectorAll<HTMLButtonElement>(
            'button:not([disabled])',
          ),
        );
        const first = buttons[0],
          last = buttons.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      });
      celebration.addEventListener('cancel', (event) => {
        event.preventDefault();
        this.command(celebration.dataset.close ?? 'level-up-continue');
      });
      celebration.showModal();
    }
    if (focused) {
      const candidate = Array.from(
        this.panel.querySelectorAll<HTMLButtonElement>('button'),
      ).find(
        (el) =>
          el.dataset.command === focused.command &&
          el.dataset.value === focused.value &&
          !el.disabled,
      );
      candidate?.focus({ preventScroll: true });
    }
    if (this.focusMenu) {
      this.focusMenu = false;
      const modal = this.panel.querySelector('.world-modal, .dialogue');
      (
        modal?.querySelector<HTMLButtonElement>(
          'button[data-command="fight"]:not([disabled])',
        ) ??
        this.panel.querySelector<HTMLButtonElement>(
          '.service-actions button:not([disabled]), .table-item[aria-pressed="true"]',
        ) ??
        modal?.querySelector<HTMLButtonElement>('button:not([disabled])')
      )?.focus({ preventScroll: true });
    }
    if (wasSelecting && !selecting) {
      this.scale.setGameSize(1600, 900);
      this.scale.refresh();
    }
    if (wasInCombat !== !!b) {
      this.scale.getParentBounds();
      this.scale.refresh();
    }
    this.draw();
    // Effects go on now that the panel they point at is on screen.
    for (const effect of this.effects.splice(0)) effect();
    this.pointHints();
  }
  /**
   * First-time pointers, most urgent first: a potion when Life is low, the
   * first fight's Attack, unspent skill points, a locked door up close and
   * the first person or object in reach. One shows at a time.
   */
  private pointHints() {
    const s = this.session,
      p = s.player,
      b = s.battle,
      h = this.hints;
    if (!h) return;
    const calm =
      !!p.classId && !this.paused && !this.settings.isOpen && !this.celebrating;
    const want = (
      id: Parameters<Hints['show']>[0],
      when: boolean,
      selector: string,
    ) => (when ? h.show(id, selector) : h.hide(id));
    const ready = calm && !!b && b.turn === 'player' && !this.settling;
    want(
      'potion',
      ready &&
        p.life <= p.maxLife * 0.4 &&
        p.bottles.some((bottle) => bottle.charges > 0),
      '[data-command="use"][data-value^="potion"]:not(:disabled)',
    );
    want(
      'first-fight',
      ready,
      '[data-command="use"][data-value="attack"]:not(:disabled)',
    );
    const roaming = calm && !b && !this.menu;
    want(
      'skill-point',
      roaming && freeSkillPoints(p) > 0,
      '.hud-portrait[data-command="skills"]',
    );
    want(
      'locked-door',
      roaming &&
        !!this.exitOverlay.querySelector('.doorway-sign.locked.doorway-close'),
      '.doorway-sign.locked.doorway-close',
    );
    want('interact', roaming && !!this.nearby, '.context-prompt');
    want(
      'potion-slots',
      calm && this.menu === 'shop' && !this.shopPrompt,
      '.carried-row',
    );
  }
  /** The living enemy drawn at a point of the battlefield, badge to name. */
  private enemyAt(x: number, y: number) {
    const fight = this.session.battle;
    if (!fight || y < INTENT_Y - 70 || y > NAME_Y + 20) return undefined;
    return fight.enemies.find(
      (v, i) =>
        v.life > 0 &&
        Math.abs(x - enemyX(i, fight.enemies.length)) <
          enemyReach(fight.enemies.length),
    );
  }
  /**
   * Where the actions float over the field, the detail line is a tag at the
   * thing it describes: centred on `x` with its foot at `y`, in pixels of
   * the panel, and kept on screen. The stacked layout leaves it in its row.
   */
  /**
   * Stats for a hovered shop tile, in a box on the page itself (the shop
   * panel scrolls): above the tile, or below it near the top of the screen.
   */
  private floatInfo: HTMLElement | null = null;
  private floatDetail(tile: HTMLElement | null) {
    const detail = tile?.dataset.detail;
    if (!tile || !detail) {
      this.floatInfo?.classList.remove('showing-detail');
      return;
    }
    if (!this.floatInfo) {
      this.floatInfo = document.createElement('div');
      this.floatInfo.className = 'float-info';
      this.floatInfo.setAttribute('aria-hidden', 'true');
    }
    const box = this.floatInfo;
    if (!box.isConnected) document.body.append(box);
    box.classList.toggle('hud-detail', !!tile.closest('.player-hud'));
    box.innerHTML = detailMarkup(JSON.parse(detail) as CombatDetail);
    box.classList.add('showing-detail');
    const at = tile.getBoundingClientRect(),
      width = box.offsetWidth,
      height = box.offsetHeight;
    const hud = tile.closest('.player-hud')?.getBoundingClientRect();
    if (hud) {
      // Under the whole HUD, so it never hides the bars and bottles; beside
      // it when a short screen leaves no room below.
      const below = hud.bottom + 6 + height <= innerHeight - 8;
      box.style.left = `${Math.max(8, Math.min(innerWidth - width - 8, below ? hud.left : hud.right + 6))}px`;
      box.style.top = `${below ? hud.bottom + 6 : Math.max(8, hud.top)}px`;
      return;
    }
    box.style.left = `${Math.max(8, Math.min(innerWidth - width - 8, at.left + at.width / 2 - width / 2))}px`;
    box.style.top = `${at.top - height - 10 < 8 ? at.bottom + 10 : at.top - height - 10}px`;
  }
  /** With `below`, `y` is where the tag's top goes rather than its foot. */
  private placeTag(
    line: HTMLElement,
    x: number,
    y: number,
    always = false,
    below = false,
  ) {
    if (!always && !floatingUi()) {
      line.style.left = line.style.bottom = '';
      return;
    }
    // `x` and `y` are screen pixels from the panel's corner. The tag's own
    // container may be zoomed (the seller screen on phones), so it is placed
    // in that container's unscaled pixels.
    const host = (line.offsetParent as HTMLElement | null) ?? this.panel,
      scale = host.getBoundingClientRect().width / host.offsetWidth || 1,
      width = host.offsetWidth,
      panelHeight = host.offsetHeight,
      half = line.offsetWidth / 2 + 8;
    x /= scale;
    y /= scale;
    line.style.left = `${Math.max(half, Math.min(width - half, x))}px`;
    const height = line.offsetHeight,
      top = Math.max(
        8,
        Math.min(panelHeight - height - 8, below ? y : y - height),
      );
    line.style.bottom = `${panelHeight - top - height}px`;
  }
  /**
   * Names the pointed-at enemy's next move in the detail line: a tag over
   * its intent badge where the actions float (the field shows its name
   * under the Life bar), the name and the move together otherwise.
   */
  private describeHovered() {
    const line = this.panel.querySelector<HTMLElement>('.last-log'),
      fight = this.session.battle,
      index = fight?.enemies.findIndex((v) => v.id === this.hovered) ?? -1,
      enemy = fight?.enemies[index];
    if (!line) return;
    const intent = enemy && fight!.intents[enemy.id];
    line.innerHTML = intent
      ? detailMarkup(intentDetail(this.session, enemy!, intent))
      : '';
    line.classList.toggle('showing-detail', !!intent);
    if (!intent) return;
    const field = this.game.canvas.getBoundingClientRect(),
      box = this.panel.getBoundingClientRect(),
      unit = field.width / 1600,
      x = field.left - box.left + enemyX(index, fight!.enemies.length) * unit,
      y = field.top - box.top + INTENT_Y * unit,
      half = (INTENT_BADGE_SIZE[intentBadge(intent, enemy!).weight] / 2) * unit;
    // Beside the enemy's move plaque, as when the plaque itself is pointed at.
    if (floatingUi())
      this.placeBeside(line, {
        left: x - half,
        right: x + half,
        top: y - half,
        bottom: y + half,
      });
    else this.placeTag(line, x, field.top - box.top + (INTENT_Y - 66) * unit);
  }
  /**
   * Puts the detail box beside `anchor` (panel pixels), on whichever side
   * faces the middle of the screen, level with it and kept on screen.
   */
  private placeBeside(
    line: HTMLElement,
    anchor: { left: number; right: number; top: number; bottom: number },
  ) {
    const host = (line.offsetParent as HTMLElement | null) ?? this.panel,
      scale = host.getBoundingClientRect().width / host.offsetWidth || 1,
      width = host.offsetWidth,
      panelHeight = host.offsetHeight,
      half = line.offsetWidth / 2,
      gap = 14;
    const left = anchor.left / scale,
      right = anchor.right / scale,
      middle = (anchor.top + anchor.bottom) / 2 / scale;
    // Toward the middle: left of a plaque on the right half, right of one on
    // the left; the other way when that side has no room.
    const toLeft = (left + right) / 2 > width / 2;
    let x = toLeft ? left - gap - half : right + gap + half;
    if (x - half < 8 || x + half > width - 8)
      x = toLeft ? right + gap + half : left - gap - half;
    line.style.left = `${Math.max(half + 8, Math.min(width - half - 8, x))}px`;
    const height = line.offsetHeight,
      top = Math.max(
        8,
        Math.min(panelHeight - height - 8, middle - height / 2),
      );
    line.style.bottom = `${panelHeight - top - height}px`;
  }
  private dismissCombatHelp() {
    this.touchHint = false;
    this.panel.querySelector('.combat-touch-hint')?.remove();
    try {
      localStorage.setItem(COMBAT_HELP_KEY, 'seen');
    } catch {
      /* Help still dismisses if storage is unavailable. */
    }
  }

  /** The stage plaque shows as a fight opens, then fades out of the way. */
  private titleAlpha() {
    if (reducedMotion()) return this.fightAge < 2000 ? 1 : 0;
    return Math.max(0, Math.min(1, 1 - (this.fightAge - 1800) / 500));
  }
  private draw() {
    this.atmosphere.update(this.session, 0);
    const fight = this.session.battle;
    drawCanvas({
      scene: this,
      graphics: this.graphics,
      session: this.session,
      roomImages: this.roomImages,
      battleBackground: this.battleBackground,
      labels: this.labels,
      pendingLife: (id) => this.characters.pendingLife(id),
      yourMove:
        !!fight && fight.turn === 'player' && !this.settling && !this.paused,
      // Without hover (phones), the chosen target wears its name instead.
      named: fight
        ? (this.hovered ??
          (matchMedia('(hover: none)').matches ? fight.selectedTarget : null))
        : null,
      titleAlpha: this.titleAlpha(),
    });
  }
  private syncDoorwayHints() {
    const position = this.session.position;
    for (const sign of this.exitOverlay.querySelectorAll<HTMLElement>(
      '[data-direction]',
    )) {
      const { x, y } = doorways[sign.dataset.direction as ExitDirection],
        distance = Math.hypot(position.x - x, position.y - y);
      // Close: the arrow brightens. Near: the hint (if any) appears.
      sign.classList.toggle('doorway-close', distance < 280);
      sign.classList.toggle('doorway-near', distance < doorwayInteractRadius);
    }
  }
  /** Works out which room object is in reach, then describes the HUD. */
  private overworldView(): OverworldView {
    // Only the object the player stands beside shows any UI at all.
    const near = (this.nearby = nearestInteractable(
      this.session.world.room,
      this.session.position,
      this.session.world,
    ));
    if (this.interacting !== near) this.interacting = null;
    const talk = this.menu === 'dialogue' ? this.talk : null,
      talkFresh = talk !== this.talkDrawn,
      typing = this.talkTyping,
      now = performance.now();
    this.talkDrawn = talk;
    // A new line starts typing; with reduced motion it is simply there.
    if (talk && talkFresh) {
      typing.from = now;
      typing.ms = reducedMotion()
        ? 0
        : typedLine(talk.talk.lines[talk.line] ?? '').seconds * 1000;
    }
    const talkTyped =
      now < typing.from + typing.ms ? (now - typing.from) / 1000 : Infinity;
    return {
      session: this.session,
      menu: this.menu,
      respecOpen: this.respecOpen,
      treeSelected: this.treeSelected,
      foodSelected: this.foodSelected,
      shopPrompt: this.shopPrompt,
      sellMode: this.sellMode,
      selling: this.selling,
      seller: this.seller,
      paused: this.paused,
      optionsOpen: this.optionsOpen,
      combatSpeed: this.combatSpeed,
      audioEnabled: this.audio.enabled,
      walkHint: this.walkHint,
      notice: this.notice,
      near,
      open: this.interacting,
      fresh: this.fresh,
      talk,
      talkFresh,
      talkTyped,
    };
  }
}
