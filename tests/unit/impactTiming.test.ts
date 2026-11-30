import { describe, expect, it } from 'vitest';
import {
  fixedDuration,
  impactTimes,
  projectileSpeed,
  strikeTiming,
} from '../../src/game/characters/strikes/timing';

// Blows must land when damage, shake and sound fire; how strikes, stances and
// gestures look is judged by eye.
describe('impact timing', () => {
  it('lands melee blows after the leap in', () => {
    const [times] = impactTimes('attack', 2, { leap: true });
    expect(times[0]).toBeCloseTo(fixedDuration.dash + strikeTiming.attack.wind);
    const [still] = impactTimes('attack', 2);
    expect(times[1] - still[1]).toBeCloseTo(fixedDuration.dash);
  });
  it('lands ranged blows when the projectile reaches each target', () => {
    const [near, far] = impactTimes('bolt', 1, { ranges: [300, 900] });
    const speed = projectileSpeed.bolt!;
    expect(far[0] - near[0]).toBeCloseTo(600 / speed);
    expect(near[0]).toBeCloseTo(strikeTiming.bolt.wind + 300 / speed);
  });
});
