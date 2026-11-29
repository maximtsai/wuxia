# Ink UI artwork

The approved concept is `references/ui/ink-manual-hud-concept-v2.png`.
It uses charcoal ink frames, clipped corners, parchment labels, cinnabar button
accents, class-coloured stick-figure busts, and two plain potion slots.

Follow [Writing style](writing-style.md) for player-facing copy, labels and punctuation.

The game loads all static UI artwork from one shared atlas:

- `public/images/ui/ink-ui.png`: 139 sprites in a transparent 1024×2048 sheet.
- `public/images/ui/ink-ui.json`: named frame rectangles, sizes and slice guides;
  compatible with Phaser's JSON atlas frame format.

Editable SVG shapes, palette and generated artwork references live in
`scripts/ui/ink-art.mjs` and `scripts/ui/service-art.mjs`. Rebuild with
`npm run art:ui`. The exporter uses Playwright's Chromium, or installed Chrome
when Chromium is unavailable. The vector sheet is also exported to
`references/ui/atlas/ink-ui.svg` for inspection. It embeds the five dish PNGs
and the two generated potion masters in `references/service-scenes/` as well as
the Merchant and Master Forge equipment artwork in `references/ui/atlas/`.
The exporter crops the eight draughts, seven Merchant stock items, eight
Master Forge stock items, and Old Knife into their existing atlas frames.
It also packs illustrated Human Gateway boss rewards and Rift Forge stock.
The Seal-cutter, Masterwork Blade and Temple Maul were drawn upright and
rotated 42° clockwise during sprite preparation. The masters and prompts are
in `references/ui/atlas/boss-rift-equipment-prompts.txt`.
The empty bottle and charge pips use vector shapes.

The sheet contains shared panel/HUD/menu frames, normal/hover/pressed/disabled
buttons, primary button states, a paper label, resource and potion frames, a red
brush selection, divider, resource/navigation/technique icons, eight draughts,
charge beads, four class portrait badges, weapons and shields.
Status symbols cover Burn, Silence, Weaken, Shield, Guard, damage buffs
and defense buffs. No text is baked in.

Shop headings, purchase buttons and equipment controls use the same item images.
Combat effect badges are grouped by fighter, with names and counts alongside
the icons. Durations use `t` for turns, Guard counts hits, shields show remaining
absorption, and persistent buffs show stacks. Focus labels and tooltips expand
the units and explain the effect. Buff artwork is resolved by move name across
enemy types so buffs granted to allies retain their correct symbol.

`src/game/ui/atlas.ts` loads the PNG and JSON before the game starts. Icons,
bottles, portraits and beads use cropped sprite backgrounds. Stretchable frames
are extracted in memory for CSS nine-slice borders; there are no extra frame
image downloads. `src/game/ui/ink-ui.css` applies the artwork to the overworld,
menus, shops, dialogue, character screens, skill tree and combat controls.
Dynamic text, meter fills, graph connections and allocation colours remain
accessible HTML/CSS/SVG. The graph and character artwork are separate from the
UI atlas.

The Phaser scene loads the same atlas for doorway arrows, combat resource
frames and enemy-intent glyphs. Those decorations follow the canvas's existing
redraw/cleanup lifecycle. Dynamic health fills remain simple rectangles.
Painted combat backgrounds are separate from the atlas; see
[Combat artwork](combat-art.md) for their files and generation prompts.

HUD Life and Qi bars use custom rounded tracks and clipped percentage fills
inside the atlas frame, with larger centred values. Native meters remain
visually hidden for accessibility, avoiding browser-specific meter styling.
The class/level paper badge shares the energy row and wraps on narrower layouts.
The portrait aligns beside the resource group, potions stay underneath, and a
thin EXP track follows the panel's bottom edge without taking another row.

Level-up celebrations reuse the panel, paper label, rank emblem and burst sprites.
The native modal appears in the overworld after collecting encounter EXP, shows
the level range, points and stat gains, and offers Continue and Skill Tree. A short
stamp animation has no input delay and is disabled by reduced-motion preferences.
No additional bitmap assets are needed for this screen.

All rewards are displayed after returning to the overworld. Collected gold,
weapons and route unlocks share the level-up popup, or use a dismissible summary
card when no level was gained. The player lowers their guard and a short room
reveal marks the transition. Reduced motion disables the reveal.

`src/game/phaseAudio.ts` supplies quiet filtered-air room ambience, a restrained
combat pulse, strike/impact cues and a short return cue through Web Audio. Audio
starts only after a player gesture and is optional if the API is unavailable.
The menu's Sound toggle persists via the existing music/sound-effect preferences.
Pausing, hiding the tab, exiting combat, muting and scene teardown stop the
relevant sounds. Impact cues follow the same landing times as the animation;
returning clears queued cues and old effects. No third-party audio is loaded.

Desktop docking follows the game viewport. Mobile keeps its inset layout,
wraps long room names, and retains accessible touch controls. Bottle beads are
the only visible charge indicator in the HUD; exact counts remain in the focus
label and tooltip. Combat potions use matching coloured charge beads; inspection
and accessible descriptions retain exact counts.

## Visual polish

Combat selection uses the existing cinnabar brush sprite beneath the selected
enemy and a small pointer above their head. Battlefield Life and Qi bars are
ink bars (`scenes/inkBar.ts`): a frame leaning 22 degrees, drawn by hand in
warm brown ink with a cream line inside it and an emblem cell (a heart or a
swirl) at its left end, and brushed red or blue paint for the fill. The frame
and the paint are generated sprites with real transparency, the frame's
window clear so the paint shows through: masters `life-frame`, `life-fill`,
`qi-frame` and `qi-fill` in `references/ui/bars`, with the prompt that made
them (`codex-prompt.txt`) and the mockup they follow. `scripts/ui/ink-art.mjs`
enters them on the atlas as `bar-life`, `bar-qi` and their `-paint` pieces at
twice the size shown. The game shows each as a three-slice, so the leaning
ends keep their shape at any width, lays the paint under the frame, covers the
spent part in the frame's brown, and writes the value in cream italic digits
(Noto Sans at weight 800, slightly condensed on its width axis, so no extra
font). For about 0.7 seconds after a blow a pale chunk shows what it took,
then fades; reduced motion leaves it out. The player's Qi bar is shorter and
slimmer than Life and sits under it. `inkBar.ts` holds each window's measured
position and lean, taken from the master's transparency; measure again if a
master is regenerated. An earlier hard-edged take, `scenes/slashBar.ts`, is
kept unused while the look is being settled. Encounter titles
use the parchment label and Marcellus face. Intent cards use shared button frames
and icons. On small landscape stages, native cards under the enemies show names,
Life and intent badges. The player's Life and Qi remain readable in a compact
resource block. The 16:9 stage and portrait rotate prompt are retained.

The combat action row groups Attack with learned techniques and separates the two
potions. It stays visible but dims during enemy turns. Small stages keep Attack
and potions in place and scroll excess techniques horizontally. Each technique
has its own silhouette in the shared UI atlas. Hover, focus or a touch hold shows
its name, practical use, rules, cost and target. Enemy inspection explains the
announced move's additional effects without forecasting damage. Holding never
uses an action; a dismissible first-use hint explains the gesture. Inspection
cards stay within the stage and clear on resize. Turn cues respect reduced motion.

Equipment uses compact item rows. Food and potions use full table scenes, with
five plated dishes or bottle silhouettes placed on a wooden counter. Inspecting
an item updates its effects, coin price and explicit Eat, Buy or Equip controls
without spending resources. Both equipped bottles remain visible with numbered
slots, exact charges and beads. Phone layouts arrange the objects in two rows.
The table backdrop is `public/images/services/table.png`; its darker wall keeps
attention on the items. The original bright version remains in
`references/service-scenes/table-before.png`.

Every draught has its own silhouette everywhere, including the HUD and combat
controls; the Vicious draught is a jagged diamond flask. `foodFrames`, `potionFrames` and `potionPips` provide
the shared mappings. The five plated dishes use generated transparent PNG masters
in `references/art-pass/food-generated-v1/after/`, packed into the shared atlas at
256×200 by `npm run art:ui`. Their original vector source and atlas remain in
`references/art-pass/food-generated-v1/before/`. Bottles remain vector art. Both
scale down for smaller uses. The title emblem uses the same vector
master as `public/favicon.svg`, which is also exported by `npm run art:ui`.

Four small barracks props are hand-authored flat drawings: a kit bench, mess
crate, travel bundle and scroll basket. Transparent PNGs live under
`public/images/rooms/shared/`; editable SVG masters live in
`references/room-details/`. Rebuild them with
`node scripts/build-room-details.mjs`. They add no ground shadows, and the
existing room backgrounds remain the source of the warm palette.
The same exporter also supplies the Monster Gate portal and training posts.
All 13 connected rooms now have backgrounds. Monster Gate's portal stands to the
right of its central passage so the doorway to training stays clear.

`RoomAtmosphere` adds faint lantern flicker, small furnace flames and a slow rift
pulse. Motion stops while paused, is disabled for reduced motion, and hides during
combat. It uses the existing props plus a pair of reusable graphics objects.
Screenshots from this pass are in `references/visual-pass/before/` and `after/`.
