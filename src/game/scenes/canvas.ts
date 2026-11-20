import { roomArt } from '../../content/roomArt';
import { combatBackdrop } from '../../content/combatArt';

import {
  rooms,
  doorways,
  type RoomId,
  interactables,
} from '../../content/world';
import Phaser from 'phaser';
import { theme } from '../../content/catalog';
import { classes, encounters } from '../../content/phase2';
import type { Session } from '../../core/session';

import { enemyX } from '../battleLayout';
import type { Intent } from '../../core/types';

export type CanvasDecoration =
  | Phaser.GameObjects.Text
  | Phaser.GameObjects.Image
  | Phaser.GameObjects.Rectangle;
export interface CanvasView {
  scene: Phaser.Scene;
  graphics: Phaser.GameObjects.Graphics;
  session: Session;
  /** Background and prop images per painted room (see content/roomArt.ts). */
  roomImages: Partial<Record<RoomId, Phaser.GameObjects.Image[]>>;
  battleBackground: Phaser.GameObjects.Image;
  /** Labels and UI sprites; cleared and rebuilt on every draw. */
  labels: CanvasDecoration[];
  /** Life a blow has already taken but not yet shown, per fighter. */
  pendingLife(id: string): number;
}
/**
 * A small glyph for what an enemy intends: blade, qi orb, cross, shield,
 * rising chevrons (a buff), a hollow orb (drains Qi) or a dash (rests).
 */
function intentIcon(
  view: CanvasView,
  kind: Intent['kind'],
  x: number,
  y: number,
) {
  const glyphs: Record<Intent['kind'], string> = {
    physical: 'blade',
    magic: 'orb',
    heal: 'mend',
    guard: 'ward',
    buff: 'rank',
    drain: 'qi',
    rest: 'meditate',
  };
  view.labels.push(
    view.scene.add
      .image(x, y, 'ink-ui', `icon-${glyphs[kind]}`)
      .setDisplaySize(32, 32),
  );
}
/** Draws the room or battlefield: floor, bars and intents. */
export function drawCanvas(view: CanvasView) {
  const g = view.graphics,
    c = theme.colors,
    s = view.session;
  g.clear();
  const inRoom = !!s.player.classId && !s.battle,
    art = inRoom ? roomArt[s.world.room] : undefined,
    paintedRoom = !!art;
  for (const [id, images] of Object.entries(view.roomImages))
    for (const image of images) image.setVisible(inRoom && id === s.world.room);
  view.battleBackground.setVisible(!!s.battle && !!s.player.classId);
  if (s.battle) {
    const key = `combat-${combatBackdrop(s.battle.encounterId)}`;
    if (view.battleBackground.texture.key !== key)
      view.battleBackground.setTexture(key).setDisplaySize(1600, 900);
  }
  view.labels.forEach((l) => l.destroy());
  view.labels.length = 0;

  if (!s.player.classId) return;
  if (!paintedRoom && !s.battle) {
    g.fillStyle(c.background).fillRect(0, 0, 1600, 900);
    g.fillStyle(c.floor).fillRect(90, 290, 1420, 500);
    g.lineStyle(3, c.line).strokeRect(90, 290, 1420, 500);
  }
  const label = (x: number, y: number, t: string, size = 30) =>
    view.labels.push(
      view.scene.add
        .text(x, y, t, {
          fontFamily: 'Noto Sans, sans-serif',
          fontSize: `${size}px`,
          color: '#f3e7cb',
          stroke: '#19150f',
          strokeThickness: 4,
        })
        .setOrigin(0.5),
    );
  if (s.battle) {
    const b = s.battle;
    label(800, 100, encounters[b.encounterId].name, 38);
    // Life as a bar with its number; values follow the blow on screen.
    const shown = (id: string, life: number, max: number) =>
      Math.min(max, life + view.pendingLife(id));
    const bar = (x: number, life: number, max: number) => {
      // Sized to stay legible when the battlefield shrinks to fit the panel.
      view.labels.push(
        view.scene.add
          .image(x, 665, 'ink-ui', 'resource')
          .setDisplaySize(240, 40),
      );
      view.labels.push(
        view.scene.add
          .rectangle(
            x - 114,
            652,
            228 * Math.max(0, Math.min(1, life / max)),
            26,
            0xce5545,
          )
          .setOrigin(0),
      );
      label(x, 665, `${life}/${max}`, 30);
    };
    const who = (id: string) =>
      id === 'player'
        ? 'you'
        : id === 'shadow'
          ? 'Shadow'
          : (b.enemies.find((e) => e.id === id)?.name ?? id);
    label(325, 340, classes[s.player.classId!].name);
    bar(
      325,
      shown('player', s.player.life, s.player.maxLife),
      s.player.maxLife,
    );
    if (b.playerShield) label(325, 710, `${b.playerShield} shield`, 28);
    if (b.shadow && b.shadow.life > 0) {
      label(515, 720, `Shadow ${b.shadow.life} Life`, 22);
    }
    b.enemies.forEach((e, i) => {
      const x = enemyX(i, b.enemies.length);
      label(x, 340, e.name, 32);
      bar(x, shown(e.id, e.life, e.maxLife), e.maxLife);
      label(
        x,
        710,
        `${e.shield ? `${e.shield} shield · ` : ''}${e.mana} Qi`,
        28,
      );
      if (e.life) {
        const intent = b.intents[e.id];
        label(
          x + 22,
          220,
          `${intent.name}${intent.hits && intent.hits > 1 ? ` ×${intent.hits}` : ''}${intent.target === e.id ? '' : ` → ${who(intent.target)}`}`,
          30,
        );
        const text = view.labels[view.labels.length - 1];
        intentIcon(
          view,
          b.intents[e.id].kind,
          x + 22 - text.width / 2 - 26,
          220,
        );
      }
      if (b.selectedTarget === e.id)
        g.lineStyle(3, c.player).strokeRect(x - 60, 420, 120, 200);
    });
  } else {
    const room = rooms[s.world.room];
    g.lineStyle(2, c.line);
    if (!paintedRoom) {
      for (let y = 410; y < 790; y += 125) g.lineBetween(90, y, 1510, y);
      for (const x of [400, 800, 1200]) g.lineBetween(x, 290, x, 790);
    }
    // Props get a simple mark; their name and actions live on the card.
    for (const o of interactables[s.world.room])
      if (!o.figures && !art?.props?.some((p) => p.depicts === o.id))
        g.lineStyle(8, c.player).strokeCircle(
          o.x,
          o.y,
          o.id === 'well' ? 35 : 48,
        );
    if (Object.hasOwn(room.exits, 'up') && !paintedRoom) {
      const { x, y } = doorways.up;
      g.fillStyle(c.floor).fillRect(x - 45, y, 90, 130);
    }
  }
}
