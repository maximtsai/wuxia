import { describe, expect, it } from 'vitest';
import { beginBattle, newSession } from '../../src/core/session';
import { selectClass } from '../../src/core/progression';
import { potions } from '../../src/content/catalog';
import { combatPanel } from '../../src/game/ui/combatPanel';

function panel(change?: (s: ReturnType<typeof newSession>) => void) {
  const s = newSession();
  selectClass(s.player, 'warrior');
  beginBattle(s, 'practice');
  change?.(s);
  return combatPanel({
    session: s,
    paused: false,
    settling: false,
    optionsOpen: false,
    combatSpeed: 1,
    audioEnabled: true,
    notice: '',
    pendingLife: () => 0,
  });
}
/** What a player reads on a button: its markup with tags and hidden text removed. */
const visibleText = (html: string) =>
  html
    .replace(/<span class="visually-hidden">.*?<\/span>/g, '')
    .replace(/<kbd.*?<\/kbd>/g, '')
    .replace(/<[^>]+>/g, '')
    .trim();
const buttons = (html: string) =>
  [...html.matchAll(/<button class="skill-button".*?<\/button>/g)].map(
    (m) => m[0],
  );

describe('combat panel', () => {
  it('shows actions as an icon, a cost and pips, with no words', () => {
    const all = buttons(panel());
    expect(all.length).toBeGreaterThan(2);
    for (const button of all) expect(visibleText(button)).toMatch(/^[0-9]*$/);
  });
  it('keeps each action’s name and rules for the detail line and screen readers', () => {
    const attack = buttons(panel()).find((b) =>
      b.includes('data-value="attack"'),
    )!;
    expect(attack).toContain('aria-label="Attack"');
    expect(attack).toContain('&quot;name&quot;:&quot;Attack&quot;');
    expect(attack).toContain('Free physical attack');
    expect(attack).toContain('aria-disabled="false"');
  });
  it('counts a bottle’s charges in pips', () => {
    let left = 0,
      max = 0;
    const html = panel((s) => {
      const bottle = s.player.bottles.find(
        (b) => b.id === s.player.potionSlots[0],
      )!;
      bottle.charges -= 1;
      left = bottle.charges;
      max = potions[bottle.type].charges;
    });
    const slot = buttons(html).find((b) => b.includes('data-value="potion0"'))!;
    expect(slot.match(/<i class="on">/g) ?? []).toHaveLength(left);
    expect(slot.match(/<i>/g) ?? []).toHaveLength(max - left);
  });
  it('says whose turn it is to screen readers only, and has no turn order', () => {
    const html = panel();
    expect(html).toContain('<h2 class="visually-hidden">Your turn</h2>');
    expect(html).not.toContain('turn-order');
    expect(html).not.toContain('→');
  });
  it('marks each read-out so the desktop can leave it to the field', () => {
    const strip = panel().match(
      /<div class="stats combat-stats">.*?<\/div>/,
    )![0];
    expect(strip).toContain('<span class="strip-life">');
    expect(strip).toContain('<span class="strip-qi">');
    // Energy is the one read-out the field does not draw; it shows in
    // training only.
    expect(strip).not.toContain('strip-energy');
  });
  it('keeps the title in view once the fight is over', () => {
    const html = panel((s) => {
      s.battle!.turn = 'victory';
    });
    expect(html).toContain('<h2>Victory</h2>');
  });
});
