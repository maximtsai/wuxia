# Development tools

Every tool for building and checking the game, in one place. Commands run from
the project folder. Add new tools here when they are made.

## Everyday

| Command              | What it does                                                                                                   |
| -------------------- | -------------------------------------------------------------------------------------------------------------- |
| `npm run dev`        | Dev server with hot reload. Jump links and the rig workshop work here.                                         |
| `npm run check`      | Everything before a commit: types, lint, formatting, unit tests, production build, browser test (about 1 min). |
| `npm test`           | Unit tests only (a few seconds). `npm run test:watch` reruns them on save.                                     |
| `npm run check:docs` | Formatting check for Markdown only, for docs-only changes.                                                     |
| `npm run format`     | Formats every file with Prettier.                                                                              |
| `npm run build`      | Typecheck and production build into `dist/`. `npm run preview` serves it.                                      |
| `npm run test:e2e`   | Build, then the browser test. `npm run test:e2e:run` reuses an existing build.                                 |

## Item tables: `npm run items`

Prints every item's stats from `src/content/data/items.js`, a table per section
(weapons, shields, armour, headGear, draughts, food), with a `seller` column.

```
npm run items                       every section
npm run items -- weapons shields    only those sections
npm run items -- --csv items.csv    one spreadsheet of every item
```

The data file itself is plain JavaScript: a chart script can
`import { weapons } from './src/content/data/items.js'` directly.

## Item values and the item editor

`npm run items:report` writes `item-report.html` (git-ignored): every weapon,
shield, armour and head gear with its stats, an estimated gold value from those
stats, and price ÷ value, flagging items off the price trend. Higher tier items
are meant to be less cost efficient, so each kind's price curve is fitted to its
shop items. The formulas live in `src/content/itemValues.js`.

`npm run items:edit` opens the same tables on the dev server (`items.html`) with
every price and stat editable; values and flags update as you type. Save sends
the changed numbers to `/__items/save` (`vite.config.ts`), which runs the game's
item checks and writes just those numbers into `src/content/data/items.js`,
keeping its comments and layout. Names, new items and shop stock are edited in
the file itself.

## Motion editor: `npm run motions:edit`

Opens `/?motionEditor=1` on the dev server: one keyed combat motion (a strike,
a travel or a gesture from `src/content/data/motions.json`) on a live figure,
eight frames of it below, and a slider with a number box for every channel of
the chosen key and every timing beat.

- Pick the motion, the figure (a class or an enemy's look), the blows (×1–×4)
  and, for melee strikes, the leap in (⇢). Travel motions play carrying an
  attack; approach and withdraw need a nervous figure, which is picked for you.
- Play or pause (space), scrub, or slow it to ½, ¼ or ⅒. ← and → step a
  frame while paused; Shift with them moves to the key before or after.
  Choosing a key pauses on the moment it is posed exactly; clicking a frame
  jumps there.
- A faint fighter stands where the blow lands: one blade's reach past a melee
  strike (the game's stand-off), or where a projectile arrives.
- The chips under the keys list who plays the motion in a fight: the player's
  actions (green) and the enemies, with their moves on hover. An edit changes
  all of them. Click an enemy to show its look, or a player action for a class;
  dimmed enemies have no look of their own.
- Edits show at once. A dimmed slider is a value the file leaves out, shown at
  what it amounts to; a red dot marks a value changed since the file. Double
  click a name to put that value back; ↺ reverts the whole motion. Undo and
  redo (↶ ↷, Ctrl+Z and Ctrl+Y) take back a whole slider drag at a time and
  show the key that changed.
- Save writes only the changed values into `motions.json` through
  `/__motions/save` (`vite.config.ts`), formatted as Prettier would, and the
  page reloads on the saved file. The selection is kept in the address.

The code is `src/dev/motionEditor/`. Edits reach the figures through
`loadMotions` in `strikes/evaluator.ts`, which rebuilds the keyed tables in
place.

## Balance simulator: `npm run sim`

Fights a stage hundreds of times and prints the win rate, average rounds,
Life left after a win and potions drunk. It reports numbers only, so balance
changes never break it.

```
npm run sim -- monster-8                  one stage, all four classes
npm run sim -- monster                    every stage of a portal (human, monster, rift)
npm run sim -- rift-5 --class caster --level 27 --runs 1000
npm run sim -- human --class warrior --offset 0   each stage at its own level
npm run sim -- human-12 --potions 0.35    drink a Life potion below 35% Life
npm run sim -- human --gear none          the Old knife only, no other gear
npm run sim -- human-10 --show-gear       list what each player wore
```

Defaults: the player is one level above the stage, 300 fights per row, seed 1
(same options, same result). `npm run sim -- --help` lists every option.

How the simulated player is built and plays (`src/dev/simulate.ts`):

- Stats grow automatically, and the simulator spends the same Skill Points as a player.
- Gear (`shopGear`): what the player could have bought before the stage, with
  the gold of every campaign stage below its level, from the shops open by
  then (the Rift's only for Rift stages). Slots are bought in order with a
  share of the gold left (weapon half, shield half, armour 60%, head gear the
  rest), each the best piece it can afford and has the Strength for; weapons
  are judged by the class's main kind of attack. The first win's Balanced
  blade is free. `--gear none` turns it off.
- Techniques are learned through connected tree nodes in the order listed in
  `BUILDS` for each class. Spare points go to reachable masteries and other nodes.
- Each turn: a potion when below `--potions`; Heal below 45% Life; otherwise the
  usable action with the highest expected damage (power × hits × targets), and
  Gather Qi instead of a plain Attack when it has it. Menders are targeted
  first, then the enemy with the least Life.

Real players choose better and worse than this, so compare results with each
other (before and after a change, class against class) rather than reading
them as true win rates. Edit `BUILDS` to try a different build.

## Jump links (dev server only)

Add these to the dev server address to start already set up, with no save.
Saving is off while a jump link is in use, so your real saves are safe.
Production builds leave this code out.

| Option                 | Effect                                                                                                                                                       |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `fight=<stage>`        | Straight into a fight: `human-1`…`human-20`, `monster-1`…`monster-10`, `rift-1`…`rift-5`, `practice`.                                                        |
| `class=<id>`           | `warrior` (default), `caster`, `shadow` or `balanced`.                                                                                                       |
| `level=<n>`            | Player level; default 1, or one above the stage with `fight`. Skills follow the simulator's build.                                                           |
| `room=<id>`            | Start in a room: `entry`, `potions`, `human`, `merchant`, `upstairs`, `advanced`, `library`, `statue`, `riftEntry`, `rift`, `monster`, `training`, `ending`. |
| `gold=<n>`             | Set gold.                                                                                                                                                    |
| `unlock=<portal\|all>` | Mark every stage of `human`, `monster`, `rift` or `all` portals cleared.                                                                                     |
| `life=<share>`         | Start hurt: Life as a share of the maximum, e.g. `0.2` (shows the low-Life edge and the potion hint).                                                        |
| `seals=<n>`            | Human Gateway seals broken, 0 to 20. The Gate Guard offers his errand from 10.                                                                               |
| `tea=1`                | A cup of the Tea Lady's tea drunk: +5 Life and Qi over the limit at the next fight.                                                                          |
| `sword=1`              | The Resting Swordsman's sword already given and in the bag.                                                                                                  |
| `wear=<ids>`           | Put on gear by item id, comma-separated, e.g. `buckler` or `ironMace,buckler`. Needs the Strength for it.                                                    |
| `draughts=<ids>`       | Carry up to two draughts, full, in the two slots: `vicious`, `fortify`, `cleansing`, `acceleration`, `fiery` and the others in `items.js`.                   |
| `watch=<step>`         | The Temple Guards' quest: `none`, `hungry`, `supper`, `fed`, then `bet1`, `known1`, `even1` and so on to `settled`.                                          |
| `errand=<step>`        | The errand: `none`, `carrying`, `answered`, `done`, `flask` or `served`.                                                                                     |

Examples:

```
http://localhost:5173/?fight=rift-3&class=caster&level=22
http://localhost:5173/?room=potions&gold=500
http://localhost:5173/?class=shadow&level=15&unlock=all&room=monster
http://localhost:5173/?room=human&seals=10
http://localhost:5173/?room=upstairs&seals=10&errand=carrying
```

A wrong value shows the game's start-up error with the reason. The code is
`src/dev/jump.ts`.

## Screenshots: `npm run shots`

Captures every screen at desktop (1600×900) and phone (390×844) size into
`shots/<date-time>/`, with an `index.html` contact sheet. It reports pictures
only, no pass/fail; use it to compare before and after an art or UI change.
The `shots/` folder is not committed.

```
npm run shots                       everything (about 4–6 minutes)
npm run shots -- rooms fights       only some groups
npm run shots -- menus --desktop    one viewport (or --phone)
```

Groups: `class` (class screen), `rooms` (every room), `menus` (map, journal,
progression, equipment, skills, options), `fights` (the fewest stages that show
every enemy type, each captured on your turn), `rig` (the enemy line-up). It
starts its own dev server, so nothing else needs to be running. Most of the time
goes to loading all room art on every page (see the backlog).

## Rig workshop (dev server)

| Address                         | Shows                                                                                                                                |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `/?rigPreview=1`                | The four class figures, with buttons for every motion.                                                                               |
| `/?rigPreview=1&sheet=<motion>` | One motion frozen at eight moments (`&hits=2`, `&dash=1`, `&step=66`, `&look=spearGuard` to see it on an enemy from its own stance). |
| `/?rigPreview=1&sheet=turn`     | A turn from right to left frozen at eight moments (`&while=run` to turn mid-jog, `&skin=`).                                          |
| `/?rigPreview=1&enemies=1`      | Every enemy type in its look, with buttons that play a motion on all.                                                                |

Details in [character-rig.md](character-rig.md).

## Content editor: `npm run editor`

Opens `editor.html` on the dev server: drag and link skill tree nodes, tune
skill numbers, preview a build. Saving validates and writes
`src/content/data/*.json`. Details in
[technical-design.md](technical-design.md#content-editor).

## UI art atlas: `npm run art:ui`

Rebuilds the shared UI atlas (`public/images/ui/ink-ui.png` and `.json`) from
the drawings in `scripts/ui/ink-art.mjs`. Details in [ui-art.md](ui-art.md).

## Sound effects: `npm run audio:generate` and `npm run audio:review`

Both need keys in `.env` (git-ignored): `ELEVENLABS_API_KEY` to generate and
`GEMINI_API_KEY` for the review notes.

```
npm run audio:generate                    3 versions of every sound in the list
npm run audio:generate -- coins save      only these sounds
npm run audio:generate -- --variants 1    versions per sound
npm run audio:review                      trim, match loudness, Gemini notes, listening page
npm run audio:review -- --no-ai           the same without Gemini
npm run audio:review -- --fresh           ask Gemini again about every version
npm run audio:generate -- eat --new 3     three more versions, numbered after earlier ones
npm run audio:finalize                    copy the picks into public/audio/
```

- **The list** is `scripts/audio/sounds.mjs`: an id, a prompt and a length per
  sound, plus one shared style line. Keep prompts positive; "no music, no
  voices" wording made ElevenLabs return near-silence.
- **Generating** writes `references/audio/candidates/<id>/v<n>.mp3` and skips
  files that exist, so delete a file to replace it. Each result is measured,
  and a near-silent one (peak below −20 dB) is thrown away and retried up to
  three times. Lengths under 1 s are requested as 1 s; the review trims them.
- **Reviewing** writes listening copies to `references/audio/review/`:
  silence trimmed (80 ms of tail kept), 5 ms fade in, 40 ms fade out, average
  loudness matched to −20 dB with a −1 dB ceiling. Gemini 2.5 Pro describes
  each copy and scores its match to the prompt. Treat those notes as a hint:
  Gemini once called a near-silent file "excellent", so the measurements come
  first and your ears decide.
  `level` in the list makes a sound softer or louder than the shared level;
  `startAtHit` trims the lead-in to just before the first loud moment.
- **Picking:** open `/references/audio/review/index.html` on the dev server.
  Sounds still to pick come first; kept ones are pre-selected. Press Pick on
  favourites (several per sound is fine), then **Copy picks** and paste the
  line into the chat. Picks are recorded in `scripts/audio/picks.mjs`;
  versions not kept move to `references/audio/rejected/`.
- **Into the game:** `npm run audio:finalize` copies the picked listening
  copies to `public/audio/`: `<id>.mp3` for one pick, `<id>-1.mp3`,
  `<id>-2.mp3`... for several, and `sounds.json` listing them all.

### Where each sound plays

`src/game/sfx.ts` loads `public/audio/sounds.json` and its files; a sound with
several files plays one at random. The volume follows the sound-effects
preference. Cues live in `SliceScene`: a few at the action that succeeds, the
rest from comparing state between renders (`listen()`).

| Sound                    | Plays when                                                                                                  |
| ------------------------ | ----------------------------------------------------------------------------------------------------------- |
| ui-click                 | a button outside combat made no other sound; also walking off to a service                                  |
| ui-open-popup / ui-close | a menu or object card opens / closes                                                                        |
| ui-open-menu / ui-close  | the top-right options menu opens / closes                                                                   |
| ui-denied                | an action is refused (can't afford, full already, locked door, sealed stair)                                |
| coins                    | gold changes in the rooms (buying, deliveries), unless a service played its own sound                       |
| skill-learn              | a skill tree node is allocated                                                                              |
| level-up                 | the player gains a level (two rising chimes, one of two versions)                                           |
| save                     | a manual save succeeds                                                                                      |
| step-wood                | every 95 units walked, quietly, with varied pitch                                                           |
| door-slide               | the player enters another room                                                                              |
| portal                   | a fight or training starts                                                                                  |
| potion-drink             | a bottle charge is used                                                                                     |
| eat, recover             | eating, recovering at the Keeper                                                                            |
| restore                  | not used yet (the monk's full restore was removed)                                                          |
| swing / qi-cast          | a fighter starts a strike; qi-cast when it deals qi damage or is a bolt                                     |
| hit / hit-heavy          | a physical blow lands; hit-heavy at 40+ damage                                                              |
| qi-hit                   | a qi blow lands                                                                                             |
| block                    | a blow the shield absorbed completely                                                                       |
| dodge                    | an attack is avoided                                                                                        |
| status                   | burn, weaken or silence is applied                                                                          |
| heal / fall / victory    | healing in a fight / a fighter going down / winning                                                         |
| defeat                   | losing a fight                                                                                              |
| class cards              | choosing a class on the start screen: Warrior hit-heavy, Cultivator qi-cast, Windstep dodge, Wanderer swing |

Combat cues are timed by the fight animation in `CharacterStage`, so each
sound lands with its blow rather than when the result is computed. Dev builds log every cue to `window.sfxLog`, so cues can be checked by a
script without listening.

## Music: `npm run audio:music`

Looping themes made with the ElevenLabs music API (key in `.env`, as for sound
effects). Themes and prompts are in `scripts/audio/music.mjs`.

```
npm run audio:music                           two versions of every theme with none yet
npm run audio:music -- combat --new 2         more versions of one theme
npm run audio:music -- --pick temple-v2 combat-v1
                                              level the picks into public/audio/music/
```

- **Candidates:** `references/audio/music/<theme>-v<n>.mp3`.
- **Picking:** `--pick` levels each pick (temple −24 dB mean, combat −22 dB,
  under the sound effects), cuts it just after its loop point and records the
  point in `public/audio/music.json`. The loop point is half a second before
  the last stretch within 10 dB of the track's mean, so a final hit or a
  fade-out is never heard.
- **In the game:** `src/game/music.ts` loads the tracks after the scene starts,
  plays the temple theme in the rooms and on the class screen and the combat
  theme in fights, crossfades 3 s into the opening at each loop point and 1.2 s
  between themes, and lowers the music while paused. Once a track has loaded
  the old procedural ambience (`phaseAudio.ts`) rests. Dev builds expose the
  player as `window.music`; `window.music.playing` lists what plays.

Current picks: temple v2 (loops cleanly on its own), combat v1.
