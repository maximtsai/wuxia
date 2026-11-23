# Service tables and remaining rooms

## Food sprite revision — 2026-11-22

Generated with the built-in image generation tool, one transparent PNG per dish.
The table background, item placement, labels, prices and game rules are unchanged.
Warm thick brown contours, generous ingredients, simple celadon dishes and broad
color planes make the food more appetizing while retaining the game's hand-drawn
style. High-resolution masters are in `references/art-pass/food-generated-v1/after/`.
`scripts/ui/service-art.mjs` lists those PNGs; `npm run art:ui` embeds them in the
shared UI atlas at the existing 256×200 frame sizes. The game still loads only
`public/images/ui/ink-ui.png` and its frame metadata for these sprites.

The old atlas, metadata and vector source are preserved in the pass's `before/`
folder, with matched 1600×900 food seller screenshots in `before/` and `after/`.
The first input to every generation is the previous food seller screenshot.
Later sprites also reference the generated rice-ball plate; the feast additionally
references the dumpling sprite. All five generated PNG alpha channels are retained.

### dish-rice-ball.png — final prompt

Use case: stylized-concept.
Asset type: one transparent food sprite for a hand-drawn 2D wuxia game's food seller.
Input image 1 is a STYLE and CAMERA reference: the existing food shop screenshot. Preserve its bold warm dark-brown linework, slightly imperfect hand-drawn contours, chunky readable shapes and restrained ochre/cream/olive palette; improve the FOOD illustration, not the UI. Do not reproduce the screenshot, background, table or text.
Make the dish appetizing, generous and stylish, with a few large well-chosen ingredients and curved silhouettes. Confident thick outer outlines, thinner sparse interior marks, two or three hard-edged flat color planes per material. Warm cream porcelain with muted celadon accents; golden toasted food, deep amber sauces, fresh leafy greens and small brick-red accents. Crisp and clean, suitable beside the simple stick-figure characters. Slightly elevated frontal view, about 25 degrees down: see the food and the elliptical tops of vessels, never overhead/isometric. Same camera for every object in the set.
Composition: isolated complete dish centered in a 1024x800 landscape frame, occupying approximately 88% of width, with the plate/tray base at 89% of image height. Leave 6% clear padding on all sides; no cropped utensils or food. Ground plane is implied only. Output a real transparent RGBA background, including between separate vessels, preserving smooth edges. No cast shadows, contact shadows, glow, tabletop, room, label, text, logo, price, UI, border or watermark.
Avoid photorealism, glossy 3D, airbrushing, soft gradients, fine texture, individual rice grains, tiny fussy garnishes, detailed wood grain, visual clutter and excessively ornate ceramics. The subject should read clearly at 250 pixels wide.
Subject: a humble but delicious sticky RICE BALL meal. One plump rounded triangular rice ball with a soft handmade shape (not a geometric pyramid), warm creamy-white rice, two or three broad subtle shaded lobes and a small dark olive-green leaf wrap around its lower half. It rests on a shallow cream-and-celadon oval plate. Beside it, a small generous pile of glossy brick-red pickled vegetables and two simple crisp green cucumber slices. Keep the rice ball the clear hero, inviting and substantial, not a pile of separate ingredients. No additional bowl, tea, chopsticks or steam.

### dish-dumplings.png — final prompt

Use case: stylized-concept.
Asset type: one transparent food sprite for a hand-drawn 2D wuxia game's food seller.
Input image 1 is a STYLE and CAMERA reference: the existing food shop screenshot. Preserve its bold warm dark-brown linework, slightly imperfect hand-drawn contours, chunky readable shapes and restrained ochre/cream/olive palette; improve the FOOD illustration, not the UI. Do not reproduce the screenshot, background, table or text.
Make the dish appetizing, generous and stylish, with a few large well-chosen ingredients and curved silhouettes. Confident thick outer outlines, thinner sparse interior marks, two or three hard-edged flat color planes per material. Warm cream porcelain with muted celadon accents; golden toasted food, deep amber sauces, fresh leafy greens and small brick-red accents. Crisp and clean, suitable beside the simple stick-figure characters. Slightly elevated frontal view, about 25 degrees down: see the food and the elliptical tops of vessels, never overhead/isometric. Same camera for every object in the set.
Composition: isolated complete dish centered in a 1024x800 landscape frame, occupying approximately 88% of width, with the plate/tray base at 89% of image height. Leave 6% clear padding on all sides; no cropped utensils or food. Ground plane is implied only. Output a real transparent RGBA background, including between separate vessels, preserving smooth edges. No cast shadows, contact shadows, glow, tabletop, room, label, text, logo, price, UI, border or watermark.
Avoid photorealism, glossy 3D, airbrushing, soft gradients, fine texture, individual rice grains, tiny fussy garnishes, detailed wood grain, visual clutter and excessively ornate ceramics. The subject should read clearly at 250 pixels wide.
Input image 2 is the approved FIRST SPRITE of this set, a rice-ball plate. Match its line weight, material treatment, flat painted planes, gently handmade shapes and appetizing color strength closely. Do not copy its food into this new dish. Keep ceramic outlines warm dark brown and ceramic bands muted celadon.
Subject: TEA AND DUMPLINGS. A shallow round golden bamboo steamer with three generously plump steamed dumplings, each with just three or four large folded pleats, creamy white tops and lightly toasted undersides. A little brick-red chili oil and chopped green scallion accents make them look freshly served. Steamer has a few broad bamboo ribs, not tiny lattice. To its right, one small celadon handleless tea cup filled with warm amber tea, with a simple matching saucer. Main steamer takes 75% of the group width and tea 25%. Cup and steamer are grounded at the same baseline. No rice, noodles, fish, utensils, lids or steam wisps.

### dish-noodles.png — final prompt

Use case: stylized-concept.
Asset type: one transparent food sprite for a hand-drawn 2D wuxia game's food seller.
Input image 1 is a STYLE and CAMERA reference: the existing food shop screenshot. Preserve its bold warm dark-brown linework, slightly imperfect hand-drawn contours, chunky readable shapes and restrained ochre/cream/olive palette; improve the FOOD illustration, not the UI. Do not reproduce the screenshot, background, table or text.
Make the dish appetizing, generous and stylish, with a few large well-chosen ingredients and curved silhouettes. Confident thick outer outlines, thinner sparse interior marks, two or three hard-edged flat color planes per material. Warm cream porcelain with muted celadon accents; golden toasted food, deep amber sauces, fresh leafy greens and small brick-red accents. Crisp and clean, suitable beside the simple stick-figure characters. Slightly elevated frontal view, about 25 degrees down: see the food and the elliptical tops of vessels, never overhead/isometric. Same camera for every object in the set.
Composition: isolated complete dish centered in a 1024x800 landscape frame, occupying approximately 88% of width, with the plate/tray base at 89% of image height. Leave 6% clear padding on all sides; no cropped utensils or food. Ground plane is implied only. Output a real transparent RGBA background, including between separate vessels, preserving smooth edges. No cast shadows, contact shadows, glow, tabletop, room, label, text, logo, price, UI, border or watermark.
Avoid photorealism, glossy 3D, airbrushing, soft gradients, fine texture, individual rice grains, tiny fussy garnishes, detailed wood grain, visual clutter and excessively ornate ceramics. The subject should read clearly at 250 pixels wide.
Input image 2 is the approved FIRST SPRITE of this set, a rice-ball plate. Match its line weight, material treatment, flat painted planes, gently handmade shapes and appetizing color strength closely. Do not copy its food into this new dish. Keep ceramic outlines warm dark brown and ceramic bands muted celadon.
Subject: NOODLE SOUP. One substantial round celadon ceramic bowl on a small matching saucer. It contains deep amber broth, a generous visible nest of thick golden noodles drawn as six or seven broad appetizing curls, two rich jammy egg halves with golden-orange yolks, two bold dark-green bok choy leaves and three simple thick brick-red slices of braised mushroom or tofu. Enough broth remains visible to read as soup. A pair of plain dark wooden chopsticks rests together neatly across the far rim, fully inside the frame. The bowl has a thick cream rim and one simple celadon band; no fine patterns. Give the bowl a convincing curved belly with two flat color planes. No other dishes, tea, spoons or steam.

### dish-fish.png — final prompt

Use case: stylized-concept.
Asset type: one transparent food sprite for a hand-drawn 2D wuxia game's food seller.
Input image 1 is a STYLE and CAMERA reference: the existing food shop screenshot. Preserve its bold warm dark-brown linework, slightly imperfect hand-drawn contours, chunky readable shapes and restrained ochre/cream/olive palette; improve the FOOD illustration, not the UI. Do not reproduce the screenshot, background, table or text.
Make the dish appetizing, generous and stylish, with a few large well-chosen ingredients and curved silhouettes. Confident thick outer outlines, thinner sparse interior marks, two or three hard-edged flat color planes per material. Warm cream porcelain with muted celadon accents; golden toasted food, deep amber sauces, fresh leafy greens and small brick-red accents. Crisp and clean, suitable beside the simple stick-figure characters. Slightly elevated frontal view, about 25 degrees down: see the food and the elliptical tops of vessels, never overhead/isometric. Same camera for every object in the set.
Composition: isolated complete dish centered in a 1024x800 landscape frame, occupying approximately 88% of width, with the plate/tray base at 89% of image height. Leave 6% clear padding on all sides; no cropped utensils or food. Ground plane is implied only. Output a real transparent RGBA background, including between separate vessels, preserving smooth edges. No cast shadows, contact shadows, glow, tabletop, room, label, text, logo, price, UI, border or watermark.
Avoid photorealism, glossy 3D, airbrushing, soft gradients, fine texture, individual rice grains, tiny fussy garnishes, detailed wood grain, visual clutter and excessively ornate ceramics. The subject should read clearly at 250 pixels wide.
Input image 2 is the approved FIRST SPRITE of this set, a rice-ball plate. Match its thick dark-brown line weight, gently handmade contours, crisp painted color planes, tableware colors and appetizing warmth closely. Do not copy its rice ball into this dish. Use substantial ingredients, not tiny garnish.
Subject: GRILLED RIVER FISH. A whole freshly grilled river fish on a broad shallow cream-and-celadon oval serving plate. A generous golden-brown fish body with three strong dark diagonal grill scores, a subtle amber glaze shown with just two broad highlight strokes, a simple small head/eye and tidy fins and tail. It should look like delicious cooked food, not a live cartoon pet. Alongside it on the plate: two chunky lime wedges, a small leafy-green garnish and two or three thick brick-red chili slices. Sparse dark sauce pools contained INSIDE the plate, not cast shadows outside it. The fish is horizontal, tail left, head right, shown from the same elevated frontal table camera as the reference. Keep all food comfortably inside the plate, plate fully in frame. No rice, bowls, tea, steam, cutlery or extra dishes.

### dish-feast.png — final prompt

Use case: stylized-concept.
Asset type: one transparent food sprite for a hand-drawn 2D wuxia game's food seller.
Input image 1 is a STYLE and CAMERA reference: the existing food shop screenshot. Preserve its bold warm dark-brown linework, slightly imperfect hand-drawn contours, chunky readable shapes and restrained ochre/cream/olive palette; improve the FOOD illustration, not the UI. Do not reproduce the screenshot, background, table or text.
Make the dish appetizing, generous and stylish, with a few large well-chosen ingredients and curved silhouettes. Confident thick outer outlines, thinner sparse interior marks, two or three hard-edged flat color planes per material. Warm cream porcelain with muted celadon accents; golden toasted food, deep amber sauces, fresh leafy greens and small brick-red accents. Crisp and clean, suitable beside the simple stick-figure characters. Slightly elevated frontal view, about 25 degrees down: see the food and the elliptical tops of vessels, never overhead/isometric. Same camera for every object in the set.
Composition: isolated complete dish centered in a 1024x800 landscape frame, occupying approximately 88% of width, with the plate/tray base at 89% of image height. Leave 6% clear padding on all sides; no cropped utensils or food. Ground plane is implied only. Output a real transparent RGBA background, including between separate vessels, preserving smooth edges. No cast shadows, contact shadows, glow, tabletop, room, label, text, logo, price, UI, border or watermark.
Avoid photorealism, glossy 3D, airbrushing, soft gradients, fine texture, individual rice grains, tiny fussy garnishes, detailed wood grain, visual clutter and excessively ornate ceramics. The subject should read clearly at 250 pixels wide.
Input image 2 is the approved FIRST SPRITE of this set, a rice-ball plate. Match its thick dark-brown line weight, gently handmade contours, crisp painted color planes, tableware colors and appetizing warmth closely. Do not copy its rice ball into this dish. Use substantial ingredients, not tiny garnish.
Input image 3 is a companion dumpling-and-tea sprite from the SAME SET; match its plump dumplings and simple bamboo/ceramic treatment, not its exact layout.
Subject: TEMPLE FEAST. A generous, attractive wuxia barracks meal on one sturdy low rectangular wooden serving tray, its front edge horizontal and its visible top in a gentle frontal perspective. Four clear groups: a celadon bowl piled with warm white rice at rear left; two plump golden-cream steamed dumplings on a small plate at rear right; a small grilled golden river fish with three dark grill marks on a shallow oval plate at front center; a compact serving of dark leafy greens with brick-red braised tofu at front right. One small amber-tea cup nestles at the back edge. Keep the groups large and readable rather than many tiny pieces; a full nourishing spread, tidy and appetizing. No soup bowl, decorative flowers, elaborate patterns or floating food. All vessels sit on the tray, with little readable gaps; tray is one clean silhouette and entirely in frame. No steam, extra utensils or shadows.

## Latest revision: monster

Built-in image_gen edit, integrated into the final asset:

Correct TWO architectural issues in this simple 2D wuxia game room. 1) LEFT doorway: rebuild it as a doorway CUT FLUSH INTO the receding LEFT SIDE WALL, with its jambs and sloping lintel following exactly the same perspective as that side wall. Remove the free-standing frame protruding into the floor. It must open out of the left edge of the screen into a genuinely dark side passage, not face the viewer as a front-wall doorway. Keep its threshold roughly at the left-side room entrance near x140,y560 in a 1600x900 scene. 2) BACK hallway: replace the flat pale END WALL visible through the central doorway with a DARK OPEN DOORWAY that clearly continues farther into the building. Keep a short visible wooden floor leading into it; it must not look like a dead end. Preserve the rest of this image: the broad clear ochre floor, warm cream and brown palette, framing, lanterns, window, ceiling, back wall height, central approach lane, simple bold hand-drawn outlines and low detail. No people, portal, props, labels, UI or extra exits. Wide 16:9.

## Latest revision: service-table

Built-in image_gen edit, integrated into the final asset:

Edit this image with one restrained value change. Make ONLY the background above the wooden tabletop a little darker to draw attention to the table. Darken the plaster wall, window panes, timber beams and hanging red banner in the upper third by about 20–25%, keeping their warm brown/cream/red colors and same simple hand-drawn style. Preserve ALL foreground table pixels, its bright warm honey-brown surface, outline, plank divisions, front lip, position, framing and proportions unchanged. No new light effects, no glow, no shadows, no added objects or text. This should still be a warm barracks, just with a quieter darker background behind the table. Same 16:9 size.

Generated backgrounds use the built-in image_gen tool. Final room files are under public/images/rooms/{monster,training,ending}; the shared close-up tabletop is public/images/services/table.png. Rejected layout variants remain outside public. The five dish PNGs now use the generated art documented above. Bottles, room props and emblem remain hand-authored vector shapes in scripts/ui/service-art.mjs and scripts/build-room-details.mjs.

## monster

Built-in image_gen; final prompt:

Edit this game background's spatial proportions. Keep its simple warm brown/ochre/cream flat MS Paint game art and all existing subjects. The BACK WALL is currently much too tall. Reduce the entire back wall so its bottom edge is at y290 in a 1600x900 image (32% of image height). Increase the clear wooden floor to occupy all of y290..900, the lower two thirds. The back-center open doorway must be centered x800 with its opening spanning y60..285; a player entering at x800,y270 must be standing in the doorway floor, not on a wall. Keep the left wall passage at the left edge, its floor at scene y560; no right or front exits. Keep the floor almost empty and center approach clear. No portal, furniture, people, text, UI or extra doors. Strong simple dark brown outlines, muted warm palette, no added detail. Wide 16:9.

## training

Built-in image_gen; final prompt:

Simple MS Paint-like 2D wuxia browser game art: bold dark brown outlines, flat solid color fills, limited muted warm palette, basic polygon and ellipse shapes, slightly imperfect hand-drawn lines. Intentionally low detail, like an achievable amateur Flash game background. NO painterly texture, gradients, grain, realistic lighting, ornate detail, text, UI, or characters. Frontal slightly elevated game view, see tops of objects.
Asset: 16:9 game room background, logical scene 1600x900. A quiet military barracks practice hall in a wuxia temple, warm wood, practical and well used. Back wall across top third, one broad lattice window, two plain hanging lanterns. Large clear flat wooden floor below. EXACTLY ONE exit: bottom center x800,y805, shown as a gap in a low foreground railing, looking down into a short flight of wooden stairs. Back, left and right walls are solid, NO doors in those walls. Leave empty floor around x800,y470 for three separate wooden training posts, DO NOT paint posts, weapons, furniture or people here. Slightly imperfect confident dark outlines, warm ochre and brown blocks. Minimal details, friendly safe barracks mood. No UI or text. Output wide 16:9.

## ending

Built-in image_gen; final prompt:

Edit only the layout proportions of this simple warm wuxia outdoor game background. Preserve the temple gate, sandy road, grass, rocks, hills, sky and hand-drawn MS Paint-like style. The temple gate is too tall and low. Compress and move the entire temple wall and gate into the TOP 30% of the 1600x900 image. The centered doorway at x800 must have its dark opening across y100..215, short stone steps finishing by y270. Everything BELOW y290 should be the broad walkable sandy path and grassy edges. A player spawning at x800,y270 must stand at the bottom of the temple steps on the road. Gate should look modest, distant and correctly scaled to the broad foreground path. Do not add people, labels, UI or other entrances. Same colors and low detail, wide 16:9.

## service-table

Built-in image_gen; final prompt:

Simple MS Paint-like 2D wuxia browser game art: bold dark brown outlines, flat solid color fills, limited muted warm palette, basic polygon and ellipse shapes, slightly imperfect hand-drawn lines. Intentionally low detail, like an achievable amateur Flash game background. NO painterly texture, gradients, grain, realistic lighting, ornate detail, text, UI, or characters. Frontal slightly elevated game view, see tops of objects.
Asset: a 16:9 background for a CLOSE-UP INTERACTIVE SHOP TABLE in a wuxia barracks, logical 1600x900. Camera looks slightly down over a large EMPTY wooden dining/apothecary counter. Top 23% of image: simple warm cream plaster and dark timber back wall, a restrained lattice window edge, no people. From y250 to y820 a very broad flat warm honey-brown tabletop, nearly filling width edge to edge, with a simple front lip at y820. The EMPTY TOP SURFACE must be continuous and unobstructed, leaving space for FIVE game item sprites in one wide row. Draw nothing on the tabletop: NO food, NO plates, NO bottles, NO cloth, NO tableware, NO shadows, NO price cards. Only 4-6 plain plank divisions and a few sparse wood marks, thick confident slightly imperfect dark brown outlines, almost no texture. The game overlays food/bottles and labels later. This is a physical sturdy mess-hall table, not a UI panel or framed picture. NO text, logos, UI or characters. Output wide 16:9.
