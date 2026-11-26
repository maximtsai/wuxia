# Phase 3 technical design

Phases 0–3 are implemented with placeholder geometry and replaceable presentation.
The canonical design is [../tdd.md](../tdd.md). The connected temple and campaign are now playable.

## Architecture

- `core/types.ts`: plain player, fighter, status, and battle state.
- `core/progression.ts`: four classes, derived stats, level choices, prerequisites,
  skill ranks, and transactional respecs.
- `core/session.ts`: the temporary prototype combat/session facade. Randomness is
  injectable; durable combat concerns are being extracted below it.
- `core/combat/turnOrder.ts`: immutable opening-side and fixed-cycle rules.
- `core/combat/actions.ts`: shared provisional power calculation used by previews
  and resolution; move definitions remain replaceable content.
- `core/combat/commands.ts` and `events.ts`: token-checked command dispatch and a
  bounded typed event stream for future presentation, audio, replays, and debugging.
- `content/data/tree.json` and `content/data/skills.json`: editable content, the
  single source of truth for tree nodes and skill numbers. Edit them with
  `editor.html` (see below) or by hand.
- `content/data/items.js`: every item's stats (weapons, shields, armour, head
  gear, draughts, food) and each equipment seller's stock, as plain JavaScript
  data with every field written out, so scripts and charts import it as it is.
  `validateItemData` checks it as the game loads; `content/catalog.ts` types it
  and adds helpers. `npm run items` prints it; `npm run items:report` values
  every piece of gear against its price, and `npm run items:edit` (items.html,
  dev server only) edits the numbers and saves them back.
- `content/data/balance.js`: the tuning knobs that are not item or skill
  stats: the level curve and stat growth, critical hits, Burn and Weaken,
  draught effects, entry Energy, stage rewards, sell share, prices and pays,
  and the wounded pace. Percentages are whole numbers. `validateBalanceData`
  checks it as the game loads; `content/balance.ts` turns it into the named
  constants the rules use (`BURN_SHARE`, `ENTRY_ENERGY`, ...). Rules stay in
  code: the level cap, the 1 Life and 1 Qi after a defeat, the bag size.
- `text/`: player-facing text by id, one catalog per language (`en.js` is the
  source), read with `t('id', values)`; see `docs/localization.md`.
- `content/schema.ts`: content types plus pure validators shared by the game, the
  editor, and the editor's save endpoint.
- `content/tree.ts` and `core/tree/allocation.ts`: loads and validates the tree,
  free origin junctions, connected allocation, reset/refund and pruning support,
  and mastery-group infrastructure. Rules accept an optional tree index so the
  editor can run them against unsaved content.
- `core/tree/effects.ts`: sums allocated nodes' effects. `syncStats`,
  `skillRank`, `effectiveSkill`, action power, and player defense apply them.
- `content/phase2.ts`: classes, 16 active and 3 passive skills (numbers loaded from
  JSON), roster validation, five normal encounters, and three Training Wards.
- `content/catalog.ts`: potion/equipment definitions and theme values.
- `game/scenes/SliceScene.ts`: scene state, input, commands and the frame loop.
  Presentation lives beside it as functions of a small view object:
  `game/ui/combatPanel.ts`, `game/ui/menus.ts`, `game/ui/overworldHud.ts`,
  `game/ui/controls.ts` (buttons, options menu) and `game/scenes/canvas.ts`
  (room and battlefield drawing).
  Canvas resolution is 1600×900 with FIT/CENTER_BOTH; compact screens scroll.
- `platform/save.ts`: explicit versioned validation with injected storage.
- `game/sfx.ts`: recorded sound effects from `public/audio/`; which event plays
  which sound is listed in [tools.md](tools.md#where-each-sound-plays).
- `platform/preferences.ts`: independently stored validated audio, motion,
  screen-shake, fast-combat, outline, vibration and interface-size
  preferences; `applyPreferences` puts the look-and-feel ones on the page root.
  `game/ui/settingsPanel.ts` is the Settings dialog (in the options menu, rooms
  and fights): music and sound sliders, switches, three interface sizes (0.85,
  1, 1.18 times `--ui-scale` and `--panel-scale`) and full screen. It lives
  beside `#interface`, so the panel's re-render never rebuilds a slider mid-drag.
- `game/music.ts`: looping themes with crossfades, see
  [tools.md](tools.md#music-npm-run-audiomusic).
- `platform/device.ts`: on the first touch, full screen and a landscape lock;
  in production, a service worker (`public/sw.js`) keeps an offline copy
  (pages network-first, files cache-first refreshed in the background);
  `buzz()` vibrates behind the Vibration setting (player hit, critical hit,
  final blow, level-up). `public/manifest.webmanifest` makes the game
  installable, full screen and landscape.
- `game/gamepad.ts`: a standard-layout pad drives the game through its own keys
  and focus: the stick and D-pad walk in the rooms and move focus by direction
  elsewhere (staying inside the topmost open layer), A interacts or presses, B
  is Escape, Start the menu, LB/RB step the target in a fight.
- `game/ui/hints.ts`: first-time pointers, a pulsing ring and arrow with no
  words, one at a time and once each (`wandering-path.hints` in
  localStorage): a potion at low Life in a fight, the first fight's Attack,
  unspent skill points, a locked door up close, the first person or object in
  reach, and your two bottle slots on the first visit to the potion seller.

Core modules have no browser or Phaser dependencies.

## Progression

Choose Wanderer, Warrior, Caster, or Shadow. Class selection is permanent; existing
saves can be loaded from the selection screen. Skills opens the shared tree, the
only way to learn techniques; Progression allocates stats or previews a Mentor
respec. Each class origin grants its starter technique at rank 1. Every other
technique has a technique node in its class branch (Warrior lower left, Qi up
top, Windstep lower right), opening at the technique's level; most have a "II"
node that raises them to rank 2. Other classes learn a starter from the "II"
node beside its origin, at rank 2. Each allocated node spends one Skill Point;
`techniqueNode` and `pathTo` in `core/progression.ts` find a technique's node and
the path to it. The skills' `requires` field is no longer used: tree connections
are the prerequisites. Tree node effects (see Content editor) apply to derived
stats and skills once allocated. The passive nodes between origins are still
effect-free placeholders.

Each level requires 50 × current level EXP, grants one stat choice and one Skill
Point, and adds 5 maximum Life, 5 Qi, and 3 Energy. Every fifth level adds 2
Strength, 2 Speed, and another Skill Point. Stat-choice growth differs by class.
Level-ups restore resources; level caps at 99. Respec costs 1 gold per level,
refunds allocations, preserves earned progress and the starter, clamps resources
without healing, and removes incompatible equipment. Previewing does not mutate
state, and empty resets cannot charge gold.

## Combat

- Starting maximum Energy is 50. Walking is free at full speed. Normal entry costs
  20 Energy once (`ENTRY_ENERGY`); Training instead charges 2/3/10 Energy per
  damaging hit. Only food restores Energy (and a level-up).
- Speed decides only whether the player or enemy side opens the encounter; enemies
  win ties. That opening order becomes a fixed turn cycle and is not re-sorted.
  Summons join the following cycle immediately after the player.
- Ordinary attacks always hit. Critical chance is min(40%, 5% + 0.5% × Speed),
  with floored 1.5× damage. No Blind ability or cooldowns are introduced.
- Basic Attack costs no Qi and restores 10 Qi after resolving, capped at Max Qi.
- A skill may declare `uses`, a per-encounter limit. A use is spent once, on a valid
  commit alongside the Qi cost. Uses reset every encounter and never recharge mid-fight. Exhausted buttons stay in place and
  explain "No uses left". Tree `skillModifier` effects with `field: "uses"` add uses
  to limited skills only.
- Avenger costs 0 Qi, has 2 uses, and its base power is 250% of the player's missing
  Life. It replaces normal Strength, weapon, and rank scaling; defense and critical
  hits still apply. It is unavailable at full Life. The `technique-avenger` tree
  node grants it, and its child `avenger-third-use` adds a third use.
- A skill's `percent` field sets Life-based damage that replaces normal scaling.
  Avenger deals `percent` (250) of the player's missing Life. `enemyLife` skills deal
  `percent` of the target's current Life at the moment of the hit. Tree
  `skillModifier` effects with `field: "percent"` raise it, and `noCrit` skills never
  critically strike.
- Cut Down (internal id `split`) costs 30 Qi and hits once for 20% of the target's
  current Life. It cannot crit; defense and shields still apply. The
  `technique-cut-down` node grants it, and its child `cut-down-deeper` raises the
  damage to 25%.
- Actions preview effect/cost/target and require confirmation. Tokens reject stale
  commands. Previewed base power and resolved base power use the same pure
  calculation. Multi-hit/all-target actions pay Qi once; invalid targets spend
  nothing. Enemy turns use a pauseable presentation delay.
- Shields absorb damage before Life; shield-breaking bonuses affect shields only.
  Burn, Weaken, and Silence count affected actor turns. Burn takes 6% of the
  burned fighter's max Life at the end of each of its turns, past defense
  (`BURN_SHARE`; shields still soak it). Shadow Replicate adds an
  ally. Enemy striker/caster/healer behaviors publish intents; changed heal targets
  are announced before resolving. The combat log retains 40 entries.
- Defeat has no retry: you fall back out of the gate with 1 Life and 1 Qi (a
  level-up from banked EXP still restores you), and walk 40% slower while at
  1 Life (`WOUNDED_PACE`). Rewards settle once.
- Wards give 3/5/20 EXP per paid hit, doubled only when the shield was already empty
  before that hit. Shadow hits follow the same rules. Insufficient Energy stops
  further hits. Training retains banked EXP and has no prepared rollback or bonus loot.
- All encounter rewards stay in `battle.earned` until `returnToRoom`. Gold, item
  ownership, win counts and stage clearance commit there alongside EXP. Returning
  applies rewards once, clears the battle, and records a transient `levelUp`
  summary when levels were gained. Training cannot level up or refill resources
  during its hits. Exhaustion ends training when another hit is unaffordable.
- Statuses, Guard, shields, summoned allies, enemy buffs and limited-use counters
  are cleared on exit. Life, Qi and Energy remain persistent except for level-up
  recovery. Every owned bottle refills on return from a non-training fight;
  training preserves bottle charges, including when its EXP grants a level. Fresh encounters and prepared retries
  rebuild their own temporary state. Combat effects never tick in the temple.
- Draughts are bought once and kept; you carry two at most, one per slot. Each
  class starts with one draught of its own in slot 1 (Warrior Vigor, Cultivator
  Qi, Windstep Acceleration, Wanderer Balance). At the seller your two slots sit
  above the table, and the table holds every draught you are not carrying (the Cleansing draught only
  once both slots are filled, or once owned), six
  at most, owned ones marked Owned. Clicking one you do not own asks to buy it;
  one you own (or have just bought) goes into a free slot, or the slots glow and
  ask which bottle to replace, and the bottle flies from the table into its
  slot. Dragging (`ui/bottleDrag.ts`, pointer events, so touch works too) puts
  a draught straight onto a chosen slot (asking to buy it first if it is not
  owned), sets a carried bottle back on the table, or swaps the two slots,
  which decides each bottle's combat button. A replaced bottle goes back on the
  table, still owned. Hovering, focusing or long-pressing a draught or slot
  shows the combat info box. Each drink costs one charge and, except Acceleration,
  the turn. Gate returns refill all owned
  bottles after victory, defeat or retreat. Training, rest, loading, equipment
  changes and battle entry do not refill them.

Damage coefficients, encounter stats, status values, and respec price are
provisional successor balance, not verified original-game formulas. Automated introductory, level-5, and full-campaign balance simulations have been
removed while the design is in flux. Functional tests remain.

## Saves and checks

Saves use one format, `SAVE_VERSION` (9). The game is still in development, so
saves from other builds are not converted: they fail to load and the next save
replaces them.
Saves also record `content`, a hash of `skills.json` and `tree.json`. A save made
against different content loads leniently. Ranks whose prerequisites or levels no
longer hold, and tree nodes that were removed or disconnected, are refunded.
Derived stats are recomputed, and incompatible weapon and shield equipment is
unequipped. Saves with a matching or missing hash keep the strict checks.
Loading never writes, and battle saves are blocked. There are two
slots: the manual save made at the monk (`wandering-path.save`) and one autosave
(`wandering-path.autosave`), written after EXP is applied on return from a won encounter
or any training exit with earned EXP. Each save records `savedAt`; "Continue saved game" loads the newer slot
and offers the other beside it. No platform SDK is introduced.

The build splits into a small entry, a Phaser chunk (about 1.37 MB, cached across
releases since it rarely changes), shared content, and one chunk per first scene:
`createGame` imports either the game or the rig workshop (`?rigPreview`), so each
page downloads only its own. The size warning limit sits just above Phaser, which
cannot be split further, so a warning means Phaser itself grew or a chunk ballooned.

Run `npm run check` for types, lint, formatting, unit tests, production build, and
Chromium browser tests served under a nested URL. The composed check performs one
typecheck and one Vite bundle, then Playwright previews that existing `dist` with
one worker. `npm run test:e2e` is the standalone build-and-browser-test command;
`npm run test:e2e:run` intentionally expects an existing build. For
documentation-only work, use `npm run check:docs` rather than starting the build
and browser suite. Tests cover all 16 actions,
classes, progression, respecs, shields/statuses/summons, Energy, rewards, training,
potions, saves, and retries. Unit tests read balance values from content
data rather than pinning them, so tuning does not break them. The browser suite
is kept to one flow that needs a real page (doorway plaques on a phone layout);
game rules belong in unit tests. On Windows it renders through the GPU. Physical
devices and other browsers remain release validation.

## Phase 3 world and campaign

`content/world.ts` defines the 13-node graph from `layout.png` (12 temple rooms and
one ending), 35 portal stages, and typed world state. `core/world.ts` validates
connected travel, gates, sequential clears, deliveries, and room-specific stock.
The scene displays exits and a schematic map in the same arrangement as the source.
Room objects (`interactables` in `content/world.ts`) show a card with a name,
one-line blurb and actions only while the player stands within
`interactRadius`; E uses the first action and clicking an object walks to its
stand spot. Doorways carry small in-world signs and travel on contact; the map
offers the same free transitions to neighbouring rooms.
The upstairs Mentor hosts respecs. Stat and skill allocation remains portable.

Human Gateway has 20 stages, Monster Portal 10, and Dark Rift 5. Clear each portal
in order, once each: no portal's stages can be replayed, so every portal is a
steady climb. Human 20 unlocks the ending and Rift; Monster remains optional. The
ending permits return to unfinished content. Victory settlement records new
clearance once.

Weapons (`weapons` in the catalog) have six stats: Physical damage and Qi
damage are flat damage added to every physical or Qi attack; Physical scaling and
Qi scaling are a % bonus on the total damage of those attacks (applied last, to
every attack of that kind, before the target's defense); then the Strength needed
to equip it and its price (0 is never sold). Sharp, thin weapons have high
damage and low scaling; blunt ones low damage and high scaling. Physical
and Qi scaling come in steps of 10%. The blades are sharp and the merchant's Scholar's
fan is a sharp Qi weapon; the blunt Oak cudgel (merchant), Iron mace (advanced
shop) and Temple maul (Rift) trade damage for Physical scaling, and the Spirit
orb (Silk Hermit) has little Qi damage but high Qi scaling, so blunt weapons
and the orb pay off on big hits. A weapon's `shieldBreak` is a % more physical
damage to an enemy's shield: the Shieldbreaker (advanced shop) has 50, so it
strips shields faster, and whatever breaks through goes on to Life at the normal
amount.

Human Gateway stages 5, 10, 15 and 20 are bosses, each a single named enemy with
one signature to answer: the Gate Captain (braces, then a huge shield-breaking
sweep), the Fan Dancer (every dance stacks her damage; flurries hit three times),
the Iron Abbot (a bell that Silences, high physical defense) and the
Grandmaster. A boss stage's `reward` is equipment given on the first clear and
shown on its gate card: the Gate captain's sabre, the Iron shield, the
Seal-cutter and the Jade shield. Shields are items (`shields` in the catalog)
that differ by price, a fixed shield amount at the start of each fight, and
the shield's own Physical Defense and Qi Resistance, which protect only the shield; your
own defense protects only your Life, and applies to whatever breaks through a
shield. Higher-level and boss shields add one more bonus
(Max Life, Max Qi or Speed). They do not scale with level. You start with none;
the merchant sells the Wooden shield (Strength 9), Iron buckler (12) and
Composite shield (14), the Forge-smith the Tower shield (Physical Defense) and Bronze mirror (little
shield, high defense), the Silk Hermit the Spirit ward (Qi Resistance), the Rift the Rift-glass aegis, and the
Human 10 and 20 bosses give the Iron and Jade shields. Enemies follow the same rule: their
shields have no defense of their own and soak each blow whole, and an enemy's
defense applies only to what breaks through to its Life.

Gear sits in four equipment slots (`weapon`, `armour`, `shield`, `head` on
`Player`) and an 8-slot bag (`bag`, `BAG_SIZE`) of owned items not being worn.
Everyone starts with the Old knife (3 Physical damage) and nothing else; an
empty weapon slot fights with `BARE_HANDS`. Armour and head gear (`armours`,
`headGear`) add their Physical Defense and Qi Resistance to yours (they protect
your Life, unlike a shield's) and may add Max Life, Max Qi or Speed, as shield
bonuses do. The merchant sells the Silk robe (Qi), the Lamellar coat (heavy)
and the Cloth headband (+2 Speed, +5 Max Qi). The Master Forge has two sellers:
the Forge-smith (iron: blades, the mace, the Shieldbreaker, heavy shields) and
the Silk Hermit, seated at the front (Qi gear: the Willow staff, Talisman
brush, Spirit orb, Spirit ward, Mirror-silk veil, Cloud-silk robe, Crane-feather
mantle, Silk headband and Jade circlet). `shopStock` is
keyed by seller id; the shop opens with the seller the player stands by
(`sellerHere`). `progression.ts` holds the rules:
`wear` swaps a bag item with whatever its slot held, `takeOff` needs a free bag
slot, `sellItem` pays half the price (boss rewards, price 0, are keepsakes),
and `dropTooHeavy` moves worn items to the bag when Strength falls (respec). A
shop stops selling when the bag is full; a boss reward or a respec may still
push it past eight. The first real victory gives the Balanced blade.

Campaign EXP is 50 × suggested level, gold is 12 + 5 × suggested level. Three
behavior archetypes and single/duo/shield variations generate the stage roster.
Values are provisional. Automated class/build campaign simulations are currently removed.

Weapon shops offer basic (30–60 gold), mid-tier in the Master Forge (110–400
gold), and masterwork in the Rift (600–650
gold) stock, with comparisons, ownership, and Strength checks. The first
victory still awards the Balanced blade. Repeatable merchant-to-Library deliveries
pay 35 gold once per parcel; portal rewards remain the primary income source.
The Keeper at Entry offers unlimited full Life and Qi recovery (not Energy) for
a flat 5-gold fee. The full fee is waived if unaffordable, without taking the remaining
gold; already-full or in-combat requests change nothing. The monk only saves.
Food remains a separate partial-recovery option at the provision stand.
There is no refill station. All owned bottles refill free on return from gate
fights; training leaves charges unchanged.

Saves store the validated room, sequential portal clearance counts, active
delivery/count, errand and ending state, plus player progression and equipment.
Manual save/load is available in every room outside combat. Resume positions use the room's safe spawn rather than arbitrary saved
coordinates. No SDK, autosave, or external assets were added.

## Class selection presentation

A separate opening screen precedes the overworld. Four generated portraits in
`public/images/classes/` retain subdued color at rest and full color when selected.
Whole-card buttons preview a class without committing. The selected card lists
its strengths and weaknesses against Wanderer's balanced stats (computed from class
data) and its starting technique; a one-line description sits between the cards
and a centred Begin journey button. Choosing a card updates the screen in place
(`previewClassInPlace`) so CSS can animate it: the name and tagline glide up as
the traits row opens, traits pop in staggered and shrink out together, the check
mark pops, the description fades in, and Begin journey glows once when it first
becomes available. Cards rise in one after another on first arrival. Reduced
motion turns all of this off. Keyboard and touch use the same flow; phones use two rows. World art
remains independent. Balanced is now displayed as Wanderer; its stable save ID
`balanced`, stats, and growth remain unchanged.

Wuxia theme: Warrior (red), Cultivator (icy blue-white), Windstep (yellow),
and Wanderer (jade), displayed in that order. Portraits use rough, bold brushwork
and distinct action poses with averted gazes. UI terminology uses Qi; internal
resource/class keys remain stable for save compatibility.

## Shared-tree design status

The runtime carries and validates the shared tree's structural scaffold: a
central Wanderer origin, specialist origins midway toward their edges, outward
capstone space, bidirectional connections, free origin junctions, connected
allocations, and mastery exclusivity support. Technique nodes for every skill
are in; the passive nodes between origins remain placeholders.
**Skills** in the overworld dock opens the tree screen. It lays out every node
with allocated, available, needs-a-point, and locked states, and a details panel
shows the selected node's effects and the character's total tree bonuses.
The first Skill Point arrives at level 2. The Mentor respec refunds tree nodes
together with stat choices.
Balance is measured with `npm run sim` (see [tools.md](tools.md)), not with
tests; functional tests cover the topology, effects, content validation,
command/event, preference, and persistence foundations.

## Content editor

`npm run editor` starts the dev server and opens `editor.html`, a dev-only page
that is not part of the production build.

- **Tree tab:** drag nodes on a half-unit grid, Shift+click to link or unlink,
  double-click empty space to add a linked node, and edit id, name, kind, region,
  class origin, mastery group, placeholder state, and effects in the inspector.
  Renaming a node updates every reference to it. **Preview build** picks a class
  and level, allocates nodes with the game's own allocation rules, and shows the
  resulting `syncStats` values and skill effects.
- **Skills tab:** tunes names, icons, descriptions, kind, target, effect, Qi cost,
  level, hits, power, and prerequisites. Skill ids are referenced in code, so
  skills cannot be added, renamed, or removed from the editor.
- Validation from `content/schema.ts` runs on every change. Issues link to the
  node or skill involved and block saving. Undo/redo keeps 200 steps.
- Save posts to a `/__editor/save` middleware in `vite.config.ts`. It validates
  again, formats the JSON with Prettier, and writes `src/content/data`. Vite then
  reloads open game tabs. The game also validates content at startup and refuses
  to start on invalid data.

Effect types:

| Type            | Fields                                                    | Applied in                                        |
| --------------- | --------------------------------------------------------- | ------------------------------------------------- |
| `stat`          | `stat`, `amount` (flat)                                   | `syncStats`, action power, player defense         |
| `statPercent`   | `stat`, `percent` (after flat bonuses)                    | same as `stat`                                    |
| `grantSkill`    | `skill`, `rank` (1–10)                                    | `skillRank`: usable if not learned; highest wins  |
| `skillModifier` | `skill`, `field` (cost/power/hits/uses/percent), `amount` | `effectiveSkill`, used by previews and resolution |
| `flag`          | `flag`                                                    | `hasTreeFlag` for rules implemented in code       |

Stats: `strength`, `speed`, `maxLife`, `maxMana`, `maxEnergy`, `defense`,
`qiDefense`, `physicalPower`, `qiPower`. Granted ranks do not satisfy
prerequisites for learning skills with Skill Points.

## Market room and overworld HUD

Painted rooms are data: `src/content/roomArt.ts` lists each room's props, and the
scene loads `public/images/rooms/<room id>/background.png` plus those props for
every room in the table. Rooms not listed keep the placeholder floor.
`tests/unit/roomArt.test.ts` checks the listed files exist. The brief for
generating the remaining rooms is `docs/art-brief.md`.

The Provision Hall (`potions`) uses local assets in `public/images/rooms/potions/`:
`background.png`, `potion-table.png`, and `food-table.png`. The former tonic
station has been removed from room data, interactions and shipped assets.
The props retain transparency and are layered in front of seller characters.
Potion seller is on the left and food seller on the right. The market walking area begins at y=490, keeping the player in
front of counters while leaving all three exits reachable.

The UI shows only what the immediate situation needs, and stays navigable by mouse
or touch alone. The overworld has a compact HUD (a thin EXP bar under the level, Life, Qi and
Training Energy), a
centered room title, and gold plus a labelled ☰ Menu button top right. Map,
Journal, Character, Equipment, Skill tree and Pause live in that menu (O toggles
it; M/J/C/I/K and Esc still work directly; any click outside closes it).
While stat choices or Skill Points are unspent the HUD portrait glows and opens
where they go (Character first, then the Skill tree). Life, Qi and Energy only
explain themselves on hover, focus or tap; the box sits under the HUD. Interaction cards have a × close button.
Two compact bottle slots with charge pips sit in the player panel under Life, Qi and Energy, keeping the bottom-centre doorway clear, showing Empty when a slot has no bottle; dragging one onto the other slot swaps them; drinking is still a combat
action. In combat the panel treats every word as weight: it shows the player's
Qi and the actions, and almost nothing is written. An action button is a tile
with its icon, its Qi cost and pips for bottle charges or uses left; its name,
what it does and, when it cannot be used, why, appear in the detail line on
hover, focus or long-press (a cost the player cannot pay also reads red). The
target is the enemy marked on the field, chosen by clicking it or with the left
and right arrow keys. Whose turn it is shows as a breathing gold ring under the
player while they can act and in the greyed buttons otherwise; the turn title
is kept for screen readers and shown only for Paused, Victory and Defeat. There
is no turn-order line. The log and the menu are icon buttons. Both potion slots always
appear: filled ones show charges and can be drunk even at full Life and Qi
(potions may gain other effects); empty ones point to the potion seller. Pause
and Retreat sit behind ☰ and the full log is collapsed. Hovering, focusing or
long-pressing (touch) an action shows its details in place of the latest log line.
Conversations play like a visual novel. Talking to a character (the `dialogue`
command, which is also the `dialogue` menu state, so pause, movement and Esc
behave as for any menu) opens a box along the bottom of the room with the
speaker's portrait at its left end and their name on a tab; a click anywhere,
or E, Space or Enter, brings the next line, and the last click closes it. What
people say lives in `content/dialogue.ts`: a `Talk` is a few lines, optionally
ending in choices, each of which may run a scene command (`effect`, such as
opening the Character screen or accepting a job) and lead into a further talk
(`then`). `talks` maps a character's object id to a function of the world
state, so lines can follow progress. `core/dialogue.ts` is the pure state
(`beginTalk`, `advanceTalk`, `chooseTalk`) and `ui/dialogueBox.ts` the markup,
including the portrait, which is drawn as SVG from the character's headband
colour and held object, so a new speaker needs no art. When a choice is on
offer its buttons stand in the middle of the screen (number keys pick one),
the click-anywhere surface is left out, and a dim covers everything except the
box, the choices and the top-right buttons (`ui/dialogue.css`). A new line
types itself out word by word (`typedLine`, `WORD_SECONDS`). Punctuation
pauses by itself: longer after the end of a sentence (`STOP_SECONDS`), shorter
after a comma, colon or semicolon (`COMMA_SECONDS`). A `#` in a line adds a
further brief pause (`PAUSE_SECONDS`) before the next word and is never shown. A
click while a line is still typing shows the rest of it at once; the next
click moves on. The scene keeps when the line began, so a redraw mid-line
carries on from where the typing had reached. The Gate Guard
beside the Human Gateway uses this: `gateGuardLines` has one two-line talk per
stage, chosen by how many seals are broken, a greeting first, a welcome back
second and from the third on a hint about the opponents behind the next seal
(a unit test checks each hint against that stage's enemies). Just after each
boss, at 5, 10 and 15 seals, a line from `gateGuardReactions` comes first: what
he thinks of the player, which rises. Once he has come up to the Mentor's Loft
he thanks the player for the errand, and asked again offers a cup. The Resting
Swordsman on the mat in the same room speaks to the player's level instead:
`talks` functions also receive a `TalkContext` (level, potion slots filled, and
how often this speaker has been heard this session, which the scene counts).
`swordsmanLines` covers potions at level 1, skill points at 2, Energy at 3,
enemy intents at 4, the fifth-level bonus point and the Mentor's refund at 5,
and a send-off after that; at level 1, asked again, he remarks on whether one
potion slot is filled or both. He is burned out: the advice comes as
critique and as what the last novice got wrong, in short plain sentences, and
from level 5 he warms a little and encourages. When all twenty seals are
broken he is replaced by `swordsman-rested` (the same `when` mechanism as the
Gate Guard): turned to face the room, in the `lounge` pose with one leg
stretched out, congratulating the player and saying that he sits because his
leg was ruined behind the gate. His last line hints that the novices of his
warnings were himself. Two talks set that up on the way: from ten seals and
from fifteen he has something new to say, once a visit (`swordsmanTen`,
`swordsmanFifteen`), a slip of "When I..." and then where the last novice
fell. The ending talk closes with the `gift` effect: `swordGift()` in
`core/world.ts` puts his sword (`SWORDSMAN_GIFT`, a weapon that is never sold)
in the bag and sets `world.swordGiven`, which is what the talk and the
sword on his mat go by; leaving the talk early changes nothing. Where two
people in one room can be talked to (the Mentor and the Tea Lady), the one the
player stands beside answers: a service command goes to whoever in reach
offers it, and only otherwise walks the player to the first in the room who
does. The Gate Guard's errand is the first quest built on this. `world.errand`
steps through `none`, `carrying`, `answered` and `done`, and `errand()` in
`core/world.ts` takes one step per call, each only in the room of the person
concerned: once `ERRAND_FROM_SEALS` seals are broken the guard's talk becomes
an offer (declining leads into his usual hint), accepting hands over his
letter, the Tea Lady takes it and sends back an answer, and the guard pays
`ERRAND_REWARD` gold for it. A choice's `errand` effect leaves the speaker's
answer showing; a talk's own `effect` runs when its last line is clicked away,
so leaving with Esc changes nothing. The Journey screen says what the player
is carrying and for whom. The errand has a second half, hers: once the guard
has paid, the Tea Lady asks for a flask of tea to be taken down to him
(`flask`), and when he has it (`served`) her tea is free. She sells that tea
through a choice in her talk (`tea()` in `core/world.ts`, `TEA_PRICE`): one cup
at a time, and at the start of the next fight that is not practice
`beginBattle` adds `TEA_BONUS` to Life and to Qi, over their limits if need
be; recovery in a fight never takes that surplus away. Objects in a room may
come and go with the world: an `Interactable` with `when` is present only
while it holds, and `roomObjects(room, world)` is the list to draw, walk to
and talk to (`nearestInteractable` and `serviceSpot` take the world too). The
Gate Guard uses it: when every seal is broken and the flask delivered
(`guardOffDuty`) he is gone from the gate and stands beside the Tea Lady in
the Mentor's Loft, as the `guard-visit` object, without his spear. The two Temple Guards have a quest of their own (`watch()` in `core/world.ts`,
`watchSteps` and `watchBets` in `content/world.ts`): they cannot leave the Rift
stairway, so the player first brings them supper, ordered at the Food Seller's
while they wait for it, and then settles three bets by asking the Keeper, the
Tea Lady and the Mentor, each of whom answers once before their usual talk. The
bets open as more seals are broken, and the third pays out the pot. Supper is a
carried quest item: `carried(world)` lists what the player holds for someone,
and the Equipment screen shows it under the bag. A talk may be shared between
the figures of one object: `Talk.by` names who says each line (a key of
`npcPresentation`), and the dialogue box shows that figure's portrait and their
name from `voices`. The guards' talk is built with `duet`, Lan in blue and Hong
in red.
Combat fits one screen. On a desktop-shaped window (at least 1000 px wide and
5:4 or wider) the battlefield fills the window, as rooms do, and no panel boxes
it in: the panel is a clear sheet over the field. The actions float over the
bottom edge as a centred row of tiles, on screen only while the player can act
(they sink and fade as a turn is spent and return when the next one opens; a
registered `--tiles` property carries the fade across panel re-renders). The
log and the options menu are two icons in the top right corner and open
downward. Life and Qi are bars on the field under the player, so the panel
shows neither; training Energy is a small chip bottom left. An action's details
show as a tag over the tile being hovered, focused or long-pressed, and an
enemy's next move as a tag over its intent badge. Paused, Victory and Defeat
stand as a title, a line and a button over a soft shade, not in a box.
`battleLayout.ts` holds the
battlefield heights and keeps everything a turn needs (intent badges, names,
fighters, marks, Life and Qi bars) above those tiles. The field itself says what the
panel used to (`ui/fieldMarks.ts`). An enemy's next move is a badge with no
words: its icon is the kind of move, its size and a red rim say how hard it
hits next to that enemy's ordinary blow (light, ordinary, heavy), pips count
the blows, a small second icon shows what else it does (a status, a shield
bite, a buff) and a clone mark means it is aimed at the shadow. Under each
fighter a row of icon-and-number marks shows what is in play: shield, Qi for
enemies that spend it, statuses with turns left, buff stacks, and the player's
guard. An enemy's name shows under its Life bar, and only while the pointer is
on that enemy; pointing at an enemy also names its next move, in the tag over
its badge on a desktop and in the detail line otherwise. The stage
plaque shows as the fight opens and fades after about two seconds.
Blows report when they land on screen (`CharacterStage`'s `onLanded`):
a critical hit pushes the whole stage in 3.5% toward its target for about
0.4 s (the stage, HUD included, so markers over fighters stay on them; off
with Screen shake, or when the device asks for reduced motion), and the blow that fells the last enemy
plays at a third of the speed for 0.6 s. While the player's Life on screen
is at or under a quarter, a red edge breathes round the field
(`body.low-life`). Rooms breathe too (`RoomAtmosphere`): dust motes drift
and glint in the air, each footstep raises a small puff, and a standing NPC
on its own turns to look at a player who comes close, then back (meditating
and working NPCs keep to their task).
The game is 16:9 only: the stage is letterboxed to fit any window, centred,
and every screen (rooms, shops, menus, fights) is drawn over it, so nothing
reflows when screens change. Phones play in landscape; a phone held upright
shows a rotate icon instead (`pointer: coarse` in portrait). The HUD scales with
the square root of the stage's width over 1600 (`--ui-scale`, 0.6–1.25, set in
`SliceScene`), so a phone's small stage keeps readable controls; shops and
menus shrink to fit whole below a 1280-wide stage (`--panel-scale`, CSS
`zoom`). The fight layout floats over the stage at every size
(`floatingUi()` in `battleLayout.ts`). Damage shows on the field as it lands: `damageNotes.ts`
turns each combat event into a short note with no words (the amount, a larger
gold `12!` for a critical hit, a shield icon with what the shield soaked up, a
wind icon for an avoided attack, a Life icon with `+30` for Life restored) and
`FloatingNotes` floats it beside the fighter on the frame the blow connects. The damage event
carries a `crit` flag for this. Enemy turns hand over as soon as the previous
blow has landed (`CharacterStage.engaged`), without waiting for that fighter to
recover and hop home, so a three-enemy round takes about five seconds rather
than eight. Victory and the end
of training summarise loot, pending EXP and a first clear. On return, EXP is
applied and any level gains appear in one native modal dialog with Continue and
Skill Tree buttons. The dialog shows gained points, stat increases and restored
resources, reuses the UI atlas, and respects reduced motion. It blocks movement,
supports keyboard focus and Escape, and opens the tree directly. Its summary is
not saved; collected training EXP also triggers an autosave on exit. A transient
`encounterResult` supplies collected gold, items and route unlocks inside that
popup, or a dismissible overworld card when no level was gained. Both summaries
are excluded from saves.
Enemies are typed (`content/enemies.ts`, design in `docs/enemy-design.md`):
fixed stats in `content/data/enemies.js` (a normal version and an optional
elite, checked by `validateEnemyData`; stage rosters live there too), gate
preview `traits`, a short move list, a pattern, and a
`look` for the rig (colours, held weapon, size, accessory, or a crawler or wisp
body).
Moves with a `when` condition (an ally or itself below a share of Life, the
player shielded) override the pattern; otherwise the next legal pattern step is
used (a move is illegal without the Qi, after a one-and-done use, or at its
buff cap). Move kinds: strike and qi hits (multi-hit, statuses including Weaken,
shield-breaking), heal, guard, persistent stacking buffs, Qi drain, and rest.
Heavy blows (×1.6 or more) target a summoned shadow first. Stacks, steps and
one-and-done uses live on the fighter and reset when the fight ends. All portal stages use
authored types (twelve Human, four Monster, four Rift); practice and training use
generic types (brawler, qi-user, mender, ward). A type may revive once (`revive`),
buff every ally (`buff.allies`), or regain shield after a move (`selfShield`).
Starting shields shrink in groups like Life. Each stage in an encounter list is a vague preview (`core/preview.ts`): a danger
word from the stage level against the player's, with each opponent beyond the first
counted as two more levels (3+ below Easy, up to even Fair, 1–2 above Hard, 3+
above Deadly), one style icon per opponent (Brawler, Qi user, Mender,
Guardian, from the enemy's behaviour), and up to two warnings from the enemies' types (Shielded,
Escalates for an uncapped buff, Drains Qi, Hits hard at ×1.2 damage, Quick at +4
Speed, Tough at ×1.3 Life).
Exact stats and moves stay hidden. Combat supports up to three enemies
(`game/battleLayout.ts` places them). Groups share Life (and starting shield) at 72% each in
a pair and 48% in a trio, and damage at 70% and 30%. Encounter lists show the cleared count and the next stage. The Character menu shows stat choices as
buttons while some wait, otherwise just the stats, and the respec section only
upstairs. Notices fade after about four seconds. A new game shows a key-cap
walking hint (WASD, arrows, or a click; a tap icon on touch) until the player first
moves. Skill buttons carry a key-cap badge for their 1–9 hotkey. Key caps
(`.kbd-only`) hide on coarse-pointer touch screens, where `.touch-only` cues show
instead. Combat log lines name fighters ("Thief takes 30 damage.") rather than
internal ids. The map draws rooms on a grid with their
connections; neighbouring rooms are travel buttons and locked routes are dashed.
Resource icons (Life, Qi, Energy, gold) replace the words in the HUD, combat
strip, action costs and encounter list, and enemy intents carry a glyph on the
canvas (blade, qi orb, cross, shield). Objects with one action use it on E or a
tap; objects with several open their card. Fast combat (options menu, saved in
preferences) runs animations and enemy turns at double speed. Opening a menu
focuses its main action. "Continue saved game" appears only when a save exists.
Clicking outside the window releases held keys but does not pause; hiding the tab
does. Nearby services have an
accessible E/tap prompt; existing interaction cards and shop panels remain.
Phones place controls below the room to keep text and touch targets readable.

Art generation prompts are recorded in `docs/market-art-prompts.md`; the approved
concept is saved at `references/market-ui-concept.png`.

Reusable room dressing uses `RoomProp.shared` to resolve files from
`images/rooms/shared/`. The existing image depth order still applies. Optional
`RoomArt.lanterns` positions locate small flickers inside painted lanterns.
`RoomAtmosphere` owns two reusable graphics layers and the rift's small visual
pulse; the scene stops their clock on pause, hides them during combat, and
cleans them up on shutdown. Reduced motion leaves the original static art.

Shop markup lives in `game/ui/shops.ts`. An equipment shop is a centred panel:
the stock on the left in square tiles (icon and price, a row each for weapons,
shields, armour and head gear), your gear on the right (`gearPanel` in
`game/ui/gear.ts`: equipment slots, the bag and a sell slot). The Equipment menu
shows the same `gearPanel` without the sell slot. Clicking a bag item puts it
on, a worn one takes it off; dragging (`gearDrag`) does the same, and onto the
sell slot asks to sell. Clicking the sell slot arms it, so the next item clicked
is offered instead. Hovering or focusing any tile or slot shows its stats in a
`.float-info` box on `document.body`, so the panel's scrolling never clips it.
Food and
potions use a full table view with separate inspect and transaction buttons.
`foodSelected` and `potionSelected` are transient presentation state. Inspecting
does not change player resources. Purchases, food and bottle assignment still
use the existing commands, proximity rules and save format. Numbered equipped
slots stay at the top of the potion screen. Closing or pressing Escape returns
to the room. Both table layouts retain native keyboard and touch controls.
