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

Desktop docking follows the game viewport. Mobile keeps its inset layout,
wraps long room names, and retains accessible touch controls. Bottle beads are
the only visible charge indicator in the HUD; exact counts remain in the focus
label and tooltip. Combat potion buttons retain their numeric counts.
