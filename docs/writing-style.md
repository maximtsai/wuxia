# Writing style

Use this guide for player-facing labels, descriptions, tooltips, tutorials,
dialogue and feedback. Add confirmed preferences to the decision record as the
game develops.

## Help the player act

Write to help the player make a decision or take the next step. A mechanic
description should explain its value to the player, including when or why they
would use it. Naming an effect alone is often not enough.

- Lead with the useful outcome or situation: recovering before a fight,
  restoring two resources at once, or preparing for an enemy's next move.
- Follow with the effect, cost or limitation needed to make that choice.
- Give a clear next step when the player is blocked.
- Avoid prescribing one correct build or promising that an option is always best.

For a tooltip, a useful pattern is **use case, effect, important limit**. Include
only the parts the player needs in that context. A small button can simply name
the action; the nearby description can explain the tradeoff.

## Voice and economy

Use plain, direct language with a calm, practical tone. Address the player as
"you" where helpful, and prefer active verbs and familiar words.

- Keep labels to a few words and most tooltips to one or two short sentences.
  Clarity takes priority over an arbitrary length limit.
- Give each sentence one main job. Remove repeated headings, filler and facts
  already clear from the surrounding UI.
- Avoid jokes, puns, clever turns of phrase, slogans, exaggerated praise and
  cryptic warnings. Do not tease or scold the player for failing.
- Use wuxia flavor in names and brief dialogue. Keep instructions easy to
  understand without knowledge of the setting.
- Character speech is the exception to the plain interface voice: people may
  be conversational and dryly humorous, as the Gate Guard is, as long as any
  hint they give stays accurate and easy to act on. Keep a character to one or
  two lines unless a choice needs setting up.
- Explain unfamiliar terms when first needed. Avoid implementation terms such
  as resolution, allocation state or encounter flags in player-facing copy.

New text goes into the text catalog (`src/text/en.js`) and code reads it with
`t`; see `docs/localization.md`.

## Descriptions and numbers

Outside combat, describe in words, not numbers: what a thing is for and how the
player can affect it. In combat, where exact
mechanics decide a choice, the rest of this section applies.

Explain the practical benefit alongside the rules that affect the decision.
Keep exact costs, charges, durations and requirements visible where they matter.
Use numerals for game values and distinguish current amounts from maximums.

For techniques and equipment, explain their role or useful situation before
listing secondary details. For upgrades, show what changes. For irreversible
choices, state the consequence before the player commits.

Say what a thing does, not what it doesn't. Players assume nothing happens
beyond what is listed, so "Doesn't end your turn", "No cost", "Doesn't stack"
and "No requirements" are filler. Write "Take another action", and leave out a
cost, limit or requirement that isn't there. Keep a "not" only when it is the
effect itself ("Enemies can't heal") or a refusal's reason ("Not enough gold").

Use the game's established names consistently: Life, Qi, Energy and the current
class and technique names. A bottle is the reusable item; charges are its
remaining uses. Avoid switching to mana or calling bottles disposable potions
or kits. Match capitalization to the relevant UI label.

Use the existing gold coin icon in place of the word "gold" in visible UI,
including prices, rewards, prompts and system feedback. Keep amounts readable
and retain "gold" in accessible labels. Character speech keeps the word "gold".

Describe the mechanic as it currently works. Check numbers and conditions
against the implementation when editing copy; these examples do not define
balance or add mechanics.

| Context           | Too little guidance                        | Preferred approach                                                        |
| ----------------- | ------------------------------------------ | ------------------------------------------------------------------------- |
| Empty bottle      | No charges.                                | Refills after gate fights. Training does not refill bottles.              |
| Balance draught   | Restores 30 Life and 30 Qi. Has 2 charges. | Use when both Life and Qi are low. Restores 30 Life and 30 Qi. 2 charges. |
| Food seller       | Food restores Energy.                      | Eat here to recover Energy for more fights.                               |
| Empty potion slot | No bottle assigned.                        | Equip a bottle at the potion seller.                                      |

## Actions, feedback and help

- Start action labels with a clear verb: `Buy bottle`, `Equip`, `Eat`.
  Use familiar navigation labels such as `Map` and `Character` without adding
  decorative wording.
- Show prices and requirements at the point of choice. Explain why an action is
  unavailable and how the player can make it available.
- Make confirmations name the action and its meaningful consequences. Use a
  specific confirmation button rather than `Yes` or `OK`.
- Make feedback state the result. Error messages should give a useful recovery
  step, such as retrying or choosing a different item.
- Introduce help when it becomes relevant. Keep essential rules visible and put
  optional detail in tooltips or help panels. Do not hide costs or permanent
  consequences behind hover.
- Match control hints to the active input method. Touch instructions should not
  depend on hovering, and keyboard hints should use the actual key binding.
- Use ALL CAPS for E-prompt actions, such as `E TALK` and `E BROWSE POTIONS`.
  Other buttons,
  descriptions and help text keep their normal capitalization.

## Labels and separators

Use short, plain labels. Let spacing and layout separate adjacent fields.
Avoid decorative middle dots between a class name and its level, and do not
add ornamental separators just to make a label look styled.

- Use: `Warrior Lv 1`.
- Avoid: `Warrior · Lv 1`.
- Keep punctuation that communicates actual information, such as `85 / 85`,
  `+20 Life`, or punctuation in a sentence.

Apply this preference to new and edited UI labels. Existing copy can be reviewed
as the relevant screen is updated.

## Copy review

Before adding or editing text, check that:

- The player can tell what to do and why it would help.
- The necessary cost, condition or consequence is clear.
- A blocked player has a useful next step.
- Terms and numbers match the current game.
- Each sentence earns its space; flavor and wit do not obscure the instructions.

## Decision record

| Date       | Decision                                                | Reason                                                                                               |
| ---------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 2026-11-19 | Remove the middle dot from the HUD class/level label.   | User prefers the plain label and finds the decorative dot artificial.                                |
| 2026-11-19 | Keep copy short, plain and focused on player decisions. | Explain when and why to use a mechanic, alongside its effects; avoid overly clever or witty writing. |
