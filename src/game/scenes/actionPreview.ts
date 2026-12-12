import type Phaser from 'phaser';
import type { CombatAction } from '../../content/phase2';
import { qiLimit } from '../../core/combat/state';
import { actionInfo, unavailable, type Session } from '../../core/session';
import {
  enemyX,
  FIGHTER_Y,
  QI_Y,
  PLAYER_QI_BAR,
  READOUT_TOP,
  readoutScale,
} from '../battleLayout';
import { inkBarWindow, OVER_PAD } from './inkBar';

const GOLD = 0xf4d38a;

/** A reusable overlay so inspecting an action leaves the battlefield intact. */
export class ActionPreview {
  private marks: Phaser.GameObjects.Graphics;
  private cost: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene) {
    this.marks = scene.add.graphics().setDepth(1);
    this.cost = scene.add
      .text(0, 0, '', {
        fontFamily: 'Noto Sans, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#f4d38a',
        stroke: '#332315',
        strokeThickness: 4,
      })
      .setDepth(1)
      .setOrigin(0, 0.5)
      .setVisible(false);
  }

  sync(session: Session, action: CombatAction | null) {
    const g = this.marks.clear();
    this.cost.setVisible(false);
    const { battle, player } = session;
    if (
      !action ||
      !battle ||
      unavailable(session, action, battle.selectedTarget)
    )
      return;

    const { target, cost } = actionInfo(session, action);
    const mark = (x: number) => {
      g.fillStyle(GOLD, 0.19).fillEllipse(x, FIGHTER_Y + 6, 163, 28);
      g.lineStyle(3, GOLD, 0.96).strokeEllipse(x, FIGHTER_Y + 6, 163, 28);
      g.fillStyle(GOLD, 1).fillTriangle(
        x - 7,
        FIGHTER_Y + 18,
        x + 7,
        FIGHTER_Y + 18,
        x,
        FIGHTER_Y + 26,
      );
    };
    if (target === 'self') mark(325);
    else
      battle.enemies.forEach((enemy, index) => {
        if (
          enemy.life > 0 &&
          (target === 'all' || enemy.id === battle.selectedTarget)
        )
          mark(enemyX(index, battle.enemies.length));
      });

    if (cost <= 0) return;
    const { x: center, width } = PLAYER_QI_BAR;
    const win = inkBarWindow('qi', width);
    // The bar is full at your usual Qi; anything gathered past it is a second
    // layer over the first. What the action spends comes off the top layer
    // first, then the bar beneath.
    const base = Math.max(1, player.maxMana),
      over = Math.max(1, qiLimit(player) - base),
      left = player.mana - cost;
    const scale = readoutScale();
    const y = (row: number) =>
      READOUT_TOP + (QI_Y - win.height / 2 + row - READOUT_TOP) * scale;
    const x = (share: number, row: number) =>
      325 +
      (center -
        width / 2 +
        win.left(row) +
        (win.right(row) - win.left(row)) * share -
        325) *
        scale;
    const span = (start: number, end: number, pad: number, edge: boolean) => {
      if (end <= start) return;
      const top = win.top - pad,
        bottom = win.bottom + pad,
        upper = y(top),
        lower = y(bottom),
        leftTop = x(start, top),
        leftBottom = x(start, bottom),
        rightTop = x(end, top),
        rightBottom = x(end, bottom);
      g.fillStyle(GOLD, 0.34);
      g.fillTriangle(leftTop, upper, rightTop, upper, rightBottom, lower);
      g.fillTriangle(leftTop, upper, rightBottom, lower, leftBottom, lower);
      // The line marks where Qi stands once the action is paid for.
      if (edge)
        g.lineStyle(2 * scale, GOLD, 0.98).lineBetween(
          leftTop,
          upper,
          leftBottom,
          lower,
        );
    };
    // Each layer holds one usual amount; shade what the action takes from
    // each, the top one first.
    for (let tier = Math.ceil(over / base); tier >= 0; tier--) {
      const floor = tier * base;
      span(
        Math.max(0, left - floor) / base,
        Math.min(1, (player.mana - floor) / base),
        tier ? OVER_PAD : 0,
        left >= floor && left < floor + base,
      );
    }
    this.cost
      .setText(`−${cost}`)
      .setPosition(325 + (center + width / 2 + 6 - 325) * scale, y(win.top + 3))
      .setScale(scale)
      .setVisible(true);
  }

  destroy() {
    this.marks.destroy();
    this.cost.destroy();
  }
}
