import type Phaser from 'phaser';
import { combatArt, combatBackdrop } from '../../content/combatArt';
import { roomArt, roomArtFiles, roomPropKey } from '../../content/roomArt';
import {
  portals,
  rooms,
  type PortalId,
  type RoomId,
  type WorldState,
} from '../../content/world';
import type { Session } from '../../core/types';
import { preloadShieldSprites } from '../characters/rig/shieldSprites';
import { preloadSfx } from '../sfx';

type BackdropId = keyof typeof combatArt;

/**
 * Loads common SFX and equipment art, the UI atlas, the initial room's art,
 * and (for dev fight jump links) that fight's combat backdrop. Every other
 * room and arena loads on demand and prefetches in the background.
 */
export function preloadInitialAssets(
  scene: Phaser.Scene,
  jump?: Session | null,
) {
  preloadSfx(scene);
  preloadShieldSprites(scene);
  const base = import.meta.env.BASE_URL;
  scene.load.atlas(
    'ink-ui',
    `${base}images/ui/ink-ui.png`,
    `${base}images/ui/ink-ui.json`,
  );
  const initialRoom: RoomId = jump?.world.room ?? 'entry';
  for (const [key, path] of roomArtFiles(initialRoom))
    scene.load.image(key, `${base}images/rooms/${path}`);
  if (jump?.battle) {
    const backdrop = combatBackdrop(jump.battle.encounterId);
    scene.load.image(`combat-${backdrop}`, `${base}${combatArt[backdrop]}`);
  }
}

/**
 * Manages lazy, on-demand loading and display objects for painted rooms and
 * combat backdrops. Coordinates safely with Phaser's shared `scene.load` so
 * background music and room prefetches never collide.
 */
export class RoomAssets {
  /** `[background, ...props]` per room, with undefined slots while a file loads. */
  readonly roomImages: Partial<
    Record<RoomId, (Phaser.GameObjects.Image | undefined)[]>
  > = {};
  battleBackground: Phaser.GameObjects.Image | null = null;

  private activeRoom: RoomId | null = null;
  private prefetchedFrom: RoomId | null = null;
  private activeBackdrop: BackdropId | null = null;
  private inBattle = false;
  private showWorld = false;
  private world: WorldState | null = null;
  private pending = new Map<string, string>();
  private inFlight = new Set<string>();
  private keyRooms = new Map<string, Set<RoomId>>();
  private destroyed = false;

  constructor(
    private scene: Phaser.Scene,
    private onReady: () => void,
  ) {
    // Map every texture key to the rooms that display it so completion callbacks
    // know immediately which room sprites can be instantiated.
    for (const id of Object.keys(roomArt) as RoomId[])
      for (const [key] of roomArtFiles(id)) {
        let set = this.keyRooms.get(key);
        if (!set) {
          set = new Set();
          this.keyRooms.set(key, set);
        }
        set.add(id);
      }

    this.scene.load.on('filecomplete', this.onFileComplete, this);
    this.scene.load.on('complete', this.onLoadComplete, this);
  }

  /** Ensures the current room (or combat backdrop) is loaded and prefetches neighbors. */
  sync(s: Session) {
    this.world = s.world;
    this.showWorld = !!s.player.classId;
    this.inBattle = !!s.battle;
    if (s.battle) {
      const backdrop = combatBackdrop(s.battle.encounterId);
      this.activeBackdrop = backdrop;
      this.prefetchedFrom = null;
      this.ensureCombatBackdrop(backdrop);
    } else {
      const room = s.world.room;
      this.activeRoom = room;
      this.ensureRoom(room);
      if (s.player.classId && this.prefetchedFrom !== room) {
        this.prefetchedFrom = room;
        this.prefetchNeighbors(s);
      }
    }
    this.syncVisibility();
  }

  /** Instantiates already-loaded images for `id` and queues any missing textures. */
  ensureRoom(id: RoomId) {
    const art = roomArt[id];
    if (!art) return;
    const base = `${import.meta.env.BASE_URL}images/rooms/`;
    let missing = false;
    for (const [key, path] of roomArtFiles(id))
      if (!this.scene.textures.exists(key)) {
        this.queueImage(key, `${base}${path}`);
        missing = true;
      }
    this.materializeRoom(id);
    if (missing) this.pumpLoader();
  }

  /** Ensures a combat backdrop texture exists and assigns it to `battleBackground`. */
  ensureCombatBackdrop(id: BackdropId) {
    const key = `combat-${id}`;
    if (this.scene.textures.exists(key)) {
      this.attachBattleBackground(key);
      return;
    }
    this.queueImage(key, `${import.meta.env.BASE_URL}${combatArt[id]}`);
    this.pumpLoader();
  }

  /** Prefetches adjacent rooms and the next stage's backdrop for gate rooms. */
  private prefetchNeighbors(s: Session) {
    const room = s.world.room;
    const base = `${import.meta.env.BASE_URL}images/rooms/`;
    for (const next of Object.values(rooms[room].exits) as RoomId[]) {
      for (const [key, path] of roomArtFiles(next))
        if (!this.scene.textures.exists(key))
          this.queueImage(key, `${base}${path}`);
    }
    if (room === 'human' || room === 'monster' || room === 'rift') {
      const portal = room as PortalId;
      const nextStage = Math.min(
        portals[portal].count,
        s.world.cleared[portal] + 1,
      );
      const backdrop = combatBackdrop(`${portal}-${nextStage}`);
      const key = `combat-${backdrop}`;
      if (!this.scene.textures.exists(key))
        this.queueImage(
          key,
          `${import.meta.env.BASE_URL}${combatArt[backdrop]}`,
        );
    } else if (room === 'training') {
      const backdrop = combatBackdrop('wardBasic');
      const key = `combat-${backdrop}`;
      if (!this.scene.textures.exists(key))
        this.queueImage(
          key,
          `${import.meta.env.BASE_URL}${combatArt[backdrop]}`,
        );
    }
    this.pumpLoader();
  }

  private queueImage(key: string, url: string) {
    if (
      this.scene.textures.exists(key) ||
      this.inFlight.has(key) ||
      this.pending.has(key)
    )
      return;
    this.pending.set(key, url);
  }

  private pumpLoader() {
    if (this.destroyed || !this.pending.size || this.scene.load.isLoading())
      return;
    for (const [key, url] of this.pending) {
      if (this.scene.textures.exists(key)) continue;
      this.inFlight.add(key);
      this.scene.load.image(key, url);
    }
    this.pending.clear();
    if (this.inFlight.size) this.scene.load.start();
  }

  private onFileComplete(key: string, type: string) {
    if (this.destroyed || type !== 'image') return;
    this.inFlight.delete(key);
    let activeChanged = false;
    const targetRooms = this.keyRooms.get(key);
    if (targetRooms) {
      for (const id of targetRooms)
        if (id === this.activeRoom) {
          this.materializeRoom(id);
          activeChanged = true;
        }
    }
    if (
      this.inBattle &&
      this.activeBackdrop &&
      key === `combat-${this.activeBackdrop}`
    ) {
      this.attachBattleBackground(key);
      activeChanged = true;
    }
    if (activeChanged) {
      this.syncVisibility();
      this.onReady();
    }
  }

  private onLoadComplete() {
    if (this.destroyed) return;
    this.inFlight.clear();
    if (this.pending.size) this.pumpLoader();
  }

  private materializeRoom(id: RoomId) {
    const art = roomArt[id];
    if (!art) return;
    const props = art.props ?? [];
    const list =
      this.roomImages[id] ??
      (this.roomImages[id] = new Array<Phaser.GameObjects.Image | undefined>(
        props.length + 1,
      ));
    const bgKey = `room-${id}-background`;
    if (!list[0] && this.scene.textures.exists(bgKey))
      list[0] = this.scene.add
        .image(800, 450, bgKey)
        .setDisplaySize(1600, 900)
        .setDepth(-2)
        .setVisible(false);
    for (let i = 0; i < props.length; i++) {
      if (list[i + 1]) continue;
      const p = props[i];
      const key = roomPropKey(id, p);
      if (!this.scene.textures.exists(key)) continue;
      const image = this.scene.add
        .image(p.x, p.y, key)
        .setDisplaySize(p.width, p.height)
        .setDepth(p.behind ? -1 : 10 + (p.sortY ?? p.y + p.height / 2) / 1000)
        .setVisible(false);
      if (p.flipX) image.setFlipX(true);
      list[i + 1] = image;
    }
  }

  private attachBattleBackground(key: string) {
    if (!this.battleBackground)
      this.battleBackground = this.scene.add
        .image(800, 450, key)
        .setDisplaySize(1600, 900)
        .setDepth(-2)
        .setVisible(false);
    else if (this.battleBackground.texture.key !== key)
      this.battleBackground.setTexture(key).setDisplaySize(1600, 900);
  }

  private syncVisibility() {
    const inRoom = this.showWorld && !this.inBattle;
    const world = this.world;
    for (const [id, images] of Object.entries(this.roomImages)) {
      if (!images) continue;
      const visible = inRoom && id === this.activeRoom;
      const props = roomArt[id as RoomId]?.props;
      images.forEach((image, index) => {
        const when = props?.[index - 1]?.when;
        image?.setVisible(
          visible && (!when || (world !== null && when(world))),
        );
      });
    }
    this.battleBackground?.setVisible(this.showWorld && this.inBattle);
  }

  destroy() {
    this.destroyed = true;
    this.scene.load.off('filecomplete', this.onFileComplete, this);
    this.scene.load.off('complete', this.onLoadComplete, this);
    this.pending.clear();
    this.inFlight.clear();
    for (const images of Object.values(this.roomImages))
      images?.forEach((image) => image?.destroy());
    this.battleBackground?.destroy();
    this.battleBackground = null;
  }
}
