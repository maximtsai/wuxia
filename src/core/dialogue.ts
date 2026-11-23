import type { Talk, TalkChoice, TalkEffect } from '../content/dialogue';

/** Where a conversation stands: who is speaking, their talk, the line shown. */
export interface TalkState {
  /** The speaker's object id in the room. */
  speaker: string;
  talk: Talk;
  line: number;
}

export const beginTalk = (speaker: string, talk: Talk): TalkState => ({
  speaker,
  talk,
  line: 0,
});

/** The choices waiting on the player: only with a talk's last line. */
export const talkChoices = (state: TalkState): readonly TalkChoice[] =>
  state.line >= state.talk.lines.length - 1 ? (state.talk.choices ?? []) : [];

/**
 * One click: the next line, or `null` once the talk is over. A talk waiting
 * on a choice stays where it is.
 */
export function advanceTalk(state: TalkState): TalkState | null {
  if (talkChoices(state).length) return state;
  return state.line < state.talk.lines.length - 1
    ? { ...state, line: state.line + 1 }
    : null;
}

/**
 * Picking a choice: the speaker's answer to it if there is one (else the talk
 * is over), and the command the choice runs. An index that is not on offer
 * changes nothing.
 */
export function chooseTalk(
  state: TalkState,
  index: number,
): { next: TalkState | null; effect?: TalkEffect } {
  const choice = talkChoices(state)[index];
  if (!choice) return { next: state };
  return {
    next: choice.then ? beginTalk(state.speaker, choice.then) : null,
    effect: choice.effect,
  };
}
