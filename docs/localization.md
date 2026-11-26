# Localization

The game is in English, with groundwork for other languages. This page says
how text works, how to add a language, and what still has English in place.

## How text works

- Player-facing text lives in a catalog per language, keyed by id:
  `src/text/en.js` is English, the source language.
- Code asks for text with `t('id', values)` from `src/text/index.ts` and never
  writes English itself. `t` fills `{name}` placeholders from `values`.
- An entry that depends on a count is an object of plural forms (`one`,
  `other`, plus `zero`, `two`, `few` or `many` where the language needs them),
  picked by `{count}` with the browser's plural rules for that language.
- A gold amount is written with `t('gold.amount', { n })` (`goldAmount()` in
  `src/game/ui/currency.ts` does this and adds the coin). The coin icon finds
  amounts by each language's own `gold.amount` pattern, so it works in any
  word order and with grouped digits.
- Ids are checked when the code is type-checked: `t` only accepts ids that
  exist in English.
- Saves store ids, never text, so changing language never affects them.

## Choosing a language

The language is a setting (`language` in `src/platform/preferences.ts`). A new
player gets the browser's language when the game has it, else English. The
choice sets the page's `lang` attribute, which screen readers and the
browser's own line breaking and fonts follow. Settings lists the languages
once there is more than one; changing it redraws the screen at once.

Fonts: every font stack ends in a generic family, so letters Marcellus and
Noto Sans do not have (Chinese, Japanese, Korean and others) come from the
system's fonts.

Dialogue types itself word by word. For scripts written without spaces
(Chinese, Japanese, Thai and others) the words come from the browser's word
breaker for the current language.

## Adding a language

1. Copy `src/text/en.js` to `src/text/<code>.js` (a BCP 47 code such as `de`
   or `ja`), rename the export, and translate the values. Keep every
   `{placeholder}`. Give plural entries the forms the language uses.
2. Register it in `languages` in `src/text/index.ts`.
3. Check it: `catalogIssues('<code>')` lists ids English does not have and
   entries whose placeholders differ. Missing ids are allowed and fall back
   to English, so a partial translation runs.

## Writing new text

New player-facing text goes into `src/text/en.js` with an id, and the code
calls `t`. Build sentences from whole catalog entries with placeholders, not
from fragments joined in code: other languages order words differently.
Follow `docs/writing-style.md` and rule 11 of `gamedesign.md`.

## Still English in place

Moved to the catalog so far: the overworld HUD, the room prompts and cards,
the ☰ menu and pausing, Settings, the walking hint, save messages and gold.

Still written in English where they are used:

- Content: names and descriptions in `src/content/data/*` (items, skills,
  the tree, enemies, balance comments), `src/content/world.ts` (rooms and
  people) and `src/content/dialogue.ts` (all dialogue, about 4,300 words).
- Screens: menus (`src/game/ui/menus.ts`), shops, the equipment panel,
  combat (`src/game/ui/combatPanel.ts`, `combatDetails.ts`, `combatEffects.ts`),
  the class screen, the skill tree, field notes, the encounter summary.
- Messages from the rules: the combat log and refusal reasons in
  `src/core/session.ts` and `src/core/world.ts`.
- Enemy buff stacks are counted under the move's English name
  (`Fighter.stacks`); key them by move id when enemy names are translated.
