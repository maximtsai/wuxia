import Phaser from 'phaser';
import { reducedMotion } from '../characters/HumanoidRig';

/**
 * Feedback for a click that sends the player walking: an oval widens and
 * fades on the floor at the destination while a small arrow drops in above
 * it and fades out. A new click replaces the previous marker.
 */
const CREAM = 0xfff0ce,
  INK = 0x1d140c;
const shown = new WeakMap<
  Phaser.Scene,
  { shapes: Phaser.GameObjects.Graphics[]; timer?: Phaser.Time.TimerEvent }
>();

export function showWalkMarker(scene: Phaser.Scene, x: number, y: number) {
  const previous = shown.get(scene);
  if (previous) {
    previous.timer?.remove(false);
    for (const old of previous.shapes) {
      scene.tweens.killTweensOf(old);
      old.destroy();
    }
  }
  const reduced = reducedMotion();

  // On the floor: above the room art, below every character (depth 10+).
  const oval = scene.add.graphics({ x, y }).setDepth(0);
  oval.lineStyle(5, INK, 0.35).strokeEllipse(0, 0, 76, 26);
  oval.lineStyle(2.5, CREAM, 1).strokeEllipse(0, 0, 76, 26);

  // Above everything, pointing down at the spot.
  const arrow = scene.add.graphics({ x, y: y - 30 }).setDepth(30);
  arrow.fillStyle(INK, 0.6).fillTriangle(-10, -13, 10, -13, 0, 1);
  arrow.fillStyle(CREAM, 1).fillTriangle(-7, -11, 7, -11, 0, -2);
  const state: {
    shapes: Phaser.GameObjects.Graphics[];
    timer?: Phaser.Time.TimerEvent;
  } = { shapes: [oval, arrow] };
  shown.set(scene, state);
  const done = (target: Phaser.GameObjects.Graphics) => () => target.destroy();

  if (reduced) {
    // No movement: both simply fade.
    scene.tweens.add({
      targets: [oval, arrow],
      alpha: 0,
      delay: 300,
      duration: 300,
      onComplete: done(oval),
    });
    state.timer = scene.time.delayedCall(620, done(arrow));
    return;
  }
  // Widens for 600 ms, fading only in the second half so the growth reads.
  oval.setScale(0.35);
  scene.tweens.add({
    targets: oval,
    scale: 1.35,
    duration: 600,
    ease: 'Cubic.easeOut',
  });
  scene.tweens.add({
    targets: oval,
    alpha: 0,
    delay: 260,
    duration: 340,
    ease: 'Quad.easeIn',
    onComplete: done(oval),
  });
  arrow.setAlpha(0).setY(y - 46);
  scene.tweens.add({
    targets: arrow,
    alpha: 1,
    y: y - 26,
    duration: 180,
    ease: 'Back.easeOut',
  });
  scene.tweens.add({
    targets: arrow,
    alpha: 0,
    delay: 380,
    duration: 320,
    onComplete: done(arrow),
  });
}
