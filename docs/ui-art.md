# Ink UI artwork

The approved concept is `references/ui/ink-manual-hud-concept-v2.png`.
It uses charcoal ink frames, clipped corners, parchment labels, cinnabar button
accents, class-coloured stick-figure busts, and two plain potion slots.

Follow [Writing style](writing-style.md) for player-facing copy, labels and punctuation.

The game loads all static UI artwork from one shared atlas:

- `public/images/ui/ink-ui.png`: 82 sprites in a transparent 1024×1136 sheet.
- `public/images/ui/ink-ui.json`: named frame rectangles, sizes and slice guides;
  compatible with Phaser's JSON atlas frame format.

Editable SVG shapes and palette live in `scripts/ui/ink-art.mjs`. Rebuild with
`npm run art:ui`. The exporter uses Playwright's Chromium, or installed Chrome
when Chromium is unavailable. The vector sheet is also exported to
`references/ui/atlas/ink-ui.svg` for inspection. No AI generation is used for
these production sprites; they are deliberately authored vector shapes based
on the approved concept.

The sheet contains shared panel/HUD/menu frames, normal/hover/pressed/disabled
buttons, primary button states, a paper label, resource and potion frames, a red
brush selection, divider, resource/navigation/technique icons, five bottle and
charge-bead colours, four class portrait badges, six distinct weapon images and
a buckler. Status symbols cover Burn, Silence, Weaken, Shield, Guard, damage buffs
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
label and tooltip. Combat potion buttons retain their numeric counts.

## Visual polish

Combat selection uses the existing cinnabar brush sprite beneath the selected
enemy and a small pointer above their head. Battlefield Life bars use the HUD's
ink frame, inset red fill, bold centred numbers and Life icon. Encounter titles
use the parchment label and Marcellus face. Intent cards use shared button frames
and icons; on phones their readable text moves to the combat panel.

Potion, food and equipment shops share item rows with an image, useful stats,
coin price and action column. The potion shop keeps both equipped bottles at the
top with numbered slots, exact charges and beads. Keyboard focus starts with an
available purchase rather than a clear-slot control.

Four small barracks props are hand-authored flat drawings: a kit bench, mess
crate, travel bundle and scroll basket. Transparent PNGs live under
`public/images/rooms/shared/`; editable SVG masters live in
`references/room-details/`. Rebuild them with
`node scripts/build-room-details.mjs`. They add no ground shadows, and the
existing room backgrounds remain the source of the warm palette.

`RoomAtmosphere` adds faint lantern flicker, small furnace flames and a slow rift
pulse. Motion stops while paused, is disabled for reduced motion, and hides during
combat. It uses the existing props plus a pair of reusable graphics objects.
Screenshots from this pass are in `references/visual-pass/before/` and `after/`.
