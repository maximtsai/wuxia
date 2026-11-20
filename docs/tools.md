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
```

Defaults: the player is one level above the stage, 300 fights per row, seed 1
(same options, same result). `npm run sim -- --help` lists every option.

How the simulated player is built and plays (`src/dev/simulate.ts`):

- Stat picks are spread evenly (Strength, Life, Speed, Qi in turn).
- Techniques are learned in the order listed in `BUILDS` for each class, each
  as soon as it is allowed; spare points raise ranks round-robin. No tree nodes.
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

Examples:

```
http://localhost:5173/?fight=rift-3&class=caster&level=22
http://localhost:5173/?room=potions&gold=500
http://localhost:5173/?class=shadow&level=15&unlock=all&room=monster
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

| Address                         | Shows                                                                  |
| ------------------------------- | ---------------------------------------------------------------------- |
| `/?rigPreview=1`                | The four class figures, with buttons for every motion.                 |
| `/?rigPreview=1&sheet=<motion>` | One motion frozen at eight moments (`&hits=2`, `&dash=1`, `&step=66`). |
| `/?rigPreview=1&enemies=1`      | Every enemy type in its look, with buttons that play a motion on all.  |

Details in [character-rig.md](character-rig.md).

## Content editor: `npm run editor`

Opens `editor.html` on the dev server: drag and link skill tree nodes, tune
skill numbers, preview a build. Saving validates and writes
`src/content/data/*.json`. Details in
[technical-design.md](technical-design.md#content-editor).

## UI art atlas: `npm run art:ui`

Rebuilds the shared UI atlas (`public/images/ui/ink-ui.png` and `.json`) from
the drawings in `scripts/ui/ink-art.mjs`. Details in [ui-art.md](ui-art.md).
