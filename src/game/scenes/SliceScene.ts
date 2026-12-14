import Phaser from 'phaser';
import { theme, type FoodId, type ItemId } from '../../content/catalog';
import type { ClassId, CombatAction } from '../../content/phase2';
import {
  nearestInteractable,
  serviceSpot,
  standSpot,
  type Interactable,
} from '../../content/world';
import type { TalkState } from '../../core/dialogue';
import { freeSkillPoints, wearReason } from '../../core/progression';
import {
  entryReason,
  equip,
  newSession,
  type Session,
} from '../../core/session';
import {
  applyPreferences,
  loadPreferences,
  savePreferences,
  UI_SIZES,
  type Preferences,
} from '../../platform/preferences';
import {
  AUTOSAVE_KEY,
  SAVE_KEY,
  saveSlots,
  type SaveSlot,
  type StoragePort,
} from '../../platform/save';
import { language } from '../../text';
import { CharacterStage } from '../characters/CharacterStage';
import { SPEED_STILL, strikeTiming } from '../characters/strikes/timing';
import { reducedMotion } from '../characters/HumanoidRig';
import { classSelection } from '../classSelection';
import { beginFlourish } from '../ui/beginFlourish';
import { GamepadInput } from '../gamepad';
import { itemIcon } from '../icons';
import { Music } from '../music';
import { PhaseAudio } from '../phaseAudio';
import { Sfx, type SoundName } from '../sfx';
import { combatPanel } from '../ui/combatPanel';
import { DetailPopover } from '../ui/detailPopover';
import { typedLine } from '../ui/dialogueBox';
import { doorwaySigns } from '../ui/doorwaySigns';
import { Feedback } from '../ui/feedback';
import { giftPopup } from '../ui/giftPopup';
import { Hints } from '../ui/hints';
import { ItemFlights } from '../ui/itemFlights';
import { firstTechnique, levelUpPopup } from '../ui/levelUpPopup';
import {
  keepCardOnStage,
  overworldHud,
  type OverworldView,
} from '../ui/overworldHud';
import { SettingsPanel } from '../ui/settingsPanel';
import type { ShopPrompt } from '../ui/shops';
import { ActionPreview } from './actionPreview';
import { drawCanvas, syncHoverLabel, type CanvasDecoration } from './canvas';
import { CombatController } from './combatController';
import {
  handleOverworldCommand,
  handleShopCommand,
  SERVICE_COMMANDS,
  type OverworldCommandHost,
  type OverworldCommandState,
} from './overworldCommands';
import { OverworldMovement } from './overworldMovement';
import { preloadInitialAssets, RoomAssets } from './RoomAssets';
import { RoomAtmosphere } from './RoomAtmosphere';
import { SceneFeedback } from './SceneFeedback';
import { bindSceneInput } from './SceneInput';

/** How long the HUD's pop-in lasts: two pieces 0.4 s apart, plus the last
 * one's pop (see .hud-intro in overworld-modern.css). */
const HUD_INTRO_MS = 800;
/** How much bigger than its designed size the HUD is drawn (see --hud-scale). */
const HUD_SIZE = 1.2;

export class SliceScene extends Phaser.Scene {
  private state: OverworldCommandState = {
    session: newSession(),
    menu: null,
    notice: '',
    treeSelected: null,
    foodSelected: 'riceBall' as FoodId,
    shopPrompt: null as ShopPrompt | null,
    sellMode: false,
    seller: null,
    selling: null,
    previewClass: null as ClassId | null,
    walkHint: false,
    focusMenu: false,
    talk: null as TalkState | null,
    talkTyping: { from: 0, ms: 0 },
    nearby: null as Interactable | null,
    interacting: null as Interactable | null,
    sandboxed: false,
    gifts: [] as ItemId[],
  };
  private paused = false;
  private optionsOpen = false;
  private talkDrawn: TalkState | null = null;
  private shownNotice = '';
  private noticeTimer = 0;
  private exitMarkup = '';
  private combatSpeed = 1;
  private uiSize = 1;
  private resizeUi = () => {};

  private graphics!: Phaser.GameObjects.Graphics;
  private labels: CanvasDecoration[] = [];
  private titleObjects: (Phaser.GameObjects.Image | Phaser.GameObjects.Text)[] =
    [];
  private hoverLabel!: Phaser.GameObjects.Text;
  private actionPreview!: ActionPreview;
  private inspectedAction: HTMLButtonElement | null = null;
  private dockReady = false;
  /** When the overworld HUD began popping in, piece by piece (see render). */
  private hudIntroAt = -Infinity;
  private hudIntroPlayed = false;
  private nextAfterRewards: { session: Session; encounter: string } | null =
    null;
  private panel!: HTMLElement;
  private exitOverlay!: HTMLElement;

  private assets!: RoomAssets;
  private atmosphere!: RoomAtmosphere;
  private characters!: CharacterStage;
  private audio!: PhaseAudio;
  private sfx!: Sfx;
  private music!: Music;
  private fx!: Feedback;
  private feedback!: SceneFeedback;
  private detail!: DetailPopover;
  private flights!: ItemFlights;
  private settings!: SettingsPanel;
  private hints!: Hints;
  private movement = new OverworldMovement();
  private combat = new CombatController();
  private gamepad = new GamepadInput(
    () =>
      !this.paused &&
      !this.state.menu &&
      !this.state.interacting &&
      !this.optionsOpen &&
      !this.settings.isOpen &&
      !this.state.session.battle &&
      !this.celebrating &&
      !!this.state.session.player.classId,
  );

  private storage: StoragePort = {
    getItem: (k) => localStorage.getItem(k),
    setItem: (k, v) => {
      if (this.state.sandboxed && (k === SAVE_KEY || k === AUTOSAVE_KEY))
        return;
      localStorage.setItem(k, v);
    },
  };

  constructor() {
    super('Slice');
  }

  private get session() {
    return this.state.session;
  }

  private get gift() {
    return this.state.gifts[0] ?? null;
  }

  private get celebrating() {
    return !!this.session.levelUp || !!this.gift;
  }

  private savedSlots(): SaveSlot[] {
    try {
      return saveSlots(this.storage);
    } catch {
      return [];
    }
  }

  preload() {
    const jump = this.registry.get('jump') as Session | undefined;
    preloadInitialAssets(this, jump);
  }

  create() {
    const jump = this.registry.get('jump') as Session | undefined;
    this.state.sandboxed = !!jump;
    if (jump) this.state.session = jump;

    const prefs = loadPreferences(this.storage);
    this.combatSpeed = prefs.fastCombat ? 2 : 1;
    this.uiSize = UI_SIZES[prefs.uiSize];
    this.audio = new PhaseAudio(prefs);
    this.sfx = new Sfx(this, prefs.soundEffects);
    this.music = new Music(this, prefs.music);
    this.panel = document.querySelector<HTMLElement>('#interface')!;
    document.title = theme.title;

    this.graphics = this.add.graphics();
    this.hoverLabel = this.add
      .text(0, 0, '', {
        fontFamily: 'Noto Sans, sans-serif',
        fontSize: '24px',
        color: '#efdfba',
        stroke: '#19150f',
        strokeThickness: 2,
      })
      .setOrigin(0.5)
      .setVisible(false);

    this.assets = new RoomAssets(this, () => this.draw());
    this.atmosphere = new RoomAtmosphere(this, this.assets.roomImages);
    this.fx = new Feedback();
    this.flights = new ItemFlights(this.panel);
    this.actionPreview = new ActionPreview(this);
    this.detail = new DetailPopover(this.panel, (control) => {
      this.inspectedAction =
        control?.closest<HTMLButtonElement>(
          '.skill-button[data-command="use"]',
        ) ?? null;
      this.syncActionPreview();
    });
    this.feedback = new SceneFeedback(
      this.sfx,
      this.fx,
      this.panel,
      (from, to) => this.flights.countGold(from, to),
      (ms) => this.combat.addSlowMotion(ms),
    );
    this.characters = new CharacterStage(
      this,
      (cue) => {
        if (cue === 'speed-rise' || cue === 'speed-cut') {
          const { wind, snap } = strikeTiming.speedStrike;
          const seconds =
            cue === 'speed-rise' ? wind - snap - SPEED_STILL : 0.105;
          this.audio.speedStrike(cue, seconds / this.combatSpeed);
        } else this.sfx.play(cue);
      },
      (landed) =>
        this.feedback.landed(landed, (id) => this.characters.where(id)),
    );

    const onScaleResize = () => {
      this.combat.hovered = null;
      this.detail.clearInlineDetail();
      this.draw();
    };
    this.scale.on('resize', onScaleResize);

    const stageBox = this.panel.parentElement!;
    this.resizeUi = () => {
      const width = stageBox.getBoundingClientRect().width;
      stageBox.style.setProperty(
        '--ui-scale',
        String(
          Math.max(0.6, Math.min(1.25, Math.sqrt(width / 1600))) * this.uiSize,
        ),
      );
      // The HUD (room and fight) grows with the stage at 3/4 the rate:
      // smaller than its share on a big screen, but still growing. It is
      // drawn HUD_SIZE times its designed size throughout.
      stageBox.style.setProperty(
        '--hud-scale',
        String(Math.max(0.4, (width / 1600) ** 0.75) * HUD_SIZE * this.uiSize),
      );
      stageBox.style.setProperty(
        '--panel-scale',
        String(Math.max(0.45, Math.min(1, width / 1280)) * this.uiSize),
      );
    };
    const resized = new ResizeObserver(() => this.resizeUi());
    resized.observe(stageBox);

    this.settings = new SettingsPanel(stageBox, {
      read: () => loadPreferences(this.storage),
      change: (next) => this.applySettings(next),
      preview: () => this.play('ui-click'),
      closed: () => this.render(),
    });
    this.hints = new Hints();

    this.exitOverlay = document.createElement('div');
    this.exitOverlay.className = 'doorway-signs';
    this.game.canvas.parentElement!.append(this.exitOverlay);
    this.exitMarkup = '';

    const unbindInput = bindSceneInput({
      scene: this,
      panel: this.panel,
      exitOverlay: this.exitOverlay,
      audio: this.audio,
      settings: this.settings,
      detail: this.detail,
      flights: this.flights,
      movement: this.movement,
      combat: this.combat,
      session: () => this.session,
      paused: () => this.paused,
      setPaused: (v) => (this.paused = v),
      menu: () => this.state.menu,
      optionsOpen: () => this.optionsOpen,
      setOptionsOpen: (v) => (this.optionsOpen = v),
      celebrating: () => this.celebrating,
      hasGift: () => !!this.gift,
      nearby: () => this.state.nearby,
      interacting: () => this.state.interacting,
      talk: () => this.state.talk,
      setNotice: (text) => (this.state.notice = text),
      escapeStep: () => this.handleEscape(),
      dismissWalkHint: () => this.dismissWalkHint(),
      interact: () => this.interact(),
      hoverEnemy: (id) => this.hoverEnemy(id),
      play: (name) => this.play(name),
      command: (cmd, val, tok) => this.command(cmd, val, tok),
      render: () => this.render(),
    });

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      window.clearTimeout(this.noticeTimer);
      this.scale.off('resize', onScaleResize);
      unbindInput();
      resized.disconnect();
      this.combat.destroy();
      this.flights.destroy();
      this.detail.destroy();
      this.actionPreview.destroy();
      this.assets.destroy();
      this.atmosphere.destroy();
      this.characters.destroy();
      this.music.destroy();
      this.audio.destroy();
      this.fx.destroy();
      this.settings.destroy();
      this.hints.destroy();
      this.exitOverlay.remove();
      this.hoverLabel.destroy();
      for (const l of this.labels) l.destroy();
      this.labels.length = 0;
      this.titleObjects.length = 0;
    };
    this.events.once('shutdown', cleanup);
    this.events.once('destroy', cleanup);

    this.render();
  }

  private handleEscape() {
    if (this.optionsOpen) this.optionsOpen = false;
    else if (this.state.shopPrompt) this.state.shopPrompt = null;
    else if (this.state.selling) this.state.selling = null;
    else if (this.state.sellMode) this.state.sellMode = false;
    else if (this.state.menu) this.state.menu = null;
    else if (this.state.interacting) this.state.interacting = null;
    else this.paused = !this.paused;
    this.movement.stop();
    this.render();
  }

  private dismissWalkHint() {
    if (!this.state.walkHint) return;
    this.state.walkHint = false;
    this.render();
  }

  private hoverEnemy(id: string | null) {
    if (id === this.combat.hovered) return;
    this.combat.hovered = id;
    this.game.canvas.style.cursor = id ? 'pointer' : '';
    syncHoverLabel(
      this.hoverLabel,
      this.session,
      this.combat.namedEnemy(this.session),
    );
    this.detail.describeHovered(
      this.session,
      id,
      this.game.canvas,
      id ? this.characters.liveIntent(id) : undefined,
    );
  }

  private get combatReady() {
    return (
      this.session.battle?.turn === 'player' &&
      !this.combat.settling &&
      this.combat.bossBeat <= 0 &&
      !this.paused &&
      !this.optionsOpen &&
      !this.settings?.isOpen &&
      !this.celebrating
    );
  }

  private syncActionPreview() {
    const tile = this.inspectedAction;
    const action =
      this.combatReady &&
      tile?.isConnected &&
      tile.getAttribute('aria-disabled') === 'false'
        ? (tile.dataset.value as CombatAction)
        : null;
    this.actionPreview.sync(this.session, action);
  }

  private play(
    name: SoundName,
    options?: { volume?: number; detune?: number },
  ) {
    this.feedback.play(name, options);
  }

  private applySettings(next: Preferences) {
    try {
      savePreferences(this.storage, next);
    } catch {
      /* Settings still apply for this session. */
    }
    const wasIn = language();
    applyPreferences(next);
    if (language() !== wasIn) this.render();
    this.audio.setPreferences(next);
    this.sfx.volume = next.soundEffects;
    this.music.setVolume(next.music);
    this.combatSpeed = next.fastCombat ? 2 : 1;
    this.uiSize = UI_SIZES[next.uiSize];
    this.resizeUi();
    this.audio.unlock();
  }

  private command(command: string, value?: string, token?: number) {
    if (command === 'dismiss-combat-help') {
      this.detail.dismissCombatHelp();
      return;
    }
    this.feedback.runCommand(
      command,
      value,
      {
        inBattle: () => !!this.session.battle,
        isWalking: () => !!this.movement.pending,
        notice: () => this.state.notice,
      },
      () => this.handleCommand(command, value, token),
    );
  }

  private overworldHost(): OverworldCommandHost {
    return {
      state: this.state,
      panel: this.panel,
      characters: this.characters,
      flights: this.flights,
      hints: this.hints,
      storage: this.storage,
      play: (name, opts) => this.play(name, opts),
      queueEffect: (effect) => this.feedback.queue(effect),
      showReason: (selector, shake = false) =>
        this.feedback.queue(() => {
          const el = this.panel.querySelector<HTMLElement>(selector);
          if (!el) return;
          if (shake) this.fx.shake(el);
          this.detail.floatDetail(el);
        }),
      brushSound: (seconds) => this.audio.brush(seconds, 0.7),
      stopMovement: () => this.movement.stop(),
      walkTo: (spot) => (this.movement.target = spot),
      command: (cmd, val, tok) => this.command(cmd, val, tok),
      interact: () => this.interact(),
      render: () => this.render(),
    };
  }

  private handleCommand(command: string, value?: string, token?: number) {
    // A gift on screen takes only its own two answers.
    if (this.gift) {
      if (command !== 'gift-continue' && command !== 'gift-equip') return;
      const id = this.gift,
        from = this.panel
          .querySelector('.gift-art .ui-sprite')
          ?.getBoundingClientRect();
      this.state.gifts.shift();
      const more = this.celebrating;
      if (command === 'gift-equip' && equip(this.session, id))
        this.characters.gesture('purchase');
      else if (from && !more)
        this.feedback.queue(() =>
          this.fx.fly(
            `<span class="fx-gift">${itemIcon(id)}</span>`,
            { x: from.left + from.width / 2, y: from.top + from.height / 2 },
            this.panel.querySelector('.options-toggle'),
            0,
            () =>
              this.fx.bump(
                this.panel.querySelector<HTMLElement>('.options-toggle'),
              ),
          ),
        );
      this.movement.stop();
      this.render();
      if (!more)
        this.panel
          .querySelector<HTMLButtonElement>('.options-toggle')
          ?.focus({ preventScroll: true });
      return;
    }

    // Nobody acts while a boss's name is still on the field.
    if (command === 'use' && this.combat.bossBeat > 0 && this.session.battle) {
      this.feedback.markHandledSound();
      return;
    }
    if (command === 'skills') this.hints.done('skill-point');

    if (this.session.levelUp) {
      if (command !== 'level-up-continue' && command !== 'level-up-skills')
        return;
      if (command === 'level-up-skills') {
        const technique = firstTechnique(
          this.session.player,
          this.session.levelUp,
        );
        if (technique) this.state.treeSelected = technique.node;
        this.hints.done('skill-point');
      }
      this.session.levelUp = null;
      this.session.encounterResult = null;
      this.paused = false;
      this.movement.stop();
      this.state.menu = command === 'level-up-skills' ? 'skills' : null;
      this.state.focusMenu = !!this.state.menu;
      this.render();
      if (!this.state.menu)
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
      this.movement.stop();
      this.settings.open();
      this.render();
      return;
    }
    if (command === 'dismiss-rewards') {
      this.session.encounterResult = null;
      this.render();
      return;
    }
    if (command === 'close-card') {
      this.state.interacting = null;
      this.render();
      return;
    }
    if (command === 'pause' || command === 'resume') {
      this.paused = !this.paused;
      this.movement.stop();
      this.render();
      return;
    }
    if (this.paused) return;

    const host = this.overworldHost();
    if (command === 'inspect-food' && this.state.menu === 'food') {
      handleOverworldCommand(host, command, value);
      return;
    }
    if (this.state.menu === 'shop' && handleShopCommand(host, command, value)) {
      this.render();
      this.flights.flyBottle();
      return;
    }

    // Walk over to the offering NPC/prop first if currently out of reach.
    const beside = [this.state.interacting, this.state.nearby].find((o) =>
        o?.actions.includes(command),
      ),
      spot = beside
        ? standSpot(beside)
        : serviceSpot(this.session.world.room, command, this.session.world);
    if (
      !this.session.battle &&
      !this.state.menu &&
      SERVICE_COMMANDS.has(command) &&
      Math.hypot(
        this.session.position.x - spot.x,
        this.session.position.y - spot.y,
      ) > 150
    ) {
      this.movement.pending = { command, value, spot };
      this.movement.target = spot;
      this.render();
      return;
    }
    this.movement.stop();

    const combatResult = this.combat.handleCommand(command, value, token, {
      session: this.session,
      characters: this.characters,
      audio: this.audio,
      fx: this.fx,
      hints: this.hints,
      storage: this.storage,
      stageBox: this.panel.parentElement!,
      queueEffect: (effect) => this.feedback.queue(effect),
      markHandledSound: () => this.feedback.markHandledSound(),
      play: (name) => this.play(name),
      clearMenus: () => {
        this.state.menu = null;
        this.state.interacting = null;
        this.optionsOpen = false;
      },
      setNotice: (text) => (this.state.notice = text),
      pushGifts: (items) => this.state.gifts.push(...items),
      continueAfterRewards: (encounter) => {
        this.nextAfterRewards = { session: this.session, encounter };
      },
    });
    if (combatResult === 'blocked') return;
    if (combatResult === 'handled') {
      this.render();
      return;
    }

    if (handleOverworldCommand(host, command, value) === 'render')
      this.render();
  }

  private interact() {
    this.hints.done('interact');
    const near = this.state.nearby;
    if (
      !near ||
      this.paused ||
      this.state.menu ||
      this.session.battle ||
      this.celebrating
    )
      return;
    if (near.actions.length === 1) {
      this.movement.stop();
      this.command(near.actions[0]);
      return;
    }
    this.state.interacting = near;
    this.movement.stop();
    this.render();
    this.panel
      .querySelector<HTMLButtonElement>(
        '.interact-actions button:not([disabled])',
      )
      ?.focus({ preventScroll: true });
  }

  update(time: number, delta: number) {
    this.music.update(delta);
    this.gamepad.poll(time);
    this.hints.follow();
    if (this.music.ready) this.audio.rest();
    if (this.paused) return;

    this.atmosphere.update(this.session, delta);
    this.characters.sync(this.session);

    if (
      this.combat.update(
        this.session,
        delta,
        this.combatSpeed,
        this.game.canvas,
        this.titleObjects,
        this.characters,
        () => this.render(),
      )
    )
      return;

    if (
      this.session.battle ||
      this.celebrating ||
      this.state.menu ||
      this.settings.isOpen ||
      !this.session.player.classId
    )
      return;

    this.movement.step(this.session, delta, this.state.nearby, {
      onFootstep: (x, y, detune) => {
        this.play('step-wood', { volume: 0.35, detune });
        this.atmosphere.puff(x, y);
      },
      onRoomChanged: (landmark) => {
        this.state.notice = landmark;
        this.render();
      },
      onDoorwayCloseChanged: () => this.pointHints(),
      onNearbyChanged: () => {
        this.state.interacting = null;
        this.render();
      },
      onArrivePending: (pending) =>
        this.command(pending.command, pending.value),
    });
  }

  private render() {
    if (this.nextAfterRewards && this.nextAfterRewards.session !== this.session)
      this.nextAfterRewards = null;
    if (
      this.nextAfterRewards &&
      !this.session.battle &&
      !this.celebrating &&
      !this.state.menu &&
      !this.paused
    ) {
      const next = this.nextAfterRewards.encounter;
      this.nextAfterRewards = null;
      const reason = entryReason(this.session, next);
      if (!reason) {
        this.command('fight', next);
        return;
      }
      this.state.notice = reason;
    }
    // Stage the newly resolved impacts before reading Life or enabling actions.
    if (this.session.battle) {
      this.characters.sync(this.session);
      this.combat.settling = this.characters.settling();
    }
    if (this.state.menu !== 'shop') this.state.shopPrompt = null;
    if (this.state.menu !== 'vendor') {
      this.state.sellMode = false;
      this.state.selling = null;
    }
    this.detail.hideFloat();
    this.feedback.listen(
      this.session,
      this.state.menu,
      this.state.interacting,
      this.optionsOpen,
      this.state.notice,
    );
    this.audio.setPhase(
      this.paused || !this.session.player.classId
        ? 'quiet'
        : this.session.battle
          ? 'combat'
          : 'peace',
    );
    this.music.play(this.session.battle ? 'combat' : 'temple');
    this.music.duck(this.paused);
    this.assets.sync(this.session);
    this.atmosphere.update(this.session, 0);

    const open = this.panel.querySelector<HTMLDialogElement>(
      '.level-up-dialog[open]',
    );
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

    const shownLife = p.life + this.characters.pendingLife('player');
    document.body.classList.toggle(
      'low-life',
      b
        ? b.turn !== 'defeat' && shownLife > 0 && shownLife <= p.maxLife * 0.25
        : !!p.classId && p.life <= 1,
    );
    document.body.classList.toggle(
      'combat-waiting',
      !!b && !this.paused && !this.combatReady,
    );

    if (this.state.notice !== this.shownNotice) {
      this.shownNotice = this.state.notice;
      this.feedback.fresh.notice = !!this.state.notice;
      window.clearTimeout(this.noticeTimer);
      const text = this.state.notice;
      if (text)
        this.noticeTimer = window.setTimeout(() => {
          if (this.state.notice !== text) return;
          this.state.notice = '';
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
      !this.state.menu &&
      !this.optionsOpen &&
      !this.celebrating
        ? doorwaySigns(s)
        : '';
    if (exitMarkup !== this.exitMarkup) {
      this.exitOverlay.innerHTML = exitMarkup;
      this.exitMarkup = exitMarkup;
      this.movement.cacheDoorwaySigns(this.exitOverlay);
    }
    this.movement.syncDoorwayHints(s.position);

    // The first time the HUD shows (a new game or a loaded save) its pieces
    // pop in one at a time. Each redraw passes on how far along that is, so
    // a redraw in the middle doesn't start the pieces over.
    if (selecting) this.hudIntroPlayed = false;
    else if (!b && !this.hudIntroPlayed) {
      this.hudIntroPlayed = true;
      if (!reducedMotion()) this.hudIntroAt = performance.now();
    }
    const introT = performance.now() - this.hudIntroAt,
      intro = !selecting && !b && introT < HUD_INTRO_MS;
    this.panel.classList.toggle('hud-intro', intro);
    if (intro)
      this.panel.style.setProperty('--intro-t', `${Math.round(introT)}ms`);

    if (selecting)
      this.panel.innerHTML = classSelection(
        this.state.notice,
        this.state.previewClass,
        this.savedSlots(),
        !wasSelecting,
      );
    else if (!b) {
      this.panel.innerHTML =
        overworldHud(this.overworldView()) +
        (this.gift
          ? giftPopup(this.gift, !wearReason(p, this.gift))
          : s.levelUp
            ? levelUpPopup(s.levelUp, s.encounterResult, p)
            : '');
      keepCardOnStage(this.panel);
    } else
      this.panel.innerHTML = combatPanel({
        session: s,
        paused: this.paused,
        settling: this.combat.settling || this.combat.bossBeat > 0,
        optionsOpen: this.optionsOpen,
        combatSpeed: this.combatSpeed,
        audioEnabled: this.audio.enabled,
        notice: this.state.notice,
        pendingLife: (id) => this.characters.pendingLife(id),
        liveIntent: (id) => this.characters.liveIntent(id),
        activeAction: this.characters.activeAction(),
        touchHint: this.detail.touchHint,
      });

    if (selecting) beginFlourish(this.panel, false);

    const ready = this.combatReady;
    if (ready && !this.dockReady && !reducedMotion())
      this.panel.querySelector('.combat-dock')?.classList.add('dock-ready');
    this.dockReady = ready;

    this.mountCelebrationDialog();
    this.restoreFocus(focused);

    if (wasSelecting && !selecting) {
      this.scale.setGameSize(1600, 900);
      this.scale.refresh();
    }
    if (wasInCombat !== !!b) {
      this.scale.getParentBounds();
      this.scale.refresh();
    }
    this.draw();
    this.feedback.flush();
    this.pointHints();
  }

  private mountCelebrationDialog() {
    const celebration =
      this.panel.querySelector<HTMLDialogElement>('.level-up-dialog');
    if (!celebration) return;
    celebration.addEventListener('keydown', (event) => {
      if (event.key !== 'Tab' || event.ctrlKey || event.altKey || event.metaKey)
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

  private restoreFocus(focused: { command: string; value?: string } | null) {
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
    if (this.state.focusMenu) {
      this.state.focusMenu = false;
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
  }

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
    const ready = calm && this.combatReady;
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
    const roaming = calm && !b && !this.state.menu;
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
    want('interact', roaming && !!this.state.nearby, '.context-prompt');
    want(
      'potion-slots',
      calm && this.state.menu === 'shop' && !this.state.shopPrompt,
      '.carried-row',
    );
  }

  private draw() {
    drawCanvas({
      scene: this,
      graphics: this.graphics,
      session: this.session,
      roomImages: this.assets.roomImages,
      labels: this.labels,
      titleObjects: this.titleObjects,
      pendingLife: (id) => this.characters.pendingLife(id),
      liveIntent: (id) => this.characters.liveIntent(id),
      yourMove: this.combatReady,
      titleAlpha: this.combat.titleAlpha(),
    });
    syncHoverLabel(
      this.hoverLabel,
      this.session,
      this.combat.namedEnemy(this.session),
    );
    this.syncActionPreview();
  }

  private overworldView(): OverworldView {
    const near = (this.state.nearby = nearestInteractable(
      this.session.world.room,
      this.session.position,
      this.session.world,
    ));
    if (this.state.interacting !== near) this.state.interacting = null;
    const talk = this.state.menu === 'dialogue' ? this.state.talk : null,
      talkFresh = talk !== this.talkDrawn,
      typing = this.state.talkTyping,
      now = performance.now();
    this.talkDrawn = talk;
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
      menu: this.state.menu,
      treeSelected: this.state.treeSelected,
      foodSelected: this.state.foodSelected,
      shopPrompt: this.state.shopPrompt,
      sellMode: this.state.sellMode,
      selling: this.state.selling,
      seller: this.state.seller,
      paused: this.paused,
      optionsOpen: this.optionsOpen,
      combatSpeed: this.combatSpeed,
      audioEnabled: this.audio.enabled,
      walkHint: this.state.walkHint,
      notice: this.state.notice,
      near,
      open: this.state.interacting,
      fresh: this.feedback.fresh,
      talk,
      talkFresh,
      talkTyped,
    };
  }
}
