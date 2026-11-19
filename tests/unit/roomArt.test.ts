import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { roomArt, roomArtFiles } from '../../src/content/roomArt';
import { interactables, type RoomId } from '../../src/content/world';

describe('room art table', () => {
  const painted = Object.keys(roomArt) as RoomId[];
  it('lists only images that exist under public/images/rooms', () => {
    for (const id of painted)
      for (const [, path] of roomArtFiles(id))
        expect(existsSync(`public/images/rooms/${path}`), path).toBe(true);
  });
  it('keeps props inside the scene and tied to real room objects', () => {
    for (const id of painted)
      for (const p of roomArt[id]!.props ?? []) {
        expect(p.x - p.width / 2, `${id}/${p.file}`).toBeGreaterThanOrEqual(0);
        expect(p.x + p.width / 2, `${id}/${p.file}`).toBeLessThanOrEqual(1600);
        expect(p.y - p.height / 2, `${id}/${p.file}`).toBeGreaterThanOrEqual(0);
        expect(p.y + p.height / 2, `${id}/${p.file}`).toBeLessThanOrEqual(900);
        if (p.depicts)
          expect(
            interactables[id].some((o) => o.id === p.depicts),
            `${id}/${p.file} depicts ${p.depicts}`,
          ).toBe(true);
      }
  });
});
