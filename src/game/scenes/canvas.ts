import { roomArt } from '../../content/roomArt';
import {
  rooms,
  doorways,
  type RoomId,
  interactables,
} from '../../content/world';
import type Phaser from 'phaser';
import { theme } from '../../content/catalog';
import { drawInkBar, lifeTrailRemainder, overFillRemainder } from './inkBar';
import { encounters } from '../../content/phase2';
import { qiLimit } from '../../core/combat/state';
import type { Session } from '../../core/session';
import type { LiveIntent } from '../characters/stage/combatMapper';

import {
  AIM_Y,
  BAR_Y,
  enemyX,
  FIGHTER_Y,
  floatingUi,
  INTENT_Y,
  MARKS_Y,
  HOVER_NAME_Y,
  enemyReach,
  QI_Y,
  PLAYER_QI_BAR,
  READOUT_TOP,
  readoutScale,
} from '../battleLayout';
import {
  enemyMarks,
  INTENT_BADGE_SIZE,
  markSpots,
  intentBadge,
  playerMarks,
  type FieldMark,
  type IntentBadge,
} from '../ui/fieldMarks';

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
  roomImages: Partial<Record<RoomId, (Phaser.GameObjects.Image | undefined)[]>>;
  /** Labels and UI sprites; cleared and rebuilt on draw. */
  labels: CanvasDecoration[];
  /** Stage title plaque objects, faded independently without rebuilding bars. */
  titleObjects: (Phaser.GameObjects.Image | Phaser.GameObjects.Text)[];
  /** Life a blow has already taken but not yet shown, per fighter. */
  pendingLife(id: string): number;
  liveIntent(id: string): LiveIntent | undefined;
  /** The player can act now: a ring glows under their feet. */
  yourMove: boolean;
  /** Opacity of the stage plaque, which shows as a fight opens, then fades. */
  titleAlpha: number;
}

/**
 * Updates the single reusable enemy hover name text in place so moving the
 * pointer across enemies never tears down and rebuilds the combat canvas.
 */
export function syncHoverLabel(
  label: Phaser.GameObjects.Text,
  session: Session,
  named: string | null,
) {
  const b = session.battle;
  if (!b || !named) {
    label.setVisible(false);
    return;
  }
  const index = b.enemies.findIndex((e) => e.id === named && e.life > 0);
  if (index < 0) {
    label.setVisible(false);
    return;
  }
  const enemy = b.enemies[index],
    x = enemyX(index, b.enemies.length),
    k = readoutScale();
  label
    .setText(enemy.name)
    .setWordWrapWidth(enemyReach(b.enemies.length) * 2)
    .setPosition(x, READOUT_TOP + (HOVER_NAME_Y - READOUT_TOP) * k)
    .setScale(k, k)
    .setVisible(true);
}

/**
 * An enemy's next move as a badge with no words: the icon says what kind of
 * move it is, the badge's size and red rim say how hard it hits, pips count
 * the blows, and a small second icon shows what else it does (a status, a
 * shield bite, a buff). A clone mark means it is aimed at the shadow.
 */
function intentBadgeArt(
  view: CanvasView,
  badge: IntentBadge,
  x: number,
  y: number,
  remaining?: number,
) {
  const size = INTENT_BADGE_SIZE[badge.weight],
    half = size / 2,
    add = <T extends CanvasDecoration>(o: T) => {
      view.labels.push(o);
      return o;
    };
  const ink = add(view.scene.add.graphics());
  if (badge.weight === 'heavy' || remaining !== undefined)
    ink
      .lineStyle(6, remaining === undefined ? 0xbc4432 : 0xf3ce7a)
      .strokeRoundedRect(x - half - 4, y - half - 4, size + 8, size + 8, 10);
  add(
    view.scene.add
      .image(x, y, 'ink-ui', 'button')
      .setDisplaySize(size, size)
      .setAlpha(badge.weight === 'light' ? 0.8 : 1),
  );
  add(
    view.scene.add
      .image(x, y, 'ink-ui', `icon-${badge.icon}`)
      .setDisplaySize(size * 0.6, size * 0.6)
      .setAlpha(badge.weight === 'light' ? 0.8 : 1),
  );
  const corner = (dx: number, icon: string) => {
    const cx = x + dx * (half - 2),
      cy = y + half - 2,
      disc = add(view.scene.add.graphics());
    disc.fillStyle(0x19150f).fillCircle(cx, cy, 19);
    disc.lineStyle(2, 0xead7ad).strokeCircle(cx, cy, 19);
    add(
      view.scene.add
        .image(cx, cy, 'ink-ui', `icon-${icon}`)
        .setDisplaySize(26, 26),
    );
  };
  if (badge.effect) corner(1, badge.effect);
  if (badge.ally) corner(-1, 'clone');
  if (badge.hits > 1) {
    const pips = add(view.scene.add.graphics());
    for (let i = 0; i < badge.hits; i++)
      pips
        .fillStyle(i < (remaining ?? badge.hits) ? 0xead7ad : 0x4b3825)
        .fillCircle(x + (i - (badge.hits - 1) / 2) * 16, y - half - 12, 5.5)
        .lineStyle(1.5, 0x19150f)
        .strokeCircle(x + (i - (badge.hits - 1) / 2) * 16, y - half - 12, 5.5);
  }
}
/** A row of icon-and-number marks centred on `x`: what is in play on a fighter. */
function fieldMarksArt(
  view: CanvasView,
  marks: FieldMark[],
  x: number,
  y: number,
) {
  for (const { mark: m, left } of markSpots(marks, x)) {
    view.labels.push(
      view.scene.add
        .image(left + 13, y, 'ink-ui', `icon-${m.icon}`)
        .setDisplaySize(26, 26),
      view.scene.add
        .text(left + 30, y, m.value, {
          fontFamily: 'Noto Sans, sans-serif',
          fontSize: '22px',
          fontStyle: 'bold',
          color: '#efdfba',
          stroke: '#19150f',
          strokeThickness: 3,
        })
        .setOrigin(0, 0.5),
    );
  }
}
/**
 * What each fighter's Life bar last showed in this fight, so a bar can show
 * for a moment what a blow took (inkBar.ts).
 */
const lifeShown = new Map<
  string,
  { life: number; from: number; at: number; held: boolean }
>();
/** Qi the bar last showed, and where its overcharge layer was running from. */
let qiShown: { value: number; from: number; at: number } | null = null;
let lifeShownFight: object | null = null;
/** Draws the room or battlefield: floor, bars and intents. */
export function drawCanvas(view: CanvasView) {
  const g = view.graphics,
    c = theme.colors,
    s = view.session;
  g.clear();
  const inRoom = !!s.player.classId && !s.battle,
    art = inRoom ? roomArt[s.world.room] : undefined,
    paintedRoom = !!art && !!view.roomImages[s.world.room]?.[0];
  view.labels.forEach((l) => l.destroy());
  view.labels.length = 0;
  view.titleObjects.length = 0;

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
    // The stage name sits top left, over the player's side, where no
    // intent plaque can reach it.
    const title = encounters[b.encounterId].name,
      plaque = Math.min(660, title.length * 20 + 70);
    if (view.titleAlpha > 0) {
      const paper = view.scene.add
        .image(40 + plaque / 2, 74, 'ink-ui', 'paper')
        .setDisplaySize(plaque, 64)
        .setAlpha(view.titleAlpha);
      const heading = label(40 + plaque / 2, 72, title, 34, true).setAlpha(
        view.titleAlpha,
      );
      view.labels.push(paper);
      view.titleObjects.push(paper, heading);
    }
    // "Your turn" without the words: a gold ring under the player's feet
    // while they can act, breathing so it draws the eye.
    if (view.yourMove) {
      const ring = view.scene.add.graphics().setPosition(325, FIGHTER_Y + 3);
      ring.fillStyle(0xe3bf6c, 0.26).fillEllipse(0, 0, 176, 30);
      ring.lineStyle(3, 0xf2d58a, 0.95).strokeEllipse(0, 0, 176, 30);
      view.labels.push(ring);
      if (!document.documentElement.classList.contains('reduced-motion')) {
        const pulse = view.scene.tweens.add({
          targets: ring,
          alpha: { from: 1, to: 0.45 },
          duration: 720,
          yoyo: true,
          repeat: -1,
        });
        ring.once('destroy', () => pulse.remove());
      }
    }
    if (b !== lifeShownFight) {
      qiShown = null;
      lifeShown.clear();
      lifeShownFight = b;
    }
    const still = document.documentElement.classList.contains('reduced-motion');
    const bar = (
      id: string,
      x: number,
      actualLife: number,
      max: number,
      total = 300,
    ) => {
      // Keep the opening edge of the trail through the last scheduled hit.
      const now = view.scene.time.now,
        seen = lifeShown.get(id),
        pending = view.pendingLife(id),
        held = pending > 0,
        life = Math.min(Math.max(max, actualLife), actualLife + pending);
      let from = life,
        at = -Infinity;
      if (seen && life < seen.life) {
        from = seen.held
          ? seen.from
          : seen.life +
            (seen.from - seen.life) * lifeTrailRemainder(now - seen.at);
        at = now;
      } else if (seen && life === seen.life) ({ from, at } = seen);
      lifeShown.set(id, { life, from, at, held });
      drawInkBar(view.scene, view.labels, {
        kind: 'life',
        x,
        y: BAR_Y,
        width: total,
        value: life,
        max,
        lost: still ? undefined : { amount: from - life, age: now - at, held },
        text: total < 240 ? 22 : 25,
      });
    };
    // On a small screen each fighter's bars and marks grow together from
    // just above the marks; an enemy's bar keeps its width so neighbours
    // don't run into each other.
    const k = readoutScale();
    const grow = (from: number, x: number) => {
      if (k === 1) return;
      for (const o of view.labels.slice(from) as unknown as {
        x: number;
        y: number;
        scaleX: number;
        scaleY: number;
        setScale(x: number, y: number): void;
      }[]) {
        o.x = x + (o.x - x) * k;
        o.y = READOUT_TOP + (o.y - READOUT_TOP) * k;
        o.setScale(o.scaleX * k, o.scaleY * k);
      }
    };
    const mine = view.labels.length;
    bar('player', 325, s.player.life, s.player.maxLife);
    // Where the actions float over the field, the player's Qi is a slimmer
    // bar under their Life rather than a figure in a panel.
    if (floatingUi()) {
      // Shorter and slimmer than Life, its left end under Life's.
      // Qi gathered since the bar was last drawn runs out along the second
      // layer from where it stood.
      const now = view.scene.time.now,
        qi = s.player.mana;
      let from = qi,
        at = -Infinity;
      if (qiShown && qi > qiShown.value) {
        from =
          qiShown.value +
          (qiShown.from - qiShown.value) * overFillRemainder(now - qiShown.at);
        at = now;
      } else if (qiShown && qi === qiShown.value) ({ from, at } = qiShown);
      qiShown = { value: qi, from, at };
      drawInkBar(view.scene, view.labels, {
        kind: 'qi',
        x: PLAYER_QI_BAR.x,
        y: QI_Y,
        width: PLAYER_QI_BAR.width,
        value: s.player.mana,
        // Full at your usual amount; what a fight lets you gather past it
        // fills a second layer.
        max: Math.max(1, s.player.maxMana),
        over: qiLimit(s.player) - s.player.maxMana,
        gained: still ? undefined : { from, age: now - at },
        text: 19,
      });
    }
    fieldMarksArt(view, playerMarks(b), 325, MARKS_Y);
    grow(mine, 325);
    if (b.shadow && b.shadow.life > 0) {
      label(515, BAR_Y + 55, `Shadow ${b.shadow.life} Life`, 22);
    }
    b.enemies.forEach((e, i) => {
      const x = enemyX(i, b.enemies.length),
        theirs = view.labels.length;
      bar(
        e.id,
        x,
        e.life,
        e.maxLife,
        (enemyReach(b.enemies.length) * 2 - 14) / k,
      );
      if (e.life)
        fieldMarksArt(view, enemyMarks(e, b.borrowedForceTarget), x, MARKS_Y);
      grow(theirs, x);
      const live = view.liveIntent(e.id);
      const intent = live?.intent ?? b.intents[e.id];
      if (e.life && intent)
        intentBadgeArt(
          view,
          intentBadge(intent, e),
          x,
          INTENT_Y,
          live?.remaining,
        );
      if (b.selectedTarget === e.id && e.life > 0) {
        view.labels.push(
          view.scene.add
            .image(x, FIGHTER_Y + 9, 'ink-ui', 'brush')
            .setDisplaySize(119, 15),
        );
        g.lineStyle(2, 0xead7ad).lineBetween(
          x - 40,
          FIGHTER_Y + 10,
          x + 41,
          FIGHTER_Y + 8,
        );
        const mark = AIM_Y;
        g.fillStyle(0xbc4432).fillTriangle(
          x - 10,
          mark,
          x + 10,
          mark,
          x,
          mark + 12,
        );
        g.lineStyle(2, 0x31241b).strokeTriangle(
          x - 10,
          mark,
          x + 10,
          mark,
          x,
          mark + 12,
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
      if (
        o.actions.length &&
        !o.figures &&
        !art?.props?.some((p) => p.depicts === o.id)
      )
        g.lineStyle(8, c.player).strokeCircle(o.x, o.y, 48);
    if (Object.hasOwn(room.exits, 'up') && !paintedRoom) {
      const { x, y } = doorways.up;
      g.fillStyle(c.floor).fillRect(x - 45, y, 90, 130);
    }
  }
}
