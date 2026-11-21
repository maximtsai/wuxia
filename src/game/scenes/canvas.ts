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
import { intentIcons } from '../icons';

export type CanvasDecoration =
  | Phaser.GameObjects.Text
  | Phaser.GameObjects.Image
  | Phaser.GameObjects.Rectangle
  | Phaser.GameObjects.Graphics;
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
  view.labels.push(
    view.scene.add
      .image(x, y, 'ink-ui', `icon-${intentIcons[kind]}`)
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
  const label = (x: number, y: number, t: string, size = 26, paper = false) => {
    const text = view.scene.add
      .text(x, y, t, {
        fontFamily: paper ? 'Marcellus, serif' : 'Noto Sans, sans-serif',
        fontSize: `${size}px`,
        color: paper ? '#1d1e1a' : '#efdfba',
        stroke: '#19150f',
        strokeThickness: paper ? 0 : 2,
      })
      .setOrigin(0.5);
    view.labels.push(text);
    return text;
  };
  if (s.battle) {
    const b = s.battle;
    const title = encounters[b.encounterId].name;
    view.labels.push(
      view.scene.add
        .image(800, 88, 'ink-ui', 'paper')
        .setDisplaySize(Math.min(660, title.length * 20 + 70), 64),
    );
    label(800, 86, title, 34, true);
    // Life as a bar with its number; values follow the blow on screen.
    const shown = (id: string, life: number, max: number) =>
      Math.min(max, life + view.pendingLife(id));
    const bar = (x: number, life: number, max: number) => {
      // Same ink frame, dark well, warm red fill and centred values as the HUD.
      view.labels.push(
        view.scene.add
          .image(x, 665, 'ink-ui', 'resource')
          .setDisplaySize(230, 38),
      );
      const fill = view.scene.add.graphics();
      const width = 214 * Math.max(0, Math.min(1, life / Math.max(1, max)));
      if (width > 0) {
        fill
          .fillStyle(0xce5545)
          .fillRoundedRect(x - 107, 653, width, 24, Math.min(4, width / 2));
        if (width > 8)
          fill.fillStyle(0xffe4c0, 0.15).fillRect(x - 103, 655, width - 8, 2);
      }
      view.labels.push(fill);
      label(x, 665, `${life} / ${max}`, 26).setFontStyle('bold');
      view.labels.push(
        view.scene.add
          .image(x - 135, 665, 'ink-ui', 'icon-life')
          .setDisplaySize(25, 25),
      );
    };
    const who = (id: string) =>
      id === 'player'
        ? 'you'
        : id === 'shadow'
          ? 'Shadow'
          : (b.enemies.find((e) => e.id === id)?.name ?? id);
    label(325, 351, classes[s.player.classId!].name, 28);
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
      label(x, 351, e.name, 27).setWordWrapWidth(
        b.enemies.length >= 3 ? 220 : 290,
      );
      bar(x, shown(e.id, e.life, e.maxLife), e.maxLife);
      label(
        x,
        710,
        `${e.shield ? `${e.shield} shield · ` : ''}${e.mana} Qi`,
        23,
      );
      if (e.life && window.innerWidth > 760) {
        const intent = b.intents[e.id];
        view.labels.push(
          view.scene.add
            .image(x, 225, 'ink-ui', 'button')
            .setDisplaySize(232, 100),
        );
        intentIcon(view, intent.kind, x - 89, 211);
        label(x + 15, 209, intent.name, 23).setWordWrapWidth(171);
        label(
          x,
          252,
          `${intent.target === e.id ? 'Self' : `→ ${who(intent.target)}`}${intent.hits && intent.hits > 1 ? `  ×${intent.hits}` : ''}`,
          19,
        );
      }
      if (b.selectedTarget === e.id && e.life > 0) {
        view.labels.push(
          view.scene.add
            .image(x, 629, 'ink-ui', 'brush')
            .setDisplaySize(119, 15),
        );
        g.lineStyle(2, 0xead7ad).lineBetween(x - 40, 630, x + 41, 628);
        g.fillStyle(0xbc4432).fillTriangle(x - 10, 389, x + 10, 389, x, 401);
        g.lineStyle(2, 0x31241b).strokeTriangle(
          x - 10,
          389,
          x + 10,
          389,
          x,
          401,
        );
      }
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
