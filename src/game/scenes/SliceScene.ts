import { roomArt, roomArtFiles, type RoomArt } from '../../content/roomArt';
import { showWalkMarker } from '../ui/walkMarker';
import { combatArt } from '../../content/combatArt';
import { loadPreferences, savePreferences } from '../../platform/preferences';
import { classSelection, previewClassInPlace } from '../classSelection';
import { CharacterStage } from '../characters/CharacterStage';

import {
  rooms,
  doorways,
  type ExitDirection,
  type RoomId,
  interactables,
  nearestInteractable,
  serviceSpot,
  standSpot,
  type Interactable,
  MONK_RESTORES,
  roomBounds,
} from '../../content/world';
import { travel, travelReason, delivery, buyWeapon } from '../../core/world';
import Phaser from 'phaser';
import {
  theme,
  type WeaponId,
  type PotionId,
  foods,
  type FoodId,
} from '../../content/catalog';
import {
  classes,
  activeSkills,
  encounters,
  type ClassId,
  type SkillId,
  type StatChoice,
  type CombatAction,
} from '../../content/phase2';
import {
  beginBattle,
  retryPrepared,
  refill,
  buyPotion,
  slotPotion,
  equip,
  move,
  newSession,
  type Session,
  rest,
  eat,
  meditate,
  meditateReason,
  returnToRoom,
} from '../../core/session';
import { dispatchCombatCommand } from '../../core/combat/commands';
import {
  selectClass,
  chooseStat,
  learn,
  respec,
  skillRank,
  allocateNode,
  treeNodeReason,
} from '../../core/progression';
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
import { combatPanel } from '../ui/combatPanel';
import { type Menu } from '../ui/menus';
import { overworldHud, type OverworldView } from '../ui/overworldHud';
import { doorwayHint, doorwaySigns, exitsFrom } from '../ui/doorwaySigns';
import { drawCanvas, type CanvasDecoration } from './canvas';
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
  private pending: { command: string; value?: string } | null = null;
  private target: { x: number; y: number } | null = null;
  private keys = new Set<string>();
  private paused = false;
  private enemyWait = 800;
  private panel!: HTMLElement;
  private exitOverlay!: HTMLElement;
  private exitMarkup = '';
  private notice = '';
  private menu: Menu = null;
  /** Top-right options menu: commands that are not needed right now. */
  private optionsOpen = false;
  private respecOpen = false;
  private treeSelected: string | null = null;
  private characters!: CharacterStage;
  private previewClass: ClassId | null = null;
  /** True while blows are still landing on screen; actions wait for them. */
  private settling = false;
  /** A long press on a touch action shows its details instead of using it. */
  private suppressClick = false;
  /** Shown on a new game until the player first moves. */
  private walkHint = false;
  /** Set when a menu opens so its main action takes focus. */
  private focusMenu = false;
  /** 2 when Fast combat is on: animations and enemy turns run twice as fast. */
  private combatSpeed = loadPreferences(localStorage).fastCombat ? 2 : 1;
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
  constructor() {
    super('Slice');
  }

  preload() {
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
            .setDepth(p.behind ? -1 : 10 + (p.y + p.height / 2) / 1000)
            .setVisible(false),
        ),
      ];
    this.battleBackground = this.add
      .image(800, 450, 'combat-courtyard')
      .setDisplaySize(1600, 900)
      .setDepth(-2)
      .setVisible(false);
    this.characters = new CharacterStage(this);
    this.events.once('shutdown', () => this.characters.destroy());
    this.panel = document.querySelector<HTMLElement>('#interface')!;
    document.title = theme.title;
    this.graphics = this.add.graphics();
    this.scale.on('resize', () => this.draw());
    const abort = new AbortController(),
      options = { signal: abort.signal };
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
          if (this.optionsOpen) this.optionsOpen = false;
          else if (this.menu) this.menu = null;
          else if (this.interacting) this.interacting = null;
          else this.paused = !this.paused;
          this.stopMovement();
          this.render();
          return;
        }
        const onButton = (e.target as HTMLElement | null)?.closest?.('button');
        if (
          ['e', 'E', ' ', 'Enter'].includes(e.key) &&
          !e.repeat &&
          !this.paused &&
          !this.menu &&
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
        if (this.session.battle && !e.repeat && /^[1-9]$/.test(e.key)) {
          const learned = activeSkills.filter(
            (id) => skillRank(this.session.player, id as SkillId) > 0,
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
    // Action details replace the latest log line while an action is hovered,
    // focused, or long-pressed on touch.
    const showDetail = (el: HTMLElement | null) => {
      const line = this.panel.querySelector<HTMLElement>('.last-log');
      if (!line) return;
      const detail = el?.closest<HTMLElement>('[data-detail]')?.dataset.detail;
      // The line keeps its one-line height; a longer detail grows upward over
      // the content above, so the buttons under the pointer never move.
      const text = document.createElement('span');
      text.textContent = detail ?? line.dataset.log ?? '';
      line.replaceChildren(text);
      line.classList.toggle('showing-detail', !!detail);
    };
    let press = 0;
    this.panel.addEventListener(
      'pointerover',
      (e) => showDetail(e.target as HTMLElement),
      options,
    );
    this.panel.addEventListener(
      'focusin',
      (e) => showDetail(e.target as HTMLElement),
      options,
    );
    this.panel.addEventListener(
      'pointerout',
      (e) => {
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
        const el = (e.target as HTMLElement).closest<HTMLElement>(
          '[data-detail]',
        );
        if (e.pointerType !== 'touch' || !el) return;
        press = window.setTimeout(() => {
          showDetail(el);
          this.suppressClick = true;
        }, 450);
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
        if (b && !b.disabled)
          this.command(
            b.dataset.command!,
            b.dataset.value,
            Number(b.dataset.token),
          );
      },
      options,
    );
    this.input.on('pointerdown', (p: Phaser.Input.Pointer, over: unknown[]) => {
      if (over.length) return; // tapped the interact button, not the floor
      if (this.optionsOpen) {
        this.optionsOpen = false;
        this.render();
        return;
      }
      if (
        !this.paused &&
        !this.menu &&
        !this.session.battle &&
        this.session.player.classId
      ) {
        // Clicking an object walks to where it is used, not onto it.
        const o = interactables[this.session.world.room].find(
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
  private command(command: string, value?: string, token?: number) {
    if (command === 'options') {
      this.optionsOpen = !this.optionsOpen;
      this.render();
      return;
    }
    this.optionsOpen = false;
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
    if (command === 'pause') {
      this.paused = !this.paused;
      this.stopMovement();
      this.render();
      return;
    }
    if (this.paused) return;
    const services = [
      'rest',
      'refill',
      'shop',
      'food',
      'vendor',
      'library',
      'delivery',
      'dialogue',
      'encounters',
      'respec-preview',
    ];
    const spot = serviceSpot(this.session.world.room, command);
    if (
      !this.session.battle &&
      !this.menu &&
      services.includes(command) &&
      Math.hypot(
        this.session.position.x - spot.x,
        this.session.position.y - spot.y,
      ) > 150
    ) {
      this.pending = { command, value };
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
        this.render();
      } else this.target = doorways.up;
      return;
    }
    if (
      command === 'preview-class' &&
      !p.classId &&
      value &&
      value in classes
    ) {
      this.previewClass = value as ClassId;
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
    }
    if (command === 'retry' && retryPrepared(s)) {
      this.enemyWait = 800;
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
    // A won encounter (not training) writes the single autosave slot.
    const won =
      command === 'return' &&
      s.battle?.turn === 'victory' &&
      !encounters[s.battle.encounterId].training;
    if (command === 'return' && returnToRoom(s)) {
      this.enemyWait = 800;
      if (won && save(storage, s, 'auto') === 'Autosaved.')
        this.notice = 'Autosaved.';
    }
    if (!s.battle) {
      if (command === 'travel' && travel(s, value as RoomId)) {
        this.menu = null;
        this.notice = rooms[s.world.room].landmark;
      }
      if (command === 'delivery') {
        const done = delivery(s);
        if (done) this.characters.gesture('salute');
        this.notice = done
          ? s.world.delivery
            ? 'Parcel taken. The Library pays 35 gold for it.'
            : 'Parcel delivered. +35 gold.'
          : 'Nothing to deliver here.';
      }
      if (command === 'buy-weapon') {
        const bought = buyWeapon(s, value as WeaponId);
        if (bought) this.characters.gesture('purchase');
        this.notice = bought
          ? 'Bought. Equip it from the menu.'
          : 'You can’t buy that.';
      }
      if (command === 'rest' && rest(s)) {
        this.characters.gesture('rest');
        this.notice =
          'Life, Qi and Energy restored. Bottles refill at the well.';
      }
      if (command === 'eat' && value && eat(s, value as FoodId)) {
        this.characters.gesture('purchase');
        this.notice = `${foods[value as FoodId].name}: Energy ${Math.floor(p.energy)}/${p.maxEnergy}, Life ${p.life}/${p.maxLife}, Qi ${p.mana}/${p.maxMana}.`;
      }
      if (command === 'refill' && refill(s)) {
        this.characters.gesture('purchase');
        this.notice = 'All owned bottles refilled for free.';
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
          'map',
          'journal',
          'dialogue',
          'ranks',
        ].includes(command)
      ) {
        const menu = command as Menu;
        this.menu = this.menu === menu ? null : menu;
        this.focusMenu = !!this.menu;
        this.respecOpen = false;
        this.notice = '';
        // Greeting whoever tends this room as the conversation opens.
        if (this.menu === 'dialogue') this.characters.gesture('salute');
      }
      if (command === 'tree-select') this.treeSelected = value ?? null;
      if (command === 'tree-allocate' && value) {
        this.treeSelected = value;
        const reason = treeNodeReason(p, value);
        this.notice = allocateNode(p, value)
          ? 'Tree node allocated.'
          : (reason ?? 'Cannot allocate this node.');
      }
      if (command === 'equip') equip(s, value as WeaponId);
      if (command === 'shield' && p.strength >= 15)
        p.shieldEquipped = !p.shieldEquipped;
      if (command === 'learn' && learn(p, value as SkillId))
        this.notice = 'Skill rank learned.';
      if (command === 'stat' && chooseStat(p, value as StatChoice))
        this.notice = 'Stat choice applied.';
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
      if (command === 'buy') {
        const bought = buyPotion(s, value as PotionId);
        if (bought) this.characters.gesture('purchase');
        this.notice = bought
          ? 'Bottle bought. Pick a slot for it.'
          : 'Cannot buy this potion.';
      }
      if (command === 'slot') {
        const [slot, id] = value!.split(':');
        slotPotion(s, Number(slot), id === 'empty' ? null : id);
      }
      if (command === 'save')
        this.notice = sandboxed
          ? 'Saving is off while a jump link is in use.'
          : save(storage, s);
      if (command === 'meditate') {
        const restored = meditate(s);
        if (restored) this.characters.gesture('rest');
        this.notice = restored
          ? `Life, Qi and Energy fully restored. ${MONK_RESTORES - s.world.restoresUsed} of ${MONK_RESTORES} restores remain.`
          : (meditateReason(s) ?? '');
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
  update(_time: number, delta: number) {
    if (this.paused) return;
    this.characters.sync(this.session);
    for (let i = 0; i < this.combatSpeed; i++) this.characters.tick(delta);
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
      // Let the last exchange finish on screen before the next one starts.
      if (this.enemyWait <= 0 && !this.characters.busy()) {
        dispatchCombatCommand(this.session, {
          type: 'resolve-npc-turn',
          token: this.session.battle.token,
        });
        this.enemyWait = 800;
        this.render();
      }
      return;
    }
    if (this.session.battle || this.menu || !this.session.player.classId)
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
      const room = this.session.world.room;
      move(this.session, t.x, t.y, delta / 1000);
      if (this.session.world.room !== room) {
        this.stopMovement();
        this.notice = rooms[this.session.world.room].landmark;
        this.render();
        return;
      }
      this.draw();
      this.syncDoorwayHints();
      const near = nearestInteractable(
        this.session.world.room,
        this.session.position,
      );
      if (near !== this.nearby) {
        this.interacting = null;
        this.render();
      }
      const pending = this.pending;
      const spot =
        pending && serviceSpot(this.session.world.room, pending.command);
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
  private interact() {
    if (!this.nearby || this.paused || this.menu || this.session.battle) return;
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
  private render() {
    const s = this.session,
      p = s.player,
      b = s.battle;
    const focus = document.activeElement as HTMLButtonElement | null;
    const focused = focus?.dataset.command
      ? { command: focus.dataset.command, value: focus.dataset.value }
      : null;
    const wasSelecting = document.body.classList.contains('choosing-class');
    const selecting = !p.classId;
    document.body.classList.toggle('in-overworld', !b && !selecting);
    document.body.classList.toggle('in-combat', !!b);
    if (this.notice !== this.shownNotice) {
      this.shownNotice = this.notice;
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
      !b && !selecting && !this.paused && !this.menu && !this.optionsOpen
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
    else if (!b) this.panel.innerHTML = overworldHud(this.overworldView());
    else
      this.panel.innerHTML = combatPanel({
        session: s,
        paused: this.paused,
        settling: this.settling,
        optionsOpen: this.optionsOpen,
        combatSpeed: this.combatSpeed,
        notice: this.notice,
        pendingLife: (id) => this.characters.pendingLife(id),
      });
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
      const modal = this.panel.querySelector('.world-modal');
      (
        modal?.querySelector<HTMLButtonElement>(
          'button[data-command="fight"]:not([disabled])',
        ) ?? modal?.querySelector<HTMLButtonElement>('button:not([disabled])')
      )?.focus({ preventScroll: true });
    }
    if (wasSelecting && !selecting) {
      this.scale.setGameSize(1600, 900);
      this.scale.refresh();
    }
    this.draw();
  }
  private draw() {
    drawCanvas({
      scene: this,
      graphics: this.graphics,
      session: this.session,
      roomImages: this.roomImages,
      battleBackground: this.battleBackground,
      labels: this.labels,
      pendingLife: (id) => this.characters.pendingLife(id),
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
      sign.classList.toggle('doorway-near', distance < 150);
    }
  }
  /** Works out which room object is in reach, then describes the HUD. */
  private overworldView(): OverworldView {
    // Only the object the player stands beside shows any UI at all.
    const near = (this.nearby = nearestInteractable(
      this.session.world.room,
      this.session.position,
    ));
    if (this.interacting !== near) this.interacting = null;
    return {
      session: this.session,
      menu: this.menu,
      respecOpen: this.respecOpen,
      treeSelected: this.treeSelected,
      paused: this.paused,
      optionsOpen: this.optionsOpen,
      combatSpeed: this.combatSpeed,
      walkHint: this.walkHint,
      notice: this.notice,
      near,
      open: this.interacting,
    };
  }
}
