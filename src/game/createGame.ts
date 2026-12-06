import Phaser from 'phaser';

export const LOGICAL_WIDTH = 1600;
export const LOGICAL_HEIGHT = 900;

/**
 * Only the scene this page needs is downloaded: the rig workshop
 * (`?rigPreview`) and the game are separate chunks.
 */
async function firstScene() {
  // The motion editor saves through the dev server, so builds leave it out.
  if (
    import.meta.env.DEV &&
    new URLSearchParams(location.search).has('motionEditor')
  )
    return (await import('../dev/motionEditor/MotionEditorScene'))
      .MotionEditorScene;
  if (new URLSearchParams(location.search).has('rigPreview'))
    return (await import('./characters/RigPreviewScene')).RigPreviewScene;
  return (await import('./scenes/SliceScene')).SliceScene;
}

export async function createGame(): Promise<Phaser.Game> {
  const scene = await firstScene();
  // Dev-only jump links (docs/tools.md); production builds drop this branch.
  const jump = import.meta.env.DEV
    ? (await import('../dev/jump')).jumpSession(
        new URLSearchParams(location.search),
      )
    : null;
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: LOGICAL_WIDTH,
    height: LOGICAL_HEIGHT,
    backgroundColor: '#130e09',
    scene: [scene],
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: LOGICAL_WIDTH,
      height: LOGICAL_HEIGHT,
    },
  });
  if (jump) game.registry.set('jump', jump);
  return game;
}
