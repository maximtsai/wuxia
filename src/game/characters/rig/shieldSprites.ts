import Phaser from 'phaser';
import type { ShieldId } from '../../../content/catalog';
import { InkPen } from './pen';
import { drawCracks, type CarriedShieldPose } from './shields';

const textures: Record<ShieldId, string> = {
  woodenShield: 'wooden-shield-side',
  buckler: 'iron-buckler-side',
  compositeShield: 'composite-shield-side',
  spiritWard: 'spirit-ward-side',
  towerShield: 'tower-shield-side',
  bronzeMirror: 'bronze-mirror-side',
  silkVeil: 'mirror-silk-veil-side',
  ironShield: 'iron-shield-side',
  riftAegis: 'rift-glass-aegis-side',
  jadeShield: 'jade-shield-side',
};

export function preloadShieldSprites(scene: Phaser.Scene) {
  const base = `${import.meta.env.BASE_URL}images/combat/shields/`;
  for (const key of Object.values(textures))
    scene.load.image(key, `${base}${key}.png`);
}

export function shieldTexture(scene: Phaser.Scene, id: ShieldId) {
  const key = textures[id];
  return scene.textures.exists(key) ? key : undefined;
}

/** An off-hand sprite between the body ink and the near arm and weapon. */
export class ShieldSprite {
  private readonly outline: Phaser.GameObjects.Image;
  private readonly face: Phaser.GameObjects.Image;
  private readonly front: Phaser.GameObjects.Graphics;
  private readonly pen: InkPen;

  constructor(
    root: Phaser.GameObjects.Container,
    rim: Phaser.GameObjects.Graphics,
    texture: string,
  ) {
    const { scene } = root;
    this.outline = scene.add
      .image(0, 0, texture)
      .setTintMode(Phaser.TintModes.FILL);
    this.face = scene.add.image(0, 0, texture);
    this.front = scene.add.graphics();
    root.addAt(this.outline, root.getIndex(rim) + 1);
    root.add([this.face, this.front]);
    this.pen = new InkPen(this.front, rim);
  }

  hide() {
    this.outline.setVisible(false);
    this.face.setVisible(false);
    this.front.setVisible(false);
  }

  draw(
    texture: string,
    { at, top, size }: CarriedShieldPose,
    cracks: number,
    side: number,
    alpha: number,
    rimWidth: number,
    rimColor: number,
  ) {
    const angle = (top + 180) * side;
    if (this.face.texture.key !== texture) {
      this.face.setTexture(texture);
      this.outline.setTexture(texture);
    }
    const aspect = this.face.width / this.face.height;
    const height = size * 2;
    const width = height * aspect;
    this.face
      .setPosition(at.x * side, at.y)
      .setFlipX(side < 0)
      .setAngle(angle)
      .setDisplaySize(width, height)
      .setAlpha(alpha)
      .setVisible(true);
    if (rimWidth > 0)
      this.outline
        .setPosition(this.face.x, this.face.y)
        .setFlipX(this.face.flipX)
        .setAngle(angle)
        .setDisplaySize(width + 2 * rimWidth, height + 2 * rimWidth)
        .setTint(rimColor)
        .setAlpha(alpha ** 3)
        .setVisible(true);
    this.front.clear().setScale(side, 1).setAlpha(alpha).setVisible(true);
    this.pen.begin(rimWidth, rimColor, false);
    drawCracks(this.pen, at, top, size, cracks, aspect * 0.8);
    this.pen.rimming = rimWidth > 0;
    return this.pen;
  }
}
