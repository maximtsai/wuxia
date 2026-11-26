import { describe, expect, it } from 'vitest';
import { gateGuardLines, talks, type Talk } from '../../src/content/dialogue';
import { encounters } from '../../src/content/phase2';
import { enemyTypes } from '../../src/content/enemies';
import {
  ERRAND_FROM_SEALS,
  interactables,
  newWorld,
  portals,
  type Errand,
} from '../../src/content/world';
import {
  advanceTalk,
  beginTalk,
  chooseTalk,
  talkChoices,
} from '../../src/core/dialogue';
import { dialogueBox } from '../../src/game/ui/dialogueBox';

const offer: Talk = {
  lines: ['Could you carry this for me?', 'I cannot leave my post.'],
  choices: [
    { label: 'I will', effect: 'delivery', then: { lines: ['Thank you.'] } },
    { label: 'Not now' },
  ],
};

describe('a conversation', () => {
  it('shows one line per click and ends after the last', () => {
    let talk = beginTalk('keeper', { lines: ['One.', 'Two.'] });
    expect(talk.line).toBe(0);
    talk = advanceTalk(talk)!;
    expect(talk.talk.lines[talk.line]).toBe('Two.');
    expect(advanceTalk(talk)).toBeNull();
  });
  it('waits on a choice instead of moving on', () => {
    const first = beginTalk('gate-guard', offer);
    expect(talkChoices(first)).toHaveLength(0);
    const last = advanceTalk(first)!;
    expect(talkChoices(last).map((c) => c.label)).toEqual([
      'I will',
      'Not now',
    ]);
    expect(advanceTalk(last)).toBe(last);
  });
  it('answers a choice, runs its command, or simply ends', () => {
    const last = advanceTalk(beginTalk('gate-guard', offer))!;
    const yes = chooseTalk(last, 0);
    expect(yes.effect).toBe('delivery');
    expect(yes.next?.talk.lines).toEqual(['Thank you.']);
    expect(chooseTalk(last, 1)).toEqual({ next: null, effect: undefined });
    // A choice that is not on offer changes nothing.
    expect(chooseTalk(last, 5).next).toBe(last);
    expect(chooseTalk(beginTalk('gate-guard', offer), 0).next?.line).toBe(0);
  });
});

describe('who can be talked to', () => {
  const all = Object.values(interactables).flat();
  it('gives every character with a Talk action something to say', () => {
    for (const o of all.filter((o) => o.actions.includes('dialogue'))) {
      const talk = talks[o.id]?.(newWorld());
      expect(talk?.lines.length, o.id).toBeGreaterThan(0);
    }
  });
  it('has no lines for someone who is not in any room', () => {
    for (const id of Object.keys(talks))
      expect(
        all.some((o) => o.id === id && o.actions.includes('dialogue')),
      ).toBe(true);
  });
});

describe('the gate guard', () => {
  it('has lines for every stage and for when all seals are broken', () => {
    expect(gateGuardLines).toHaveLength(portals.human.count + 1);
    for (const talk of gateGuardLines) {
      // At most two clicks, and each line fits the box.
      expect(talk.lines.length).toBeLessThanOrEqual(2);
      expect(talk.choices).toBeUndefined();
      for (const line of talk.lines) {
        expect(line.length).toBeGreaterThan(10);
        expect(line.length).toBeLessThanOrEqual(120);
      }
    }
  });
  it('names what waits behind each seal from the third stage on', () => {
    // How the guard may refer to each opponent.
    const words: Record<string, RegExp> = {
      'Road Brigand': /brigand/i,
      'Alley Cutpurse': /cutpurse/i,
      'Iron-shirt Disciple': /Iron-shirt/,
      'Spear Guard': /Spear Guard|shield/,
      'Ink Diviner': /Ink Diviner|fire/,
      Herbalist: /Herbalist|healer/,
      'Sword-for-hire': /Sword-for-hire/,
      'Silent Blade': /Silent Blade/,
      Hexer: /Hexer/,
      'Wandering Monk': /Monk/,
      'Masked Duelist': /Duelist/,
      Grandmaster: /Grandmaster/,
      'Gate Captain': /Gate Captain/,
      'Fan Dancer': /Fan Dancer/,
      'Iron Abbot': /Iron Abbot/,
    };
    for (let stage = 3; stage <= portals.human.count; stage++) {
      const said = gateGuardLines[stage - 1].lines.join(' ');
      for (const enemy of encounters[`human-${stage}`].enemies) {
        // An elite goes by its type's name.
        const name = enemyTypes[enemy.type].name;
        expect(words[name], name).toBeDefined();
        expect(said, `stage ${stage}: ${name}`).toMatch(words[name]);
      }
    }
  });
});

describe('the guard’s errand', () => {
  const at = (seals: number, errand: Errand) => {
    const world = newWorld();
    world.cleared.human = seals;
    world.errand = errand;
    return world;
  };
  const guard = (seals: number, errand: Errand) =>
      talks['gate-guard'](at(seals, errand)),
    lady = (errand: Errand) => talks['tea-lady'](at(ERRAND_FROM_SEALS, errand));
  it('is offered from half-way, and declining still gets the hint', () => {
    expect(guard(ERRAND_FROM_SEALS - 1, 'none').choices).toBeUndefined();
    const offer = guard(ERRAND_FROM_SEALS, 'none');
    expect(offer.lines.length).toBeLessThanOrEqual(2);
    expect(offer.lines.join(' ')).toMatch(/Mentor’s Loft/);
    const [yes, no] = offer.choices!;
    expect(yes.effect).toBe('errand');
    expect(yes.then!.lines).toHaveLength(1);
    expect(no.effect).toBeUndefined();
    // The usual hint, after his word on the boss just beaten.
    expect(no.then!.lines.slice(-2)).toEqual(
      gateGuardLines[ERRAND_FROM_SEALS].lines,
    );
    // Still on offer however late the player first talks to him.
    expect(guard(20, 'none').choices).toHaveLength(2);
  });
  it('moves on as each of them finishes speaking', () => {
    // While the letter is on its way he talks about the gate again.
    expect(guard(12, 'carrying')).toBe(gateGuardLines[12]);
    for (const talk of [lady('carrying'), guard(12, 'answered')]) {
      expect(talk.effect).toBe('errand');
      expect(talk.choices).toBeUndefined();
      expect(talk.lines.length).toBeLessThanOrEqual(2);
    }
    expect(guard(12, 'done')).toBe(gateGuardLines[12]);
  });
});

describe('the dialogue box', () => {
  const box = (talk: ReturnType<typeof beginTalk>, fresh = false) =>
    dialogueBox({ talk, name: 'Gate Guard', fresh });
  it('advances on a click anywhere while there is no choice', () => {
    const html = box(beginTalk('gate-guard', offer));
    expect(html).toContain('data-command="dialogue-next"');
    expect(html).not.toContain('dialogue-dim');
    expect(html).not.toContain('dialogue-choices');
    expect(html).toContain('Could you carry this for me?');
    expect(html).toContain('<strong class="dialogue-name">Gate Guard</strong>');
  });
  it('dims the room and offers only the choices when one is asked', () => {
    const html = box(advanceTalk(beginTalk('gate-guard', offer))!);
    expect(html).toContain('class="dialogue choosing"');
    expect(html).toContain('dialogue-dim');
    expect(html).not.toContain('data-command="dialogue-next"');
    expect(html.match(/data-command="dialogue-choose"/g)).toHaveLength(2);
    expect(html).toContain('data-value="1"');
  });
  it('types a new line out word by word, with the whole line for screen readers', () => {
    const html = box(beginTalk('keeper', { lines: ['Rest#  well.'] }), true);
    // The pause mark is never shown, to anyone.
    expect(html).toContain('<span class="visually-hidden">Rest well.</span>');
    expect(html).not.toContain('Rest#');
    expect(html.match(/animation-delay/g)).toHaveLength(2);
  });
});
