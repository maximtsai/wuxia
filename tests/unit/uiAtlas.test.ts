import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { skillIcons, weaponFrames } from '../../src/game/icons';
import { statusArt } from '../../src/game/ui/combatEffects';
import { combatArt, combatBackdrop } from '../../src/content/combatArt';
import { encounters } from '../../src/content/phase2';
import { bottleDock } from '../../src/game/bottleDock';
import { newSession } from '../../src/core/session';

const atlas = JSON.parse(
  readFileSync('public/images/ui/ink-ui.json', 'utf8'),
) as {
  frames: Record<
    string,
    { frame: { x: number; y: number; w: number; h: number } }
  >;
  meta: { size: { w: number; h: number } };
};
describe('shipped UI atlas', () => {
  it('matches its PNG and has non-overlapping, in-bounds frames', () => {
    const png = readFileSync('public/images/ui/ink-ui.png');
    expect(png.subarray(1, 4).toString()).toBe('PNG');
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([
      atlas.meta.size.w,
      atlas.meta.size.h,
    ]);
    const frames = Object.entries(atlas.frames);
    for (const [i, [name, { frame: a }]] of frames.entries()) {
      expect(a.x, name).toBeGreaterThanOrEqual(0);
      expect(a.y, name).toBeGreaterThanOrEqual(0);
      expect(a.x + a.w, name).toBeLessThanOrEqual(atlas.meta.size.w);
      expect(a.y + a.h, name).toBeLessThanOrEqual(atlas.meta.size.h);
      for (const [other, { frame: b }] of frames.slice(i + 1))
        expect(
          a.x + a.w <= b.x ||
            b.x + b.w <= a.x ||
            a.y + a.h <= b.y ||
            b.y + b.h <= a.y,
          `${name} overlaps ${other}`,
        ).toBe(true);
    }
    for (const glyph of Object.values(skillIcons))
      expect(atlas.frames[`icon-${glyph}`], glyph).toBeDefined();
    for (const frame of Object.values(weaponFrames))
      expect(atlas.frames[frame], frame).toBeDefined();
    for (const frame of [
      ...Object.keys(statusArt).map((kind) => `icon-${kind}`),
      'icon-shield',
      'icon-guard',
      'icon-damage-up',
      'icon-defense-up',
      'equipment-buckler',
    ])
      expect(atlas.frames[frame], frame).toBeDefined();
  });
  it('ships a wide PNG background for every encounter', () => {
    const files = new Set(
      Object.keys(encounters).map((id) => combatArt[combatBackdrop(id)]),
    );
    expect(files.size).toBe(2);
    for (const file of files) {
      const png = readFileSync(`public/${file}`);
      expect(png.subarray(1, 4).toString(), file).toBe('PNG');
      const width = png.readUInt32BE(16),
        height = png.readUInt32BE(20);
      expect(width, file).toBeGreaterThanOrEqual(1600);
      expect(width / height, file).toBeCloseTo(16 / 9, 2);
    }
  });
  it('keeps exact bottle charges accessible when showing only beads', () => {
    const p = newSession().player;
    p.bottles[0].charges = 1;
    const dock = bottleDock(p);
    expect(dock).toContain('1 of 4 charges');
    expect(dock.match(/data-ui="pip-life"/g)).toHaveLength(1);
    expect(dock.match(/data-ui="pip-empty"/g)).toHaveLength(3);
    p.potionSlots[0] = null;
    expect(bottleDock(p)).toContain('Slot 1: Empty');
  });
});
