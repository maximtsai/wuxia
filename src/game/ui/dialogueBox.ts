import type { ClassId } from '../../content/phase2';
import { voices } from '../../content/dialogue';
import { talkChoices, type TalkState } from '../../core/dialogue';
import {
  npcPresentation,
  type NpcProp,
  type Outfit,
} from '../characters/npcPresentation';
import { characterSkins } from '../characters/poses/stances';
import { button } from './controls';
import { language } from '../../text';

const escape = (text: string) =>
  text.replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!,
  );
const hex = (color: number) => `#${color.toString(16).padStart(6, '0')}`;

/** Seconds between words as a line types itself out. */
export const WORD_SECONDS = 0.075;
/** The brief pause a `#` in a line adds before the next word. */
export const PAUSE_SECONDS = 0.4;
/**
 * The pauses punctuation makes on its own, before the next word: a longer
 * one after the end of a sentence (. ? !), a shorter one after a comma, a
 * colon or a semicolon. Nothing follows the last word of a line.
 */
export const STOP_SECONDS = 0.3,
  COMMA_SECONDS = 0.16;
/** A word that ends a sentence or a clause, closing quotes aside. */
const STOP = /[.?!。！？]["'’”)」』）]*$/,
  COMMA = /[,:;、，：；]["'’”)」』）]*$/;
/** Scripts written without spaces between words. */
const UNSPACED =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
const segmenters = new Map<string, Intl.Segmenter>();
/**
 * A run of text split into the words it is typed in: as it is in languages
 * that put spaces between words, by the language's own word breaks where they
 * do not. Punctuation stays with the word before it; an opening mark, with the
 * word after.
 */
function wordsOf(run: string) {
  if (!UNSPACED.test(run) || typeof Intl.Segmenter !== 'function') return [run];
  const lang = language();
  let segmenter = segmenters.get(lang);
  if (!segmenter)
    segmenters.set(
      lang,
      (segmenter = new Intl.Segmenter(lang, { granularity: 'word' })),
    );
  const words: string[] = [];
  let opening = '';
  for (const { segment, isWordLike } of segmenter.segment(run))
    if (isWordLike) {
      words.push(opening + segment);
      opening = '';
    } else if (words.length) words[words.length - 1] += segment;
    else opening += segment;
  if (opening) words.push(opening);
  return words;
}

/**
 * A line as it is typed: its words, each with the second it appears and
 * whether a space comes before it; the line as read, with the `#` pause
 * marks taken out (they are never shown); and how long the typing takes.
 * Punctuation pauses by itself; `#` is for a beat anywhere else, or a longer
 * one.
 */
export function typedLine(text: string) {
  const words: { text: string; at: number; space: boolean }[] = [];
  let at = 0,
    space = false;
  for (const token of text.split(/(#|\s+)/))
    if (token === '#') at += PAUSE_SECONDS;
    else if (!token.trim()) space = space || (!!token && words.length > 0);
    else
      for (const word of wordsOf(token)) {
        words.push({ text: word, at, space });
        at +=
          WORD_SECONDS +
          (STOP.test(word)
            ? STOP_SECONDS
            : COMMA.test(word)
              ? COMMA_SECONDS
              : 0);
        space = false;
      }
  return {
    words,
    plain: words.map((w) => (w.space ? ' ' : '') + w.text).join(''),
    seconds: words.length ? words[words.length - 1].at + WORD_SECONDS : 0,
  };
}

/**
 * A speaker's portrait: the same ink figure as in the room, head and
 * shoulders, in their headband colour and with what they carry. Drawn here
 * so a new character needs no art. A robed character shows their hair,
 * collar, braid and flower instead of a headband.
 */
/** An armoured guard's portrait: plates, shoulder guards, and their own band. */
function armourPortrait(
  band: string,
  plate: string,
  trim: string,
  pole: string,
) {
  return `<svg class="talk-portrait" viewBox="0 0 120 132" aria-hidden="true">${pole}<path d="M16 132 C19 106 37 95 60 95 C83 95 101 106 104 132 Z" fill="${plate}"/><path d="M40 99 Q60 109 80 99" stroke="${trim}" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="22" cy="111" rx="18" ry="13" fill="${plate}"/><ellipse cx="98" cy="111" rx="18" ry="13" fill="${plate}"/><line x1="60" y1="98" x2="60" y2="80" stroke="#232a31" stroke-width="15" stroke-linecap="round"/><g stroke="${band}" stroke-linecap="round" fill="none"><path d="M36 51 L13 60" stroke-width="5"/><path d="M36 53 L18 73" stroke-width="4"/></g><circle cx="60" cy="56" r="27" fill="#101316"/><path d="M34 51 L86 54" stroke="${band}" stroke-width="9" stroke-linecap="round"/></svg>`;
}
export function talkPortrait(skin: ClassId, prop?: NpcProp, outfit?: Outfit) {
  // Of the robes only the lady's has a portrait: the sage does not talk.
  const robe = outfit?.kind === 'robe' && outfit.cut === 'lady' ? outfit : null;
  if (robe) {
    const top = hex(robe.top),
      trim = hex(robe.trim),
      petals = [0, 1, 2, 3, 4]
        .map((k) => {
          const a = (k * Math.PI * 2) / 5;
          return `<circle cx="${(38 + 6.5 * Math.cos(a)).toFixed(1)}" cy="${(35 + 6.5 * Math.sin(a)).toFixed(1)}" r="5"/>`;
        })
        .join('');
    return `<svg class="talk-portrait" viewBox="0 0 120 132" aria-hidden="true"><g transform="matrix(-1 0 0 1 120 0)"><path d="M35 56 V106 H85 V56 Z" fill="#101316"/><path d="M14 132 C18 106 36 95 60 95 C84 95 102 106 106 132 Z" fill="${top}"/><line x1="60" y1="97" x2="60" y2="80" stroke="#101316" stroke-width="15" stroke-linecap="round"/><path d="M47 97 L60 125 L73 97" stroke="${trim}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M82 70 Q91 98 83 124" stroke="#101316" stroke-width="10" stroke-linecap="round" fill="none"/><rect x="76" y="117" width="14" height="7" rx="3" fill="${trim}"/><circle cx="60" cy="56" r="27" fill="#101316"/><g fill="${trim}">${petals}</g><circle cx="38" cy="35" r="3.5" fill="${hex(robe.tie)}"/></g></svg>`;
  }
  const cloth = hex(characterSkins[skin].cloth),
    watch = outfit?.kind === 'watch' ? outfit : null,
    pole =
      prop === 'spear'
        ? `<line x1="101" y1="132" x2="101" y2="34" stroke="#77543a" stroke-width="6"/><path d="M101 4 L110 34 H92 Z" fill="#d9dde0" stroke="#30251d" stroke-width="2" stroke-linejoin="round"/><rect x="95" y="34" width="12" height="9" rx="2" fill="#b6473c"/>`
        : prop === 'staff'
          ? `<line x1="101" y1="132" x2="101" y2="20" stroke="#77543a" stroke-width="6" stroke-linecap="round"/>`
          : '';
  // A watchman: his mantle across the shoulders and his hat for a headband.
  if (watch)
    return `<svg class="talk-portrait" viewBox="0 0 120 132" aria-hidden="true">${pole}<path d="M16 132 C19 105 37 93 60 93 C83 93 101 105 104 132 Z" fill="${hex(watch.mantle)}"/><path d="M20 126 C40 132 80 132 100 126" stroke="${hex(watch.hem)}" stroke-width="3" fill="none"/><line x1="60" y1="96" x2="60" y2="80" stroke="#232a31" stroke-width="15" stroke-linecap="round"/><circle cx="60" cy="56" r="27" fill="#101316"/><path d="M12.4 48.3 L60 2 L107.6 48.3 Q60 58.6 12.4 48.3 Z" fill="${hex(watch.hat)}"/><g stroke="${hex(watch.rim)}" fill="none" stroke-linecap="round"><path d="M12.4 48.3 Q60 58.6 107.6 48.3" stroke-width="3"/><path d="M44.6 17.4 L34.3 45.7 M60 4.6 L60 52 M75.4 17.4 L85.7 45.7" stroke-width="1.8"/></g></svg>`;
  if (outfit?.kind === 'armour')
    return armourPortrait(
      hex(outfit.band),
      hex(outfit.plate),
      hex(outfit.trim),
      pole,
    );
  return `<svg class="talk-portrait" viewBox="0 0 120 132" aria-hidden="true">${pole}<path d="M20 132 C22 104 38 94 60 94 C82 94 98 104 100 132 Z" fill="#232a31"/><line x1="60" y1="98" x2="60" y2="80" stroke="#232a31" stroke-width="15" stroke-linecap="round"/><g stroke="${cloth}" stroke-linecap="round" fill="none"><path d="M36 51 L13 60" stroke-width="5"/><path d="M36 53 L18 73" stroke-width="4"/></g><circle cx="60" cy="56" r="27" fill="#101316"/><path d="M34 51 L86 54" stroke="${cloth}" stroke-width="9" stroke-linecap="round"/></svg>`;
}

export interface DialogueView {
  talk: TalkState;
  /** The speaker's name as their card shows it. */
  name: string;
  /** Whether this line has just come up, so the box rises once. */
  fresh: boolean;
  /**
   * Seconds since the line began typing: its words appear from there on, so
   * redrawing the box mid-line does not start it again. Infinity (or leaving
   * it out on a line that is not fresh) shows the whole line.
   */
  typed?: number;
}

/**
 * The conversation, laid over the room like a visual novel: the speaker's
 * portrait bottom left, their words along the bottom, and one click anywhere
 * for the next line. When the speaker offers a choice the buttons stand in
 * the middle of the screen and everything else but the box and the top
 * buttons dims (dialogue.css); the click-anywhere surface is then left out,
 * so only a choice moves things on.
 */
export function dialogueBox(view: DialogueView): string {
  const { talk, name } = view,
    line = typedLine(talk.talk.lines[talk.line] ?? ''),
    text = line.plain,
    choices = talkChoices(talk),
    // In a talk shared between figures, each line names who says it.
    who = talk.talk.by?.[talk.line],
    look = npcPresentation[who ?? talk.speaker],
    shown = (who && voices[who]) || name,
    elapsed = view.typed ?? (view.fresh ? 0 : Infinity),
    typing = elapsed < line.seconds;
  // Words appear one after another, with a beat at each pause mark; the
  // whole line is there for screen readers at once, and for everyone when
  // motion is reduced. A word whose moment has passed gets a negative delay,
  // which shows it at once.
  const letters = typing
    ? line.words
        .map(
          (w) =>
            `${w.space ? ' ' : ''}<span style="animation-delay:${(w.at - elapsed).toFixed(3)}s">${escape(w.text)}</span>`,
        )
        .join('')
    : escape(text);
  return `<section class="dialogue${choices.length ? ' choosing' : ''}${view.fresh ? ' fresh' : ''}${typing ? ' typing' : ''}" aria-label="${escape(name)}">${
    choices.length
      ? '<div class="dialogue-dim"></div>'
      : '<button class="dialogue-advance" data-command="dialogue-next" data-value="" aria-label="Continue"></button>'
  }<div class="dialogue-box"><div class="dialogue-portrait">${talkPortrait(look?.skin ?? 'balanced', look?.prop, look?.outfit)}</div><strong class="dialogue-name">${escape(shown)}</strong><p class="dialogue-line" aria-live="polite"><span class="visually-hidden">${escape(text)}</span><span class="dialogue-letters" aria-hidden="true">${letters}</span></p>${
    choices.length
      ? ''
      : '<span class="dialogue-more" aria-hidden="true"></span>'
  }</div>${
    choices.length
      ? `<div class="dialogue-choices" role="group" aria-label="Your answer">${choices
          .map((c, i) => button(c.label, 'dialogue-choose', String(i)))
          .join('')}</div>`
      : ''
  }</section>`;
}
