# Working on The Wandering Path

## Tests

- Don't write new tests, unit or browser, unless asked. Fixing existing tests
  that a change breaks is fine.
- Check new work by running the game or with throwaway scripts outside the repo
  instead.
- Tests that remain read balance values from content data. Never pin tuning
  numbers such as costs, EXP, prices or the level curve.

## Authoritative Sources of Truth

Code and authored data always outrank older design notes (`tdd.md`, `docs/*.md`), some of which are
partially out of date. When editing gameplay:

1. Tuning & data live in `src/content/data/` (`balance.js`, `items.js`,
   `skills.json`, `tree.json`) and `src/content/` (`phase2.ts`, `enemies.ts`,
   `world.ts`, `dialogue.ts`, `roomArt.ts`, `combatArt.ts`).
2. Pure game rules live in `src/core/` (zero Phaser/DOM imports).
3. Verify changes with `npm run check` (typecheck, lint, format, unit tests,
   production build, Playwright e2e) and `npm run sim -- <encounter>` for
   combat balance checks. See `docs/tools.md` for all scripts.

## Codebase Architecture Map

- **`src/content/`** — Authored data & schema validation (imported by game, tests, editor, and Node scripts):
  - `data/balance.js`, `data/items.js`, `data/skills.json`, `data/tree.json`, `data/motions.json` (strike key poses and beats, travel and gesture keys)
  - `catalog.ts` (items, foods, potions, theme, O(1) `itemLookup`), `phase2.ts` (skills, classes, encounters, `EXPECTED_ACTIVE_SKILLS` / `EXPECTED_PASSIVE_SKILLS`), `schema.ts` (tree validation & `TreeIndex`), `enemies.ts` (enemy templates & scaling), `world.ts` (rooms, exits, NPCs, quests, shops), `dialogue.ts`, `roomArt.ts`, `combatArt.ts`.
- **`src/core/`** — Pure, headless RPG simulation (must stay Phaser- and DOM-free):
  - `types.ts` (shared state types), `log.ts` (capped battle/world log), `time.ts`, `world.ts` (travel, quests, vendors), `dialogue.ts`, `progression.ts` (stats, levels, equip/sell, tree helpers), `preview.ts`, `services.ts` (rest, food, potions, equip), `movement.ts` (overworld collision & room transitions).
  - `tree/`: `effects.ts` (memoized `treeModifiers`), `allocation.ts` (BFS reachability & node allocation).
  - `combat/`: `events.ts`, `state.ts` (crit chance, shared fighter helpers), `actions.ts` (attack power), `effects.ts` (damage and defense in `hit`, statuses, buffs), `intents.ts`, `turns.ts`, `turnOrder.ts`, `potions.ts`, `playerActions.ts`, `enemyActions.ts`, `lifecycle.ts`, `commands.ts`.
  - `session.ts`: thin public facade re-exporting core session/combat/service/movement APIs.
- **`src/platform/`** — Browser storage, save migration & validation (`save.ts`), preferences & cached vibration (`preferences.ts`), device input/haptics (`device.ts`).
- **`src/game/`** — Phaser 4 rendering, audio, input, and HTML HUD:
  - `scenes/`: `SliceScene.ts` (scene coordinator), `RoomAssets.ts` (on-demand room & combat backdrop loading + neighbor prefetch), `RoomAtmosphere.ts`, `canvas.ts` + `inkBar.ts` (battlefield bars, intents, reusable hover label), `SceneFeedback.ts`, `SceneInput.ts`, `combatController.ts`, `overworldCommands.ts`, `overworldMovement.ts`.
  - `characters/`: `CharacterStage.ts` (rig lifecycle, off-room NPC pruning, combat timeline via `stage/`), `HumanoidRig.ts` (orchestrator), `rig/` (`pen.ts` reusable `InkPen`, `skeleton.ts`, `dustAndCloth.ts`, `weapons.ts`, `propsAndAccessories.ts`, `combatFx.ts`, `nonHumanoid.ts`, `outfits/`), `poses/` (`gaits.ts`, `stances.ts`, `blend.ts`), `strikes/` (`timing.ts`, `keyData.ts`, `evaluator.ts`), `buffs/` (`types.ts`, `shapes.ts`, `particles.ts`, `bursts.ts`, `auras.ts`), `FloatingNotes.ts`, `kinematics.ts`, `inkShapes.ts`.
  - `ui/`: HTML template builders (`combatPanel.ts`, `combatDetails.ts`, `overworldHud.ts`, `menus.ts`, `shops.ts`, `gear.ts`, `doorwaySigns.ts`, `dialogueBox.ts`, `fieldMarks.ts`, `settingsPanel.ts`, `hints.ts`, `feedback.ts`), `detailPopover.ts`, `itemFlights.ts`, `pointerDrag.ts` (`bottleDrag.ts`, `gearDrag.ts`), `walkMarker.ts`, `atlas.ts`.
  - `icons.ts`, `battleLayout.ts`, `classSelection.ts`, `treeScreen.ts`, `music.ts`, `sfx.ts`, `phaseAudio.ts`, `gamepad.ts`.
- **`src/editor/`** — Local skill & tree editor (`editor.html`).
- **`src/dev/`** — Combat simulator (`simulate.ts`), dev jump links (`jump.ts`) and the motion editor (`motionEditor/`, `/?motionEditor=1`).
- **`src/text/`** — UI copy & localization (`en.js`, `index.ts`).

## Where to Make Common Changes

- **Edit skill stats / add a skill**: `src/content/data/skills.json` + `src/content/data/tree.json`; update `EXPECTED_ACTIVE_SKILLS` / `EXPECTED_PASSIVE_SKILLS` in `src/content/phase2.ts` if skill counts change; add icon in `src/game/icons.ts` and combat effect logic in `src/core/combat/playerActions.ts` (plus animation mapping in `src/game/characters/stage/combatMapper.ts` if new).
- **Edit items / prices / balance curves**: `src/content/data/items.js`, `src/content/data/balance.js`, `src/content/catalog.ts`.
- **Edit enemies / encounter waves**: `src/content/enemies.ts`, `src/content/phase2.ts`, enemy AI in `src/core/combat/intents.ts` & `enemyActions.ts`.
- **Edit rooms / NPCs / quests / dialogue**: `src/content/world.ts`, `src/content/roomArt.ts`, `src/content/dialogue.ts`, `src/core/world.ts`, and command glue in `src/game/scenes/overworldCommands.ts`.
- **Edit character visuals / animations**: `src/game/characters/rig/outfits/`, `rig/weapons.ts`, `poses/`, `strikes/`, `buffs/`. Strike key poses, beat timing and travel/gesture keys are data in `src/content/data/motions.json`; rules that vary blows (alternating cuts, later wind-ups, the shuffle) stay in `strikes/keyData.ts`.
- **Edit the title screen**: it is the class-select screen, `src/game/classSelection.ts`, shown by `SliceScene` while the player has no class; there is no separate title scene. The stroke under Begin journey is painted by `src/game/ui/beginFlourish.ts` with the brush engine in `src/game/ui/brush.ts`.
- **Add or change a sound**: recorded effects go through `src/game/sfx.ts` and the generation pipeline in `docs/tools.md`; synthesised cues (ambience, brush) live in `src/game/phaseAudio.ts`. Audio stays locked until the first click or key press, so nothing that plays on page load can be heard.
- **Edit HUD / screens / styles**: `src/game/ui/` and CSS loaded in order by `src/main.ts` (`style.css` → `ink-ui.css` → `service-scenes.css` → `combat-modern.css` → `overworld-modern.css` → `dialogue.css`). Preserve that CSS cascade order.

## Key Invariants & Performance Rules

- Keep `src/core/` completely free of Phaser, DOM, and browser globals so unit tests and `npm run sim` run fast in Node.
- Keep `src/content/data/items.js` and `src/content/itemValues.js` ESM-importable by plain Node (`scripts/items.mjs`, `scripts/item-report.mjs`).
- Avoid per-frame allocations and redundant redraws in `update()`: draw canvas vectors via `InkPen` / `inkShapes.disc()`, pass `steps` to `CharacterStage.tick(delta, steps)` so Fast Combat draws once per frame, and never call `drawCanvas()` from the walking loop or hover handlers.
- Room and combat textures load lazily via `RoomAssets` (only startup assets load in `preload()`); keep shared room props marked `shared: true` in `src/content/roomArt.ts`.
- Attach global drag listeners only while dragging (`pointerDrag.ts`), and clean up all Phaser listeners, DOM nodes, timers, and `rAF` handles on scene `shutdown`.
