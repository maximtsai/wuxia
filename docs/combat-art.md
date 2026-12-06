# Combat artwork

The arenas use broad hand-drawn shapes and restrained colors. Large terrain
and foliage frame the action, and quieter surfaces sit behind the fighters
and HUD.

| File                                               | Used for                                           |
| -------------------------------------------------- | -------------------------------------------------- |
| `public/images/combat/courtyard.png`               | Human Gateway 1–3 and training                     |
| `public/images/combat/sakura-grove.webp`           | Human Gateway 4–7                                  |
| `public/images/combat/bamboo-forest.webp`          | Human Gateway 8, 10–12                             |
| `public/images/combat/moonlit-lotus-causeway.webp` | Human Gateway 9, 16                                |
| `public/images/combat/mountain-pass.webp`          | Human Gateway 13–15, 17–19 and Monster Portal 4, 8 |
| `public/images/combat/summit.webp`                 | Human Gateway 20                                   |
| `public/images/combat/monster-lair.webp`           | Monster Portal 1–3, 5–7, and 9–10                  |
| `public/images/combat/cave.png`                    | Dark Rift 1–4                                      |
| `public/images/combat/void-platform.webp`          | Dark Rift 5                                        |

`src/content/combatArt.ts` owns this mapping. The scene preloads the images
using the configured base URL and reuses one background image between fights.
Returning to a room hides the combat image and restores that room's artwork.
Battle labels have dark outlines to stay legible across the palettes.

The courtyard and cave were generated with built-in ImageGen on 2026-11-19,
using Entry and the Dark Rift room as style references.

## Side-view shield sprites

Built-in ImageGen produced these combat cutouts. The sprites are 256 pixels
high with transparent alpha. Both face right in the source and mirror with
their bearer in combat.

`public/images/combat/shields/wooden-shield-side.png`

```text
Use case: stylized-concept. Create exactly ONE isolated finished transparent PNG combat sprite for The Wandering Path, an original flat-shaded 2D wuxia side-view browser game. The user’s small crop is a reference for the narrow view of a shield on a side-facing character. The combat screenshot is only a style and scale reference. Draw just the item, upright, centered, entirely visible, tightly proportioned. In this authored side view the fighter faces screen right, so the shield's outward front surface and convex profile point to screen RIGHT. The back rim/thickness is visible as a thin band on the left, and we see only a narrow strip of the front face. Horizontal width should be at most half its full vertical height, including thickness. Draw a convincing solid shallow side view with natural thickness and foreshortening. The upper and lower boundaries should have the mild perspective of looking straight from the side at chest level. Simple confident charcoal ink outline, matte broad flat color shapes, one restrained hard shadow plane, clean readable detail at 55–75 px high. No extra objects, character, background, gradients, reflections, texture grain, glows, white outer halo, labels, grid, arrow, or text. True alpha transparency. Subject: the Wooden Shield, basic plank board combat design with straight tall sides, softened clipped corners and a modest shallow curve in cross section, broad enough to cover the forearm. Use medium warm chestnut wood and a worn dark warm iron edging. Show 2 or 3 clean vertical plank seams or one seam and one broad grain mark, plus 3 or 4 small dark rivets. Show the forward subtle curve in profile without bending the vertical board. Width about 44–46% of height; this is a narrow shield silhouette in side profile. The additional round wooden inventory art is a warm wood and outline reference only, the silhouette for this combat version is the clipped-corner board described above. No center boss on the wooden shield.
```

`public/images/combat/shields/iron-buckler-side.png`

```text
Use case: stylized-concept. Create exactly ONE isolated finished transparent PNG combat sprite for The Wandering Path, an original flat-shaded 2D wuxia side-view browser game. The user’s small crop is a reference for the narrow view of a shield on a side-facing character. The combat screenshot is only a style and scale reference. Draw just the item, upright, centered, entirely visible, tightly proportioned. In this authored side view the fighter faces screen right, so the shield's outward front surface and convex profile point to screen RIGHT. The back rim/thickness is visible as a thin band on the left, and we see only a narrow strip of the front face. Horizontal width should be at most half its full vertical height, including thickness. Draw a convincing solid shallow side view with natural thickness and foreshortening. The upper and lower boundaries should have the mild perspective of looking straight from the side at chest level. Simple confident charcoal ink outline, matte broad flat color shapes, one restrained hard shadow plane, clean readable detail at 55–75 px high. No extra objects, character, background, gradients, reflections, texture grain, glows, white outer halo, labels, grid, arrow, or text. True alpha transparency. Subject: the Iron Buckler, a small round iron fist shield. Since the round disk is viewed nearly edge-on, its outline should be a tall narrow oval, slightly domed to screen right, with visible shallow dark steel edge thickness to the left. A single strongly readable simple raised pale iron boss points toward screen right from mid-height, slightly beyond the convex silhouette of the front plate. Matte cool grey iron face, charcoal gray rim, one muted gray-blue highlight plane. Maybe two stout rivets if there is room. Width about 47–50% of height including the projecting boss. Use a single shield in this deeply foreshortened orientation and keep that distinct boss legible in silhouette.
```

### Heavier ink revision

The built-in ImageGen edit used each original sprite as the edit target and a
combat screenshot as the ink-weight reference. Both were exported at their
original dimensions for the existing off-hand rig.

```text
Use case: precise-object-edit. Image 1 is the edit target, an exact isolated transparent combat sprite for a side-view hand-inked wuxia game. Image 2 is only a reference for the bold dark strokes on the game's timber walls and floor. Output only the edited shield from image 1. Edit only line weight. Redraw every existing hard dark structural outline with much bolder ink, around 2 to 2.5 times as thick, including the entire solid dark outer silhouette line. Aim for a silhouette outline about 4 to 5 percent of the shield's full height and internal dark structural lines about 2.5 to 3.5 percent of full height, so the weight survives hard downscaling to 57–81px high and matches the environmental ink. Keep the strokes dark charcoal approaching near-black, with flat matte fills and legible broad areas of color between the lines. Keep the exact side-on view, steep horizontal foreshortening (width only 30% of the height), screen-right-facing profile, upright axis, recognizable silhouette, existing colors, shading shapes, metals and layout of all existing details. Keep size of forms and outer contour shape. Do not add or rearrange details, do not reorient the shield, do not draw any scenery. Soften only antialiasing at the ink edge. Solid opaque enclosed shield, genuine clean alpha outside the silhouette, with no mist, glow, shadow, light outline, fake checkerboard, text, multiple views or cropping. Use a tall output composition with the whole narrow shield visible.

On this Wooden Shield preserve its straight plank board, dark rim, two iron bands, four existing round rivets, rightward subtle convexity and the warm chestnut palette. Strengthen the outside ink, the two plank seams, edges of both metal bands and the ink around the rivets. Keep the existing simple grain marks with slightly stronger silhouette, no new wood grain.

On this Iron Buckler preserve the thin long steel oval in right-facing silhouette, the existing two round rivets, the left rim band, the same silver-grey raised boss jutting out to the right, and the blue-grey matte face. Thicken the outer perimeter, the dark outline between the rim and the face, the boss ring and edge, and the rivet outlines.
```

### Simplified shield details

The built-in ImageGen edit used the heavier-ink sprites as targets and the
courtyard as the style reference. The sprites retain their thick side-view
silhouettes and original file dimensions.

```text
Use case: precise-object-edit. The first image is the exact existing transparent shield sprite to edit. The second is only a reference for the flat warm matte fills and simple ink hierarchy of The Wandering Path's courtyard. Output a single transparent PNG of the altered shield. Keep image 1's tall, narrow, right-facing side profile exactly, including its distinctive outer silhouette, near edge-on foreshortening (width roughly 30% of height), upright orientation, proportions and bold, thick, dark outer outline. Edit the interior art only to make it bolder by using fewer and broader flat shapes. Let the dark outer outline remain the strongest mark. Interior seams and divisions should be soft in contrast, with much less detail than in image 1, closer to the softly drawn floor and timber seams of the courtyard. Keep ordinary humble 2D wuxia game art, clean at 60–95 game pixels tall. Use uniform matte fills, transparent alpha all the way around the shield, and an isolated upright composition. No scene, character, external stroke, sheen, gradients, texture, cast shadow, text, or additional items.

Subject: the same clipped-corner Wooden Shield. Use one dark warm charcoal-brown rim as a single uninterrupted flat shape with one plain chestnut plank face. Remove the redundant interior edging lines and all the little wood-grain slashes. On the face, draw only two low-contrast, relatively thin straight brown plank seams and two plain dark umber iron bands. Do not outline the bands separately. Use the four existing rivet positions but depict each rivet as one small flat muted gray-tan dot, without a ring or shine. Keep all the colors dusty and warm, and use one predominant wood tone. No faceted lighting or extra materials.

Subject: the same Iron Buckler with its oval side-on silhouette and low round boss projecting right. Shift the face from cool blue-gray to a warm slate gray, slightly brown-neutral like old matte iron. Keep one plain dark rim and a single broad, low-contrast flat slate face. Remove the diagonal light plane from the main face, the multiple concentric boss rings, and the double/beveled rim lines. Draw the boss as one simple solid shallow dome with only ONE broad, muted warm-gray highlight shape, plainly separated from its mid-tone fill. If keeping the two little original rivet positions, use only small quiet flat dots. No fine engraved details or shiny spots.
```

### Remaining equipment shields

Built-in ImageGen used each shield's inventory icon for its material and motif.
The simplified Wooden Shield and Iron Buckler set the combat style. The eight
cutouts were trimmed and exported with transparent alpha at 256 pixels high.

The following shared prompt was followed by a subject description for each
shield.

```text
Use case: stylized-concept. Make one isolated transparent 2D Wuxia game combat equipment sprite for The Wandering Path. Image 1 is the existing inventory icon, used only to identify its material, color and motif. Image 2 shows the game's two approved combat shields. Match their thick warm near-black silhouettes, very simple flat details and near-edge-on orientation. Design exactly one upright shield held by a right-facing fighter. Show the same strongly foreshortened sideways view as the examples, with the convex face turned toward SCREEN RIGHT, narrow width and only a sliver of the front visible, not a head-on icon. Broader at mid-height if the piece is curved. Lines and fills are flat and matte. Use one thick dark outer ink stroke, two to four large contiguous color shapes, and just one simple defining feature. Secondary marks have quiet contrast. Readable as a small 2D game sprite, with no glossy render, bevels, extra decoration, tiny linework, animation, halo, cast shadow, scenery, text, character, hand, or fake alpha. Place the full shield upright in a portrait composition with genuinely transparent room on every side.
```

`public/images/combat/shields/composite-shield-side.png`

```text
Subject: Composite Shield. Medium-height laminated board with clipped shoulders and a short angular tapered end. Face is one flat muted storm blue-gray panel, with one simple warm copper-brown binding that is visible mainly along the left back edge. Two plain copper rivet dots only if needed. Keep the width about one third of height including the ink.
```

`public/images/combat/shields/spirit-ward-side.png`

```text
Subject: Spirit Ward. Medium-height hexagonal shield with shallow simple clipped corners; the rightward convex face is one muted indigo plane, edged with a single subdued warm gray band. One small muted pale blue diamond in the middle as a simple flat stencil; foreshorten the diamond along with the face. No runes. Total width roughly one third of the height.
```

`public/images/combat/shields/tower-shield-side.png`

```text
Subject: Tower Shield. A visibly long, nearly rectangular straight plank mantlet with shallow clipped upper and lower corners. Narrower even than the examples relative to its height, 25 to 27 percent width, tall and substantial. Use flat medium walnut planks, one quiet vertical seam, two unoutlined dark iron reinforcing bands, and one subdued brass stud around the middle. Sturdy thick silhouette, no grain or metal glints.
```

`public/images/combat/shields/bronze-mirror-side.png`

```text
Subject: Bronze Mirror. A round bronze disk that becomes a clean narrow vertical oval in this sideways view, with gentle convexity toward the right. Flat warm aged bronze outer body, one lighter amber-bronze central inset, and only one broad diagonal reflection painted in a near-neighbor amber color as a single simple matte plane. No raised boss or rivets. Width about one third its height.
```

`public/images/combat/shields/mirror-silk-veil-side.png`

```text
Subject: Mirror-silk Veil. A slender rigid-looking fabric ward on a simple curved oval frame, with a slight soft taper toward the lower end. Main broad fill is a dusty subdued lavender, one smaller pale lilac compressed crescent or folded silk band, and a single pale gray-lilac dot at the upper-middle derived from the icon. Draw the full perimeter with the same thick dark outline as the examples. No loose tassels, shine, magical glow or extra arcs. Width around 30 to 32 percent of its height.
```

`public/images/combat/shields/iron-shield-side.png`

```text
Subject: Iron Shield. A sturdy iron heater shield, flat shoulder at top, angled bottom ending in one clear tapered point. Right-facing narrow profile, subtly convex. The face is one matte warm slate gray plane with a simple second darker edge; one low muted circular gray boss foreshortened toward the right, slightly projecting, and two subdued rivet dots maximum. Total width about one third of the height.
```

`public/images/combat/shields/rift-glass-aegis-side.png`

```text
Subject: Rift-glass Aegis. An angular narrow kite shield with a slight peak at the top and a long tapered pointed bottom. Use a blackened warm charcoal edge and matte deep dusk-purple glass. One broad muted lavender plane on the narrow face gives a suggestion of an opaque cut facet. Keep its strong pointed outline. No translucent effects, gleam, inner bevel lines or highlights besides that one lavender plane. Width about one third of its height.
```

`public/images/combat/shields/jade-shield-side.png`

```text
Subject: Jade Shield. An old round jade disk with a small raised bronze center knob, seen at the same sideways angle as the Iron Buckler. A tall slender oval silhouette, one broad muted jade green face, and one simple restrained ochre-bronze rim. The convex jade and low round ochre boss project slightly to the right. Use at most one plain subdued green shadow shape. No facets, radial shine, carving, or ring around the boss. Total width around one third of height.
```

## Moonlit Lotus Causeway Prompt

Generated with built-in ImageGen and exported as 1600×900 WebP.

```text
Use case: stylized-concept.
Asset type: one finished opaque full-bleed 16:9 combat backdrop for an original 2D wuxia game, The Wandering Path, composed for 1600×900. Image 1 is linework and restrained flat planes reference. Image 2 is stage proportions and open battle-ground reference.
Scene: a moonlit lotus pond with a broad old Chinese stone causeway crossing it. Very calm, uncrowded night composition with just three large ideas: the cool old stones underfoot, dark still water with a handful of broad lotus leaves and a single pale closed blossom, and a thin simple distant wooded shore under a hazy small moon. An optional single low pavilion silhouette in the left distance may be only one simple shape. Keep anything distant soft and restrained. No objects stacked in the center or crowding the sky.
View: slightly elevated frontal game camera, as if on a WIDE causeway looking out at the pond. Behind the fighters, the far edge of the crossing meets the pond around y=320–365. A broad continuous level cool blue-grey stone plane fills the center and foreground to the bottom edge and goes under x=250–1450, y=400–725. It reads as a wide stone landing, with just two or three large faint paving breaks. Small wedges of quiet slate water at the far outer margins and behind the causeway, no railings in the fight zone. A few overlapping broad matte lily pads, weighted off to one side, are large readable shapes. One subdued suggestion of moonlight where the water meets the far bank, away from figures.
Mood and finish: navy-toned air, pale near-value mist-blue, celadon leaves and subdued blue stone under soft atmospheric moonlight. Medium values where the black stick-figure characters stand, no pure white or black focal shapes. Simple painterly flat 2D game art, slightly imperfect muted contour lines, only broad material faces, modest atmospheric distance. Keep the full battle and HUD area in the foreground clear and low contrast. No text, characters, game interface, fences across the foreground, ornaments, dense vegetation, realistic textures, grain, vivid lighting, reflections in hard stripes, or frames.
```

## Outdoor and Void Arena Prompts

Generated with built-in ImageGen and exported as 1600×900 WebP. Each prompt
combined this common brief with the scene description below it. The style
reference was Entry. The camera reference was Courtyard for the grove,
forest, and pass, and Cave for the summit and void platform.

```text
Use case: stylized-concept.
Asset type: one finished full-bleed opaque 16:9 2D wuxia combat backdrop, designed on a 1600×900 canvas for The Wandering Path.
Image 1 is the art-style reference for broad flat planes, slightly imperfect contour strokes, simple hand-drawn shapes, restrained local colors, and humble painted game art. Image 2 is the battle camera, staging, and floor-layout reference only. Create an original composition.
Composition is frontal and slightly elevated. The battleground is a real level surface across the full width; black stick figures occupy x=250–400 and x=850–1450 at y=320–620, with HUD and buttons at y=610–900. Keep those bands legible with broad pale-to-medium matte tones, quiet value changes, and little linework. Reserve most distinctive forms for the far background, upper third, and edges. Vary forms enough to feel like a real place using a handful of substantial shapes at multiple depths. Keep large forms in two or three close flat values each. Use mostly muted umber or charcoal outlines on nearby props, soften color and line contrast well before distant layers. Preserve the visual hierarchy: characters and HUD will have the strongest contrast.
Avoid photorealism, fine texture, grain, glints, micro-details, detailed leaf or petal clusters, high-contrast lighting or silhouettes across the fight, thick foreground framing, characters, text, signs, UI, logos, borders, or modern elements.
```

### Sakura Grove

```text
Scene: duel under old flowering sakura in an open garden court. Two broad silver-brown trunks set back at the outer edges, powerful crooked limbs in the upper third forming a generous opening beneath them, roughly ten overlapping large rounded clusters of dusty shell-pink and faded coral blossom canopy, a few large soft muted rose petals near upper edges. Beyond them, two broad pale celadon hills and a simple low warm stone garden wall partly obscured by modest mossy stone plant beds at the distant edges. The open fighting plane is aged sand-colored stone with a broad irregular muted blush shape along outer edges, light subdued seams away from fighters, enough quiet open visual space for the full width of combat. Warm overcast daylight, shell pink and honey stone, gentle, gathered and spacious. No carpet of petals and no pink patterns in the fighting zone.
```

### Bamboo Forest

```text
Scene: a wide sunken bamboo clearing. Groups of tall smooth muted green bamboo grow at the extreme left and right and across the distant bank; roughly a dozen wide stalks with a few simple spaced joints, huge angled flat clusters of blade leaves in the upper corners, and several receding bands of stalks in dusty sage, tea green and grey jade. Strong large simple foliage masses and a few broad bank rocks and fern silhouettes low along the far margin. Airy opening in the middle, foliage behind the fighters is hazy and low contrast. The battleground is buff and olive compacted earth with two to three broad low-contrast color planes widening toward the viewer. Keep the center and bottom clear of stalks, roots, foliage texture, or stripes. Shaded daylight without rays. No harsh black stalks and no detailed individual leaves.
```

The installed backdrop is this follow-up edit of the first bamboo rendering.

```text
Use case: precise-object-edit.
Asset type: one full-bleed opaque 16:9 painted 2D game combat background for The Wandering Path.
Image 1 is the current bamboo backdrop, the EDIT TARGET. Replace its low roadside angle and oversized tan dirt foreground with a higher, slightly more downward camera looking into a close bamboo forest glade. Change the scene arrangement and ground materially, keeping the same width, muted flat painted game style, simple broad edge lines, and ample fighting room.
Show a canopy-enclosed glade, with little or no visible sky and no straight open tunnel to a vanishing point. Show the tops of flat mossy rocks and the bases of several large jointed bamboo trunks, placed in loose asymmetric clumps at the sides and behind the glade. Layer several full bands of bamboo in subdued jade, moss green and hazy sage behind them. Use big fan-like cutout fronds and low ferns behind and along the edges of the fight, broad rhizome forms, and large flat mossy rocks. The forest wraps the glade and visually extends farther downward along the outer edges. Nearby bamboo and foliage are clear broad silhouettes; far stalks and understory are softly value-separated.
The battleground is a wide, nearly level moss-green forest floor with several large interlocking shape planes in muted sage, olive, fern green and a little cool grey sandstone. Make the visible floor predominantly green in all four quarters. Tan or brown earth is confined to two or three small worn passages near the far banks, never a continuous dominant beige area. The camera looks down enough to see those ground shapes clearly. A soft-edged opening of quiet middle-value olive moss spans the full fight width from y=400 to 690 on the 1600×900 canvas. Preserve unobstructed fighter positions around x=325 and x=900–1370. Keep the visible floor behind the UI at the bottom calm with a few very broad close-value ground patches only, while the upper half and edges carry the rich forest character. Slightly darker edges, even filtered daylight, keep values close. No dark foreground object crossing the fighters, no hard shadow strips, no detail from individual grains, realistic brushwork or miniature leaves, no people, text, UI, borders, vignettes, or new structures.
```

### Mountain Pass

```text
Scene: broad old mountain-road terrace well below the summits, with a vista of towering blue-grey mountains in the distance. A low retaining wall of five or six large rough sandstone blocks and two worn piers near the outer sides recede to the far edge of the sparring ground; a single broad, subdued pine canopy silhouette by the far side wall. Over it, a cool layer of nearby rounded foothills and three large craggy ranges at decreasing contrast, plus two pale bands of air in the upper half. The level stone roadway occupies the full foreground and feels securely connected to land, with a flat warm grey/sand surface, a few large low-contrast paving joints at the bottom edges, no ledge at the front. Still hazy daylight in pale slate, old sandstone and muted pine green. The mountains are visible and prominent behind the platform and stay soft enough to support the fighters.
```

### Summit

```text
Scene: a natural summit whose open flattened stone crown is the entire battle surface, at the top of the mountain and above a sea of clouds. Show an uneven plateau rim along the distant upper-third horizon with several large fractured pale slate buttresses limited to the edges. Soft overlapping broad cloud banks rise far beyond or below the rim in pale periwinkle-grey, ivory, and blue grey. Only a distant modest ridge tip or two protrude from the cloud sea. A restrained flat patch of old snow or pale weathered stone clings near a far-edge buttress. Early morning overcast, warm pale cloud horizon, pale weathered blue-grey stone underfoot with large near-value stone planes. The plateau is open and steep drops are implied beyond the back and far side edges; no rail, paving, architecture or cloud across the foreground. The floor continues under the bottom edge in a wide quiet uninterrupted pale grey field. A different setting from a view of mountains at ground level.
```

### Void Platform

```text
Scene: an original wuxia trial suspended in a quiet supernatural void. A single broad roughly hewn floating stone platform, squarish with uneven chipped short shoulders, its near edge readable at the bottom with dark purple slate side facets and a few large suspended fragments beyond the far outer corners. Its wide continuous muted mid-light lavender slate upper face fills the width at y=340–690 and is clear under every fighter; show the rear lip near y=320–350, the front lip near y=805–840. Three or four vast hazy overlapping lavender, deep blue-grey, and dusk-plum shapes suggest mysterious space behind it, plus one off-center diffuse pale ring like an eclipse high above in the distance, slightly darker than the haze around it. Restrained celestial emptiness, no tiny star field, no shooting stars, no neon, no dramatic black or bright white behind the fighters, no sci-fi screens or architecture. Painterly detail stays broad and graphic in the same flattened hand-drawn temple style. The floor is the readable centerpiece, deliberately broad and muted.
```

## Monster Lair final prompt

Generated with built-in ImageGen and exported at 1600×900 as WebP.

```text
Use case: stylized-concept.
Asset type: one opaque full-bleed 16:9 game combat background for The Wandering Path, a 1600 by 900 scene.
Input roles: Image 1 is combat layout and negative-space reference only, a separate arena. Image 2 is the art-style reference for flat faces and confident slightly imperfect dark-umber linework.
Draw a mossy stone lair for the Monster Portal, distinct from the violet Dark Rift. Frontal slightly elevated battle view, looking into a natural olive-grey rock chamber. Confine den character to the top 31 to 35 percent and extreme side edges: several large uneven sedimentary rock faces, a few broad muted moss patches at the base of the back wall, two coarse raked claw grooves in one upper-side stone, a tiny cluster of hanging roots in an upper corner. No portal or central door. The lower two thirds are broad, uncluttered muted warm grey-green stone, a shade or two lighter than the wall, with at most a few low-contrast seams at the sides. Characters' feet land around y=560 to 620 at x=325 and x=900 to 1370, with controls at the bottom. Keep all these areas quiet.
Visual style: clean humble hand-illustrated 2D game scene, dark-brown imperfect contours, broad flat color faces, two or three flat values per large stone, restrained moss-green and warm slate palette, limited hard-edge detail. Preserve silhouette contrast for black ink stick figures. No photorealism, grain, painterly gradients, shine, spot lighting, purple, clutter, foreground props, bone piles, characters, text, UI, logos or borders. Landscape 16:9, wide canvas from edge to edge.
```

## Courtyard final prompt

Use case: stylized-concept. Asset type: one finished opaque 16:9 combat background for a 1600 by 900 wuxia stick-figure browser game. The attached image is a STYLE REFERENCE ONLY, not an edit target. Match its humble MS Paint/old Flash-game drawing: thick dark brown slightly imperfect outlines, basic polygon shapes, few broad flat fills, deliberately sparse detail. No texture, grain, glossy highlights, realistic lighting, painterly rendering, detailed masonry, small decorations, typography, UI, text, people, characters, weapons, furniture, floor shadows, fog or particles. Frontal slightly elevated view, with a visible floor plane. The entire area from y=300 to the bottom edge must be wide open uncluttered fighting ground; characters will stand near x=325 and x=950..1300 with feet around y=620. Keep their silhouettes readable on a moderately light floor. No arena rings or gameplay markings, no doorway openings or foreground props. Full-bleed wide 16:9 image, no borders. Primary request: a modest martial barracks COURTYARD used for sparring. At the top third only, a simple long cream-plaster temple wall with warm dark timber posts and a low russet tiled eave, a small pale muted blue strip of sky above it. Warm ochre-tan large stone paving fills the lower two thirds; a handful of quiet widely spaced irregular seams, and no small tile grid. Restrained warm gold and brown palette matching the supplied room. Safe, disciplined and practical, a place where comrades train. Low effort, strong simple shapes, not ornate or luxurious.

## Cave final prompt

Use case: stylized-concept. Asset type: one finished opaque 16:9 combat background for a 1600 by 900 wuxia stick-figure browser game. The attached image is a STYLE REFERENCE ONLY, not an edit target. Match its humble MS Paint/old Flash-game drawing: thick dark brown slightly imperfect outlines, basic polygon shapes, few broad flat fills, deliberately sparse detail. No texture, grain, glossy highlights, realistic lighting, painterly rendering, detailed masonry, small decorations, typography, UI, text, people, characters, weapons, furniture, floor shadows, fog or particles. Frontal slightly elevated view, with a visible floor plane. The entire area from y=300 to the bottom edge must be wide open uncluttered fighting ground; characters will stand near x=325 and x=950..1300 with feet around y=620. Keep their silhouettes readable on a moderately light floor. No arena rings or gameplay markings, no doorway openings or foreground props. Full-bleed wide 16:9 image, no borders. Primary request: a sinister natural STONE CAVE fighting chamber matching the attached dark rift room. Charcoal and muted purple-grey rocks form the back wall and upper corners, with only a few large jagged blocky outlines. A broad muted medium-light slate-grey floor fills the lower two thirds, deliberately lighter than the rear wall for dark stick figures. Hint at a violet fissure in the uppermost rear wall with ONE thin restrained lavender accent, no portal object, glow clouds, smoke or lighting across the floor. The arena feels hostile and subterranean without turning the floor black. Minimal cracks confined to the edges, clean central ground, no steps, wooden architecture, exits or foreground stones.
