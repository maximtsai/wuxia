/**
 * Overworld walking loop, keyboard movement state, click-to-walk targets,
 * pending service walks, footsteps, and cached doorway proximity highlights.
 */
import Phaser from 'phaser';
import {
  doorwayInteractRadius,
  doorways,
  nearestInteractable,
  rooms,
  type ExitDirection,
  type Interactable,
} from '../../content/world';
import { move, type Session } from '../../core/session';

/**
 * Game units per footstep: one jog step at full stride (the overworld covers
 * 378 a second, about 3.3 steps), so each sound lands with a foot.
 */
const STRIDE = 113;

const MOVE_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'w',
  'a',
  's',
  'd',
]);

const normalizeKey = (key: string) =>
  key.length === 1 ? key.toLowerCase() : key;

export interface PendingService {
  command: string;
  value?: string;
  spot: { x: number; y: number };
}

export class OverworldMovement {
  target: { x: number; y: number } | null = null;
  pending: PendingService | null = null;
  private keys = new Set<string>();
  private stride = 0;
  private doorwayEls: { el: HTMLElement; dir: ExitDirection }[] = [];

  pressKey(key: string) {
    const normalized = normalizeKey(key);
    if (!MOVE_KEYS.has(normalized)) return false;
    this.keys.add(normalized);
    return true;
  }

  releaseKey(key: string) {
    this.keys.delete(normalizeKey(key));
  }

  clearKeys() {
    this.keys.clear();
  }

  stop() {
    this.target = null;
    this.pending = null;
    this.keys.clear();
  }

  /** Re-caches doorway button references when the exit overlay markup changes. */
  cacheDoorwaySigns(overlay: HTMLElement) {
    this.doorwayEls = Array.from(
      overlay.querySelectorAll<HTMLElement>('[data-direction]'),
      (el) => ({ el, dir: el.dataset.direction as ExitDirection }),
    );
  }

  /**
   * Updates proximity classes on doorway plaques. Returns true if any
   * `doorway-close` class changed (so hint pointers only re-check when needed).
   */
  syncDoorwayHints(position: { x: number; y: number }) {
    let closeChanged = false;
    for (let i = 0; i < this.doorwayEls.length; i++) {
      const { el, dir } = this.doorwayEls[i];
      const { x, y } = doorways[dir];
      const distance = Math.hypot(position.x - x, position.y - y);
      const close = distance < 280;
      if (el.classList.contains('doorway-close') !== close) {
        el.classList.toggle('doorway-close', close);
        closeChanged = true;
      }
      el.classList.toggle('doorway-near', distance < doorwayInteractRadius);
    }
    return closeChanged;
  }

  /** Steps overworld movement for one frame without triggering redundant canvas rebuilds. */
  step(
    session: Session,
    delta: number,
    nearby: Interactable | null,
    hooks: {
      onFootstep(x: number, y: number, detune: number): void;
      onRoomChanged(landmark: string): void;
      onDoorwayCloseChanged(): void;
      onNearbyChanged(): void;
      onArrivePending(pending: PendingService): void;
    },
  ) {
    const x =
        Number(this.keys.has('d') || this.keys.has('ArrowRight')) -
        Number(this.keys.has('a') || this.keys.has('ArrowLeft')),
      y =
        Number(this.keys.has('s') || this.keys.has('ArrowDown')) -
        Number(this.keys.has('w') || this.keys.has('ArrowUp')),
      p = session.position,
      t = x || y ? { x: p.x + x * 100, y: p.y + y * 100 } : this.target;
    if (!t) return;

    const room = session.world.room,
      fromX = p.x,
      fromY = p.y;
    move(session, t.x, t.y, delta / 1000);
    const to = session.position;
    this.stride += Math.hypot(to.x - fromX, to.y - fromY);
    if (this.stride >= STRIDE) {
      this.stride %= STRIDE;
      hooks.onFootstep(to.x, to.y, Phaser.Math.Between(-150, 150));
    }
    if (session.world.room !== room) {
      this.stop();
      hooks.onRoomChanged(rooms[session.world.room].landmark);
      return;
    }
    if (this.syncDoorwayHints(to)) hooks.onDoorwayCloseChanged();
    const near = nearestInteractable(session.world.room, to, session.world);
    if (near !== nearby) hooks.onNearbyChanged();
    const pending = this.pending;
    if (
      pending &&
      Math.hypot(to.x - pending.spot.x, to.y - pending.spot.y) <= 150
    ) {
      this.pending = null;
      hooks.onArrivePending(pending);
      return;
    }
    if (Math.hypot(t.x - to.x, t.y - to.y) < 3) this.target = null;
  }
}
