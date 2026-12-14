/**
 * Keyboard, pointer, doorway overlay, drag-and-drop, and focus/visibility
 * input bindings for `SliceScene`, returning a single teardown function.
 */
import Phaser from 'phaser';
import { itemKind } from '../../content/catalog';
import { activeSkills } from '../../content/phase2';
import { roomArt } from '../../content/roomArt';
import {
  doorways,
  roomBounds,
  roomObjects,
  standSpot,
  type ExitDirection,
  type Interactable,
} from '../../content/world';
import { talkChoices, type TalkState } from '../../core/dialogue';
import { hasSkill } from '../../core/progression';
import { swapPotionSlots, type Session } from '../../core/session';
import { nearbyDoorway, travelReason } from '../../core/world';
import type { PhaseAudio } from '../phaseAudio';
import type { SoundName } from '../sfx';
import { bottleDrag } from '../ui/bottleDrag';
import type { DetailPopover } from '../ui/detailPopover';
import { doorwayHint, exitsFrom } from '../ui/doorwaySigns';
import { gearDrag } from '../ui/gearDrag';
import type { ItemFlights } from '../ui/itemFlights';
import type { Menu } from '../ui/menus';
import type { SettingsPanel } from '../ui/settingsPanel';
import { showWalkMarker } from '../ui/walkMarker';
import type { CombatController } from './combatController';
import type { OverworldMovement } from './overworldMovement';

const MENU_SHORTCUTS: Record<string, string> = {
  m: 'map',
  j: 'journal',
  c: 'progression',
  i: 'equipment',
  k: 'skills',
};

export interface SceneInputContext {
  scene: Phaser.Scene;
  panel: HTMLElement;
  exitOverlay: HTMLElement;
  audio: PhaseAudio;
  settings: SettingsPanel;
  detail: DetailPopover;
  flights: ItemFlights;
  movement: OverworldMovement;
  combat: CombatController;
  session(): Session;
  paused(): boolean;
  setPaused(v: boolean): void;
  menu(): Menu;
  optionsOpen(): boolean;
  setOptionsOpen(v: boolean): void;
  celebrating(): boolean;
  hasGift(): boolean;
  nearby(): Interactable | null;
  interacting(): Interactable | null;
  talk(): TalkState | null;
  setNotice(text: string): void;
  escapeStep(): void;
  dismissWalkHint(): void;
  interact(): void;
  hoverEnemy(id: string | null): void;
  play(name: SoundName): void;
  command(command: string, value?: string, token?: number): void;
  render(): void;
}

export function bindSceneInput(ctx: SceneInputContext) {
  const abort = new AbortController(),
    options = { signal: abort.signal };

  // Unlock Web Audio on the first user gesture, then remove both listeners.
  const unlockAbort = new AbortController();
  const unlockAudio = () => {
    ctx.audio.unlock();
    unlockAbort.abort();
  };
  window.addEventListener('pointerdown', unlockAudio, {
    signal: unlockAbort.signal,
  });
  window.addEventListener('keydown', unlockAudio, {
    signal: unlockAbort.signal,
  });

  // Doorway plaque clicks.
  ctx.exitOverlay.addEventListener(
    'click',
    (event) => {
      const sign = (event.target as HTMLElement).closest<HTMLButtonElement>(
        '.doorway-sign',
      );
      const s = ctx.session();
      if (!sign || ctx.paused() || ctx.menu() || s.battle) return;
      const direction = sign.dataset.direction as ExitDirection;
      const destination = exitsFrom(s)[direction];
      if (!destination) return;
      ctx.movement.stop();
      if (travelReason(s, destination)) {
        ctx.setNotice(doorwayHint(s, direction));
        ctx.play('ui-denied');
        ctx.render();
        return;
      }
      ctx.movement.target = doorways[direction];
      ctx.dismissWalkHint();
    },
    options,
  );

  // Global keyboard shortcuts, combat keys, dialogue keys, and WASD/Arrows.
  window.addEventListener(
    'keydown',
    (e) => {
      const s = ctx.session();
      if (!s.player.classId) return;
      if (ctx.settings.isOpen) {
        if (e.key === 'Escape' && !e.repeat) ctx.settings.close();
        return;
      }
      if (ctx.hasGift()) return;
      if (s.levelUp) {
        if (e.key === 'Escape' && !e.repeat) {
          e.preventDefault();
          ctx.command('level-up-continue');
        }
        return;
      }
      const lower = e.key.toLowerCase();
      const shortcut = MENU_SHORTCUTS[lower];
      const inField = !!(e.target as HTMLElement | null)?.closest?.(
        'input, textarea, select',
      );
      if (shortcut && !e.repeat && !ctx.paused() && !s.battle && !inField) {
        e.preventDefault();
        ctx.command(shortcut);
        return;
      }
      if (lower === 'o' && !e.repeat && !ctx.paused() && !inField) {
        ctx.command('options');
        return;
      }
      if (e.key === 'Escape' && !e.repeat) {
        if (ctx.detail.isHudDetailOpen()) {
          ctx.detail.floatDetail(null);
          return;
        }
        ctx.escapeStep();
        return;
      }
      const onButton = (e.target as HTMLElement | null)?.closest?.('button');
      const talk = ctx.talk();
      if (
        ctx.menu() === 'dialogue' &&
        talk &&
        !e.repeat &&
        !ctx.paused() &&
        !ctx.optionsOpen()
      ) {
        const pick = Number(e.key) - 1;
        if (pick >= 0 && pick < talkChoices(talk).length) {
          e.preventDefault();
          ctx.command('dialogue-choose', String(pick));
          return;
        }
        if (
          (lower === 'e' || e.key === ' ' || e.key === 'Enter') &&
          !(onButton && lower !== 'e')
        ) {
          e.preventDefault();
          ctx.command('dialogue-next');
          return;
        }
      }
      const near = ctx.nearby();
      if (
        (lower === 'e' || e.key === ' ' || e.key === 'Enter') &&
        !e.repeat &&
        !ctx.paused() &&
        !ctx.menu() &&
        !ctx.optionsOpen() &&
        !s.battle &&
        near
      ) {
        if (onButton && lower !== 'e') return;
        e.preventDefault();
        if (!ctx.interacting()) ctx.interact();
        else if (lower === 'e' && near.actions[0]) ctx.command(near.actions[0]);
        return;
      }
      if (
        lower === 'e' &&
        !e.repeat &&
        !ctx.paused() &&
        !ctx.menu() &&
        !ctx.optionsOpen() &&
        !s.battle
      ) {
        const door = nearbyDoorway(s);
        if (door) {
          e.preventDefault();
          ctx.movement.stop();
          if (travelReason(s, door.destination)) {
            ctx.setNotice(doorwayHint(s, door.direction));
            ctx.render();
          } else ctx.command('travel', door.destination);
          return;
        }
      }
      if (
        s.battle?.turn === 'player' &&
        (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
      ) {
        const b = s.battle,
          living = b.enemies.filter((v) => v.life > 0),
          at = living.findIndex((v) => v.id === b.selectedTarget),
          next =
            living[
              (at + (e.key === 'ArrowRight' ? 1 : living.length - 1)) %
                living.length
            ];
        if (next) ctx.command('target', next.id);
        e.preventDefault();
        return;
      }
      if (s.battle && !e.repeat && /^[1-9]$/.test(e.key)) {
        const learned = activeSkills.filter((id) => hasSkill(s.player, id));
        const id = learned[Number(e.key) - 1];
        if (id) ctx.command('use', id, s.battle.token);
        return;
      }
      if (
        !ctx.paused() &&
        !ctx.menu() &&
        !s.battle &&
        s.player.classId &&
        ctx.movement.pressKey(e.key)
      ) {
        e.preventDefault();
        ctx.dismissWalkHint();
      }
    },
    options,
  );
  window.addEventListener(
    'keyup',
    (e) => ctx.movement.releaseKey(e.key),
    options,
  );
  window.addEventListener('blur', () => ctx.movement.clearKeys(), options);
  document.addEventListener(
    'visibilitychange',
    () => {
      if (!document.hidden || !ctx.session().player.classId) return;
      ctx.setPaused(true);
      ctx.movement.stop();
      ctx.render();
    },
    options,
  );

  // Hover/focus/long-press detail popover & enemy card hover.
  ctx.detail.bind(abort.signal, {
    inBattle: () => !!ctx.session().battle,
    onHoverEnemy: (id) => ctx.hoverEnemy(id),
  });

  // Panel click delegation.
  ctx.panel.addEventListener(
    'click',
    (e) => {
      if (ctx.detail.consumeSuppressedClick()) return;
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
      if (
        ctx.optionsOpen() &&
        !b &&
        !(e.target as HTMLElement).closest('.options')
      ) {
        ctx.setOptionsOpen(false);
        ctx.render();
        return;
      }
      if (
        b &&
        !b.disabled &&
        (b.getAttribute('aria-disabled') !== 'true' ||
          b.dataset.command === 'use' ||
          b.classList.contains('class-begin') ||
          b.dataset.command === 'buy-item' ||
          b.dataset.command === 'watch-supper')
      )
        ctx.command(
          b.dataset.command!,
          b.dataset.value,
          Number(b.dataset.token),
        );
    },
    options,
  );

  // Drag-and-drop for gear and potion bottles.
  gearDrag(
    ctx.panel,
    (from, to) => {
      ctx.flights.gearDropped = true;
      if (to === 'sell') ctx.command('gear-sell', from.id);
      else if (to === 'bag') ctx.command('gear-off', itemKind(from.id));
      else ctx.command('gear-wear', from.id);
      ctx.flights.gearDropped = false;
    },
    abort.signal,
  );
  bottleDrag(
    ctx.panel,
    (from, to) => {
      if ('type' in from) {
        if (to !== 'table') ctx.command('carry-potion', `${from.type}:${to}`);
      } else if (to === 'table')
        ctx.command('uncarry-potion', String(from.slot));
      else if (ctx.menu() === 'shop') ctx.command('swap-slots');
      else if (!ctx.paused() && swapPotionSlots(ctx.session())) {
        ctx.play('ui-click');
        ctx.render();
      }
    },
    abort.signal,
  );

  // Phaser canvas pointer input (enemy hover, combat targeting, click-to-walk).
  const onPointerMove = (p: Phaser.Input.Pointer) =>
    ctx.hoverEnemy(ctx.combat.enemyAt(ctx.session(), p.x, p.y)?.id ?? null);
  const onPointerDown = (p: Phaser.Input.Pointer, over: unknown[]) => {
    if (over.length) return;
    if (ctx.optionsOpen()) {
      ctx.setOptionsOpen(false);
      ctx.render();
      return;
    }
    const s = ctx.session(),
      fight = s.battle;
    if (fight && !ctx.paused() && fight.turn === 'player') {
      const aimed = ctx.combat.enemyAt(s, p.x, p.y);
      if (aimed) ctx.command('target', aimed.id);
      return;
    }
    if (
      !ctx.paused() &&
      !ctx.menu() &&
      !s.battle &&
      !ctx.celebrating() &&
      s.player.classId
    ) {
      const o = roomObjects(s.world.room, s.world).find(
        (i) => Math.hypot(p.x - i.x, p.y - i.y) < 90,
      );
      ctx.movement.target = o ? standSpot(o) : { x: p.x, y: p.y };
      const room = s.world.room;
      showWalkMarker(
        ctx.scene,
        Phaser.Math.Clamp(
          ctx.movement.target.x,
          roomBounds.left,
          roomBounds.right,
        ),
        Phaser.Math.Clamp(
          ctx.movement.target.y,
          roomArt[room]?.walkTop ?? roomBounds.top,
          roomBounds.bottom,
        ),
      );
      ctx.dismissWalkHint();
    }
  };
  ctx.scene.input.on('pointermove', onPointerMove);
  ctx.scene.input.on('pointerdown', onPointerDown);

  return () => {
    unlockAbort.abort();
    abort.abort();
    ctx.scene.input.off('pointermove', onPointerMove);
    ctx.scene.input.off('pointerdown', onPointerDown);
  };
}
