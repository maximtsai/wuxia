# Temple room artwork

## Right doorway structure from user reference — 2026-11-22

The user supplied a room reference to clarify the remaining junction between the
right doorway and the outermost room support. This built-in image generation edit
mirrors the reference's left-side doorway construction: proper stone post boots,
a stout far jamb, a readable paneled side-wall return, a lintel with simple corbels,
and a visible paneled indoor passage. The footing and chair rail terminate
against the posts instead of leaving an unsupported narrow strip.

The narrowed windows keep their clearance from the central braces. Room footprint,
lanterns, gateway, resting mat, scrape marks and all gameplay remain unchanged.
The user's reference is preserved as
`references/art-pass/human-room-perspective-v3/door-structure/structure-reference.png`.
The intermediate image and room-art data are under that folder's `before/`;
the selected image and matched capture are under `after/`, also updating the main
pass's final image/capture and `public/images/rooms/human/background.png`.
The export is losslessly compressed and checked for zero pixel differences.

### human/background.png — final reference-based doorway construction prompt

Use case: precise-object-edit.
Input image 1 is the EDIT TARGET: the current Human Gateway room. Input image 2 is the user's STRUCTURAL REFERENCE. Use ONLY the LEFT SIDE DOORWAY and its connection to the adjacent back-wall corner post in image 2, mentally MIRRORED to make a RIGHT side doorway. Do not copy image 2's room layout, central rear door, windows, floor scale or ceiling.

Rebuild ONLY the right doorway assembly and its short connection to the room's rightmost main support in image 1. The current far jamb is a thin bare upright beside a strange narrow wall/stone strip; it does not read as a properly supported doorway. Follow the reference's construction:

- The main post where the back wall meets the side wall has a clear squat STONE PEDESTAL/BOOT, matching the other room supports.
- Just outward/forward along the RIGHT side wall, a stout far door jamb stands on its OWN matching stone boot. Show enough short paneled side-wall segment between the corner support and door jamb to read as solid construction, rather than a paper-thin sliver or a dangling diagonal strip.
- Continue that short wall segment's cream plaster, wooden wainscot, chair rail and low stone footing coherently from the corner to the far jamb. Each trim line turns with the side-wall plane and TERMINATES properly against the frame. No stray ledge or skirting line crosses the opening, no gap behind the upright, no thin triangular patch at its foot.
- A substantial sloping timber lintel rests on the jambs, with a simple supporting corbel under the far end, like the reference. Let it meet the room's upper side-wall beam naturally. Both jambs stay vertical and have readable thickness and a darker inside reveal.
- The near jamb at the extreme right edge has a visible stone foot too, naturally clipped by the image edge if needed. Keep the portal exit on the RIGHT SIDE WALL, not on the back wall and not as a freestanding arch in the room.
- Through the opening, show a short indoor passage with cream plaster above WOODEN WAINSCOT and floor planks continuing out of the right edge. This is an open side route; it must not look like a flat blank cream wall blocking the doorway.

The intent is a convincing connection between wall corner, post bases, paneled wall and door frame, exactly the kind of construction visible in image 2's LEFT entrance. Mirror that construction for the right. You may move the doorway's far jamb slightly farther toward the right edge to fit a sensible short wall segment and reveal, but keep the opening tall and useful at the existing right-side exit.

Everything else in image 1 is LOCKED: narrower room footprint and widened side walls, two newly narrowed windows and their CLEAR GAPS from the diagonal braces, empty sills, central support spacing, lantern positions, gong, shields, center portal area, warm colors, floor seams and the sharp horizontal scrape marks. No change outside the rightmost doorway/support junction and visible passage. Do not copy any other reference doorway. No portal, mat, figures, new props, weapons, text, UI, shadows, gradients, detailed textures or extra exits. Same full opaque 16:9 background in the game's simple warm hand-drawn style.

## Compact room window clearance — 2026-11-22

A final user-requested refinement narrows both windows by about 10–12% and nudges
them slightly outward, leaving visible plaster between their inner corners and
the central diagonal braces. The sills and brackets follow the windows. The
compact side walls, right passage, lantern positions and all other room contents
are retained. Generated with the built-in image generation tool.

The intermediate compact room and screenshot are preserved under
`references/art-pass/human-room-perspective-v3/window-clearance/before/`.
The selected PNG and capture are in its `after/` folder, also updating the main
pass's final `after/` and `public/images/rooms/human/background.png`. PNG export
is lossless, verified with zero pixel differences from the generated image.

### human/background.png — final window clearance prompt

Use case: precise-object-edit.
Input image 1 is the EDIT TARGET, the newly narrowed Human Gateway guardroom background.

Make ONE SMALL ARCHITECTURAL REFINEMENT ONLY. The inner upper corners of both window frames crowd or touch the diagonal timber braces beside the central portal bay. Give BOTH WINDOWS a clear modest gap from those braces.

Reduce the width of BOTH identical windows by about 10-12%, without changing their height or vertical placement. Nudge the left window about 8 pixels LEFT and the right window about 8 pixels RIGHT in this native 1672x941 image. Keep them a matched pair. Resize and move EACH corresponding sill and its brackets as part of that window assembly, preserving the same thickness and top/bottom heights. Adjust the lattice cleanly to fit the slightly narrower opening. Keep comfortable cream-plaster space between each window's INNER upper corner/frame and the nearby diagonal brace: roughly 15-25 pixels of visible gap, not a near-tangent or touching tips. The window and sill edges should also have breathing room from the central vertical posts. Make this a restrained refinement, not a dramatic relocation or tiny windows. Both sills remain completely EMPTY.

LOCK every other part of image 1: do NOT alter, shorten, thin or move the diagonal braces or central posts to make room. Keep the newly widened side walls, right-side passage, corner/stone-footing junction, room scale, floor/back-wall boundary, all colors, lantern locations, gong, shields, floor planks and the sharp horizontal scrape marks. Keep the central portal space and the bottom-left floor clear for the separate gateway and mat sprites. Do not draw a portal, mat, person, extra prop, text, UI, glow or shadow. Same crisp simple hand-drawn warm style. Output the full opaque background in exactly the same 16:9 framing.

## Compact Human Gateway walls and right passage — 2026-11-22

The user marked the awkward stone-footing/door-frame junction on the right and
requested less side space, wider side walls and windows closer together. This
built-in image generation edit uses the existing background as its visual target
and a native architecture guide for the revised geometry.

The rear corners move inward, making both receding side walls wider. The window
bays move toward the centre and retain matched empty sills. The gong moves beneath
the left window and the shields fit beneath the right window. The right passage
is rebuilt within the side-wall plane: raised lintel, vertical jambs, wall depth
and a short stone footing that stops at the far jamb rather than leaving a stray
strip behind a freestanding post. The central portal space and angular horizontal
floor wear remain. No new exits or gameplay bounds are introduced.

The original background and room-art data, plus unchanged portal/mat PNGs, are
preserved under `references/art-pass/human-room-perspective-v3/before/`. The guide
is `room-perspective-guide.svg` and `.png` in that pass folder; the selected image
and matched in-game capture are under `after/`. The installed background is
`public/images/rooms/human/background.png`. Export is losslessly compressed and
checked for zero pixel differences from the generated image.

Only the lantern face data follows the new composition: approximately (304,100)
and (1300,100). The gateway, resting mat, guard, doorway interaction positions and
all gameplay code are unchanged.

### human/background.png — final compact room perspective prompt

Use case: precise-object-edit, architectural perspective correction.
Asset type: opaque background for the Human Gateway room in a hand-drawn 2D wuxia browser game.

Input image 1 is the EDIT TARGET and STYLE reference, the current complete room. Input image 2 is an ARCHITECTURE/PLACEMENT GUIDE ONLY. Follow the guide's narrower back wall, wider side walls, closer window positions and right-side opening geometry; carry over image 1's actual hand-drawn linework, timber details, lattice windows, colors and floor. Do not copy the guide's placeholder circles, blank windows, simplistic untextured floor or bare ceiling.

The user finds the right side janky and the left side too wide/open. REBUILD THE SIDE WALLS so the room feels slightly more compact, rather than moving a free-standing doorway around. The BACK WALL now fits between approximately x210 and x1390 in a logical 1600x900 image, with its floor boundary kept near y350. This makes the LEFT and RIGHT SIDE WALLS broader and brings the rear corners in from the edges. Both side-wall floor edges retreat toward the same central vanishing point near (800,-180): the left floor edge runs from about (0,540) to (210,350), and the right from (1390,350) toward (1600,540). Keep vertical posts truly vertical. Join the plaster, wainscot and stone footing coherently at those corners.

RIGHT PASSAGE, the crucial fix: EXACTLY ONE exit, cut FLUSH INTO THE RIGHT SIDE WALL, not on the front wall and not a detached arch or post standing on the floor. Use the guide's receding opening, roughly between its far jamb at x1430 and near jamb near x1590. Both jambs are vertical. A properly raised sloping lintel and visible thick reveal sit IN that side-wall plane. The passage opens out of the right edge with a short visible indoor floor continuing beyond it, not into a flat dead-end wall. The back wall's horizontal stone footing must end flush at the right rear corner, wrap onto only the short solid side-wall segment, and STOP at the far door jamb. No stray horizontal ledge continuing into the opening, no little triangular gap or sliver of floor/stone trapped behind the frame, no misaligned skirting, no floating lintel, no low handrail. Build this junction as one convincing piece of architecture.

WINDOWS AND WALL FIT:
Move BOTH identical lattice windows inward toward the portal bay. Target centres about (410,140) and (1190,140), each about 190 wide, with level matching EMPTY sills near y205..225. The windows must be closer together than image 1 so they fit inside the narrower back wall, with comfortable margins from the new side corners. Keep the central posts around x580 and x1020 and the quiet solid centre x600..1000 for the separate portal. Do not shrink that portal bay.
Move the small warning gong onto the wall BELOW the left sill, centred around (410,283), so it no longer crowds the window's right edge. Fit two modest protective shields below the right sill, roughly x1145 and x1223,y282, entirely above the stone footing. No helmets, bracers, bundles, packages or any objects on the sills.
Bring the two lanterns inward with the walls: their paper-face centres near (270,95) and (1330,95), as the guide indicates. Keep the reference image's simple hanging lantern design, warm plaster and medium walnut palette, diagonal braces, square joinery pegs and low stone base.

LOCK THE FLOOR'S CONTENT AND MAIN COMPOSITION: retain the existing crisp horizontal scrape/scratch areas around the separate portal base at x620..980,y500..540 and its approach. Preserve their shape, color and placement; no soft rounded wear, vertical scuff paths or added ground shadows. Keep the broad floor below clear, and preserve the basic plank seams. A separate resting mat is already placed at bottom left; do NOT paint a mat or a person into this image. The separate stone gateway occupies x600..1000,y100..540; do NOT paint the gateway, another arch, portal opening, glow or doorway into the centre. The guard stands near (1080,490), so leave that area unobstructed. No changes to gameplay exits: right only, no left/up/down openings.

Style stays warm and economical: crisp flat fills, confident slightly imperfect dark-brown contours, chunky readable construction, restrained two/three-tone forms. No new furniture, weapons, text, UI, arrows, red annotation marks, realistic detail, gradients, grain, vignette or cast shadows. Complete opaque 16:9 background, same full framing as image 1.

## Horizontal scrape wear and guided mat perspective — 2026-11-22

The user requested sharper, more horizontal scraped areas instead of soft rounded
floor wear, and a correct perspective for the resting mat. Both edits use the
built-in image generation tool. Architecture, gate and guard remain unchanged.

The floor now has sparse jagged left-to-right scrape strips and exposed-wood
patches around the portal base and approach. Marks retain restrained contrast,
with hard broken ends rather than soft washes, vertical bands or dense fine grain.

The previous mat's rear-right corner pulled left, giving it a centered perspective.
A native geometry guide now defines its plane, with BOTH depth edges retreating
up/right toward the room's approximate vanishing point near (800,-180). The guide
is preserved as `references/art-pass/human-scrapes-mat-v2/mat-perspective-guide.svg`
and `.png`. Its 1200×600 corners are back-left (260,177), back-right (1132,177),
front-right (1025,460), front-left (70,460). The headrest follows the same plane.

The mat draw box is now centered (320,715), 340×170. This accommodates the rightward
retreat of its rear edge while keeping the front-left area and front baseline
close to the former placement. It stays behind characters, with no NPC or new
interaction. No ground shadows are added.

Original background, mat, gateway and room-art data are in
`references/art-pass/human-scrapes-mat-v2/before/`. Selected images and matched
in-game captures are in `after/`; installed files are
`public/images/rooms/human/background.png` and `resting-mat.png`.
PNG exports retain generated pixels and alpha with lossless compression verified
against the selected source files.

### human/background.png — final horizontal scrape prompt

Use case: precise-object-edit.
Input image 1 is the EDIT TARGET, the installed Human Gateway room background.

Change ONLY the floor wear near the future portal position. The current marks look like soft rounded patches arranged in vertical paths. REMOVE that soft cloudy/rubbed treatment, restore the underlying honey-brown planks, and replace it with simple HORIZONTAL SCRAPES AND SCRATCHED AREAS. These should look like wood finish scraped by boots and heavy equipment, using crisp hand-drawn angular shapes, not soft lighting.

The separate gate's base sits at logical x620..980,y500..540 in the 1600x900 game scene. Group the wear in three or four BROAD QUIET clusters immediately to its left/right and in the approach just in front:

- left of base, roughly x540..680,y485..540;
- right of base, roughly x950..1090,y485..550;
- in front, roughly x650..960,y550..620.
  In each group use only a few long irregular left-to-right scrape strips and short broken line segments. Most strokes should be 40-120 scene pixels LONG and 2-8 pixels thick, with a couple of wider exposed-wood chips. Their edges and ends are SQUARED, splintered, broken or angular. Let several parallel scratches combine into a broad worn area without making it dense. Orient them predominantly HORIZONTALLY along the boards, not up/down the screen or as receding footpaths. Avoid round patches, ovals, vertical bands, stippling, scribbles and tiny realistic wood grain.

Keep contrast restrained: slightly lighter ochre exposed wood with a few muted medium-brown scratch accents, roughly 10-15% different from the floor. NO black cracks, bright white strokes, dark dirt puddles, blurry brush edges, feathering, soft gradients, airbrushed glow or cast shadows. The wear is visible surface damage, never a portal shadow or magical circle. Keep existing plank seams visible through the clusters. Do not introduce damage across the whole floor.

Everything else is LOCKED: room framing and camera, all architecture, two identical empty window sills, lanterns, gong, shields, back-wall/floor boundary, timber braces, stone footing, right passage and all colors. Do not move floor seams outside the edited clusters. No portal, mat, figures, extra props, text or UI painted into this background. Full opaque 16:9 PNG in the same framing.

### human/resting-mat.png — final guided perspective prompt

Use case: precise-object-edit.
Asset type: transparent flat resting mat for the BOTTOM LEFT of a 2D wuxia game room.
Input image 1 is the EDIT TARGET: the current straw mat sprite. Input image 2 is a PRECISE GEOMETRY GUIDE. Use its mat quadrilateral and HEADREST PLANE, but NOT its cream background or mechanically perfect drawing style.

The current mat perspective is wrong. Replace its shape with image 2's asymmetric parallelogram/trapezoid. This is the only structural change. Match the guide CORNERS when normalized to its 1200x600 canvas:
BACK LEFT (260,177), BACK RIGHT (1132,177), FRONT RIGHT (1025,460), FRONT LEFT (70,460).
The back-right corner MUST be clearly farther RIGHT than the front-right corner, by about 9% of the mat's front width. The back-left corner retreats right by about 20% of that width. BOTH short depth edges recede UP AND RIGHT. Long edges remain horizontal. Do not make a symmetric trapezoid, a centered product view, a diamond, or a right edge that tilts left toward the back. Follow the GUIDE shape closely; it is calculated for the room's shared vanishing point.

Preserve the original mat's warm straw/ochre centre, quiet muted olive binding, chunky dark-brown confident slightly imperfect contours and four broad reed bands. The bands must lie on the new plane, with their short ends following those same depth edges. Keep just one tiny plain folded cloth headrest at the far-left end, itself aligned to the mat's plane like the guide. Preserve the very thin mat thickness; it lies flat, with no legs or raised mattress sides. Clean broad flat color planes, no fine weave, texture grain, tiny stitches, glossy highlights or added decoration.

Output the complete revised mat and headrest on REAL TRANSPARENT RGBA background, including around and below the mat. Same wide 2:1 canvas as the guide, with the same clear padding. Keep the exact guide alignment within the canvas so it can be placed correctly in game. Do not output the guide's cream background, geometry labels, grid, floor, room, cast/contact shadows, people, blankets, weapons, text, UI or watermark.

## Fresh Human Gateway room and resting mat — 2026-11-22

The user requested a new Human Gateway background generated from scratch, then
specified empty window sills, a bottom-left resting mat for a future NPC, and
broad low-contrast wear around the portal. The initial generation uses Provision
Hall only as a style/palette reference, not the previous Human Gateway as an edit
target. A follow-up adjusts wall/floor proportions; the mat receives a separate
perspective refinement. All art uses the built-in image generation tool.

The new warm guardroom uses reinforced timber, a low stone footing, two matched
empty window sills, a warning gong and wall-mounted shields. The former helmet and
bracers are absent. Broad rubbed-wood patches sit around the existing portal's
base and approach, without adding dark ground shadows or dense tiny scratches.
The simplified gateway PNG, guard position, right-side exit and gameplay remain
unchanged.

`resting-mat.png` is a separate flat background-layer prop at (300,710), drawn
280×145, leaving its middle clear for a later resting character. No NPC or new
interaction is added. Its short edges recede gently up/right for the left side
of the room. Lantern face coordinates follow the new art at (181,95) and
(1420,95). These are room-art data changes only.

Original background, gateway and room-art data are preserved in
`references/art-pass/human-fresh-v1/before/`. Selected PNGs and matched in-game
captures are in `after/`; installed files are
`public/images/rooms/human/background.png` and `resting-mat.png`. Generated alpha
is preserved for the mat. PNG exports are losslessly compressed and checked for
zero pixel differences from the selected generated images.

### human/background.png — from-scratch generation prompt

Clean hand-drawn 2D wuxia browser-game environment: confident slightly imperfect dark-brown contours, crisp flat fills, a restrained warm palette and broad geometric forms. Moderate construction detail and sparse practical barracks furnishings, all readable as large shapes. Use two or three hard-edged color planes to show form. Frontal slightly elevated view; see tops of objects. NO painterly shading, gradients, grain, realistic fine texture, ornate patterns, text, UI or characters.

Use case: stylized-concept.
Asset type: BRAND-NEW 16:9 Human Gateway guardroom background, drawn from scratch for a 1600x900 scene.
Input image 1 is ONLY a STYLE/PALETTE reference from another room in the game. Do not edit it or copy its room layout, stairs, shelves, pots or door arrangement. Invent a fresh coherent guardroom composition that will host a separate stone portal.

A warm fortified wuxia barracks interior: substantial walnut timber framing, warm muted ochre plaster, a low band of sturdy wooden wall panels on a broad warm-grey STONE FOOTING, and a honey-brown plank floor. A clean solid central plaster bay between stout posts gives the separate portal a focal setting. Use a couple of broad diagonal timber braces and plain square joinery pegs to suggest reinforcement. The mood is alert and prepared but still a safe place for comrades. Keep the wood medium warm brown, darker than the floor; do not make it bright yellow or almost black.

Camera/layout requirements:

- Back-wall/floor junction runs across at approximately y310 (top third). Lower two thirds are a broad clear wooden floor with quiet plank seams, obeying one gentle frontal perspective.
- TWO identical simple rectangular lattice windows on the back wall, centred near x360 and x1240. Use the same size (about 240x120), upper height and lower height for both. Both matching plain sills have their upper edge on the EXACT SAME horizontal line at y205 and lower edge at y225. Both window sills are EMPTY. NO helmet, bracers, folded cloth, parcel, bedroll, packages, pots or any small sill objects.
- TWO restrained hanging lanterns, paper-face centres at precisely (200,82) and (1400,82), matching existing lighting. Do not add a third lantern.
- EXACTLY ONE ROOM EXIT: a full-height open passage cut FLUSH into the receding RIGHT SIDE WALL, threshold around (1460,560), going out of the right edge. Tall vertical jambs, raised sloping lintel above head height, clear indoor floor continuing through. Frame depth edges match the right wall; no low railing, freestanding front-facing door or strange perspective. Back and left walls are solid. No stairs or opening at the front/bottom.
- Keep the centre x590..1010 free of decoration: a SEPARATE portal sprite will occupy x600..1000,y100..540, its stone feet around y520. Do NOT paint the portal, ring, plinth, an arch behind it, a center door, magical hole or portal glow into this image.
- The guard is separately drawn near (1080,490), so keep that floor/figure silhouette clear.
- Bottom-left floor area x150..460,y620..790 stays simple and clear: a separate resting-mat sprite will be added there later. Do NOT draw a mat, cushion, bed or resting person in this background.

Sparse defensive cues, mounted on the walls only: one small bronze warning gong near the left side of the central bay, and one or two plain round protective shields hung safely on the wall beneath the right window. Keep the shield bottoms ABOVE the floor junction. No weapons, spears, swords, bows, weapon racks, armor mannequins, furniture, crates or floor obstacles. No tiny visually ambiguous props.

IMPORTANT FLOOR WEAR, directly requested by the user: add a few LOW-CONTRAST BUT BROAD areas of worn finish, rubbed wood and scuffing AROUND WHERE THE PORTAL WILL SIT. The separate gate base covers roughly x620..980,y500..540. Show broad irregular rubbed patches just to the sides of that footprint (roughly x550..650 and x950..1050,y480..560), plus a gently widened foot-traffic wear patch in the foreground approach x650..960,y535..640. Use slightly lighter or desaturated honey/umber wood shapes, only about 8-12% different in value from the floor. A few short thick faded scrape strokes may explain the wear. Keep the underlying plank seams visible. These are physical wear marks spread across several planks, NOT a ground shadow, black scorch mark, crack network, circular magic mark, crater, dark muddy stain or many tiny scratches. Leave the rest of the floor mostly clean. No cast shadows anywhere.

Keep the illustration economical, crisp and readable beside thick-stroke stick figures. Two or three flat material tones, no realistic wood grain, soft rendered lighting, gradients, fine texture, vignette or dense ornament. No characters, words, glyph labels, UI, signs or arrows. Fill the complete 16:9 image edge to edge, opaque PNG.

### human/background.png — wall/floor proportion refinement

Use case: precise-object-edit.
Edit this newly generated wuxia guardroom background with ONE structural correction: its BACK WALL is too tall for the game's actor placements. Reduce the complete back wall, including the lower wooden panels and stone footing, to finish at scene y310 in a 1600x900 image, about 34% of the image height. The floor/back-wall junction is currently around 45%; RAISE that boundary to 34%, giving the lower TWO THIRDS back to the open wooden floor.

Keep the new architecture and broad design: warm muted plaster central bay, stout posts and diagonal braces, low warm-grey stone footing, two matching plain lattice windows and EMPTY sills, small left warning gong and simple right protective shields. Compress/raise the windows, sills, shields and wall panels enough that everything fits cleanly above the new floor boundary. Both sills stay identical in height and construction. The shields remain fully on the wall, not touching or overlapping the floor. Stone footing becomes a thinner low band. Posts end naturally on it, not as floating or stretched timber. Preserve the warm medium walnut and ochre palette and simple hand-drawn broad planes.

Keep both hanging lantern PAPER FACE CENTRES at logical (200,82) and (1400,82) in the 1600x900 scene. Keep the right-side exit as a proper full-height passage in the RIGHT SIDE WALL, with raised lintel, vertical jambs and indoor floor continuing through. Its walkable threshold remains around (1460,560); do not shorten it into a railing while changing the BACK wall. There are no other exits.

Preserve the BROAD, LOW-CONTRAST FLOOR WEAR, but keep it around the future portal base at logical x620..980,y500..540 and its foreground approach y540..640, rather than sliding it up against the new wall. Slightly desaturated rubbed wood, broad quiet scraped areas and visible plank seams; no tiny texture, dirt stains, black marks, cast shadows or craters. Leave the bottom-left floor clear for a separate mat, x150..460,y620..790.

No helmets, bracers, packages or anything on the window sills. Do not paint a portal or a mat; those are separate game sprites. No people, furniture, weapons, text, signs, UI, extra ornament, cast shadows, gradients or realistic textures. Same 16:9 framing and chunky confident dark-brown outline style. Full opaque background.

### human/resting-mat.png — generation prompt

Use case: stylized-concept.
Asset type: one separate transparent RESTING MAT prop for the bottom-left floor of a hand-drawn 2D wuxia barracks game.
Input image 1 is ONLY a STYLE, CAMERA AND PALETTE reference from the game's warm barracks interiors. Do not copy the room. Generate a new simple mat, not a room edit.

A modest practical straw/reed resting mat for a tired martial guard to lie on. One broad flat rectangular padded reed mat with slightly rounded imperfect corners, muted straw/ochre centre and a simple dark olive binding. Include one very small plain folded cloth HEADREST at its back-left end, firmly resting on the mat. Do not add a second pillow, blanket, belongings or a person. The large middle/right part of the mat stays unobstructed so a resting stick-figure NPC can be drawn on top later. Read as a spartan barracks nap mat rather than a luxurious bed, rug with ornament, rolled scroll or floating cushion.

This mat will be placed LEFT of room centre, at (300,710), drawn about 280x145 in a 1600x900 scene. Match the room's mild elevated FRONTAL perspective. The long front and back edges are horizontal; the short depth edges retreat subtly UP/RIGHT toward a common vanishing point far above and to the right of the mat. The back-left corner shifts right slightly more than the back-right corner, a gentle asymmetric foreshortening. No exaggerated isometric diamond. Show the top surface and a very thin lower edge, not tall mattress sides or legs.

Style: thick confident slightly imperfect dark-brown outlines, crisp flat fills, two or three broad colour planes. Show reed weave with just FOUR OR FIVE wide quiet bands and a few large seam strokes, never fine crosshatching, fiber grain, tiny threads or ornate textile patterns. Matte warm ochre and muted olive that stand out gently against the honey floor. No soft shading, gradients, realistic texture or glossy finish. Keep all details chunky, readable at 280px wide.

Output just the complete mat and tiny headrest as one sprite, isolated on real transparent RGBA background. Wide 2:1 landscape canvas; fill roughly 90% of width and 80% of height with comfortable clear margins. The mat is flat on the floor with NO cast/contact shadow underneath or behind it. No floor plane, room, legs, people, weapons, text, labels, UI, border or watermark.

### human/resting-mat.png — perspective refinement

Use case: precise-object-edit.
Edit this resting-mat sprite ONLY to correct the perspective for its placement on the LEFT of a game's room. Keep its warm straw centre, quiet olive binding, four broad woven bands, dark brown confident outlines, tiny plain folded headrest and real transparent background. Keep the same overall width, shallow soft thickness and flat top.

The current shape is a symmetrical trapezoid with both back corners pulled inward. Replace that with a GENTLY ASYMMETRIC plane whose depth edges recede UP/RIGHT toward the SAME vanishing point far above and to the RIGHT of the mat:

- Front long edge remains horizontal.
- Rear long edge remains horizontal.
- The back LEFT corner shifts to the RIGHT by roughly 6-8% of mat width relative to the front left corner.
- The back RIGHT corner is almost directly ABOVE the front right corner, or slightly farther RIGHT by about 1% of width; it must NOT shift noticeably left.
  This is a floor mat to the left of the camera centre, not a centred isometric product rendering. Keep the long axis across the screen; only a mild change, no dramatic rotated diamond or diagonal front edge. The little headrest stays at the far-left end of the mat and shares its new plane.

Keep the entire mat uncropped in a wide approximately 2:1 canvas with at least 5% clear padding all around. Do not add fine weave, stitching, patterns, extra bedding, blankets, people, legs, floor, room, text, UI, glow or shadows underneath it. Only the complete revised mat/headrest on transparent RGBA.

## Human Gateway portal simplification — 2026-11-22

The user found the carved gateway slightly too detailed for the surrounding art.
This built-in image generation edit retains its heavy silhouette, inner depth,
block divisions, six glyphs and four paper wards, while removing bright all-edge
bevel highlights, most chips and the rendered glyph bevels. The room background,
draw size and gameplay are unchanged. Original art and matched in-game captures
are preserved in `references/art-pass/human-gate-simplified-v1/before/`; the
selected sprite and capture are in `after/`. The installed asset is
`public/images/rooms/human/gateway.png`. Transparency is retained, and PNG export
is compressed losslessly with zero pixel differences from the generated original.

### human/gateway.png — final restrained simplification prompt

Use case: precise-object-edit.
Asset type: transparent stone portal prop for a simple hand-drawn 2D wuxia browser game.
Input image 1 is the EDIT TARGET: the current heavy carved stone gateway. Input image 2 is the room's STYLE REFERENCE ONLY. Keep the room unchanged; output just the portal sprite.

Make a RESTRAINED SIMPLIFICATION of image 1 so it belongs with image 2's chunky flat illustration. The user likes the heavy design but finds it just slightly over-detailed and too rendered. Preserve the current design and silhouette; reduce surface rendering by roughly a quarter.

Changes:

- Remove the conspicuous pale cream bevel stripe running around nearly every masonry block. Replace the busy faceted edge treatment with simple clean stone faces and just one broad darker inner-side plane.
- Flatten the stone shading into TWO main warm-grey/taupe tones: the front face and the inner/side face. No soft gradients or modeled highlights. Keep the deep inner reveal so the ring still looks thick and heavy.
- Reduce chips and cracks to two or three broad small notches across the entire gate. No web of fine chips, pale crack lines or texture.
- Keep the existing six invented rune-like seal characters in their same blocks, but draw them as simpler shallow DARK ETCHED STROKES. Remove the little bright bevels and multiple drop-shaded faces inside every glyph; they should read as sparse incised marks, not glossy embossed logos. Keep the angular seal-script character and the same approximate size.
- Give the supporting feet and plinth the same simple two-tone treatment, retaining their heavy shape and block joints without multiple edge highlights.

LOCK these: exterior footprint, opening size, ring thickness, proportions, square 1254x1254 canvas framing, front-on view, keystone, masonry divisions, two feet, horizontal base, four parchment ward strips with muted red seal marks, dark-brown confident outlines and real transparent alpha. The opening must stay completely transparent. Do not shrink the entire gate, thin the ring, enlarge the opening or remove the glyphs. Keep it a substantial stone seal gate. Match the simple warm outlines and broad flat color planes in image 2; a few bold readable details rather than polished 3D-looking bevels.

Only the gate, complete and centered with the same margins. No room, floor, shadows under the gate, glow, portal energy, texture noise, extra ornaments, text, UI, weapons, people, opaque background or watermark. Preserve transparency inside and outside the ring.

## Human Gateway defensive preparation and carved gate — 2026-11-22

Generated with the built-in image generation tool. The two window sills are now
aligned, with guard helmet/bracers replacing the packed cloth and parcel. A small
warning gong and wall-hung shields establish defensive preparation. The loose
travel-bundle prop is removed from this room; its shared asset is retained for
other uses. Fixed details stay on the wall and the floor remains clear.

The separate gateway retains its x800/y320 centre and 400×440 draw size. Larger
stone blocks, a beveled inner reveal, stronger feet and sparse invented seal-script
carvings give it more weight. Its opening and surrounding canvas retain real alpha.
The right-side passage, lantern positions, warm room palette and actor/interaction
locations remain as before. No ground shadows or new gameplay obstacles are added.

Original background, gateway, shared bundle and room-art data are in
`references/art-pass/human-warded-v1/before/`. Selected images and matching in-game
screenshots are in `after/`; installed PNGs are
`public/images/rooms/human/background.png` and `gateway.png`. Exports are compressed
losslessly, with zero pixel differences verified against their generated originals.

### human/background.png — initial redesign prompt

Clean hand-drawn 2D wuxia browser-game environment: confident slightly imperfect dark-brown contours, crisp flat fills, a restrained warm palette and broad geometric forms. Moderate construction detail and sparse practical barracks furnishings, all readable as large shapes. Use two or three hard-edged color planes to show form. Frontal slightly elevated view; see tops of objects. NO painterly shading, gradients, grain, realistic fine texture, ornate patterns, text, UI or characters.

Use case: precise-object-edit.
Asset type: opaque 16:9 Human Gateway room background, logical scene 1600x900.
Input image 1 is the EDIT TARGET: the installed warm timber Human Gateway background. Keep its framing, camera, palette, clear floor, room dimensions and the CORRECT FULL-HEIGHT RIGHT SIDE PASSAGE. This is a warm defended martial barracks, not a cave or a domestic lounge.

Correct the two mismatched WINDOW SILLS. Give both windows matching thick wooden sills, with identical construction, top height, front-face depth and bracket length. Align their upper surfaces on the SAME HORIZONTAL at scene y205 (roughly 23% of image height) and their fronts at scene y230. Keep the windows' lower lattice edge at the same height too. Keep both window sizes and horizontal positions balanced. These sills are on the same frontal back wall, so there must be no left-versus-right vertical offset. Do not let the items on top change the perceived sill height.

Remove the folded blankets/cloak and tied parcel from the left sill; no packages or bedrolls anywhere. Replace the existing calm packing/storage feel with SPARSE DEFENSIVE PREPARATION fixed to the back wall:

- On the left sill, one plain dark iron guard helmet with a simple warm-brass brow band, plus a compact pair of padded leather bracers. Make them recognizable with large clean silhouettes, no tiny buckles or fine armor detail.
- At the right window, a SMALL round bronze warning gong on a simple wall bracket to the side of the window, with a short padded striker hanging next to it. Keep it modest and away from the doorway.
- Below the right sill, hang two plain reinforced round wooden SHIELDS on wall pegs, overlapping slightly. One has a broad muted brick-red central band, the other a dull iron rim. These are protective equipment, not decorative heraldry. Keep them fully above the floor line and out of the guard's standing silhouette.
  Use just these purposeful groups, without filling every empty wall area.

The central back-wall span at x590..1010 stays quiet and free for a separate stone portal prop; do NOT paint a portal, arch, wall opening, rune circle or center door there. The guard stands just right of the portal, around x1080 with feet at y490, so leave the foreground of that area clear. All props added here are small fixed wall/sill details, with no floor obstacles.

LOCK the existing floor seams, floor/back-wall boundary near y320, timber posts and square pegs, two hanging lanterns and their positions, warm cream plaster and slightly darker walnut wainscot. Keep the entire open lower two thirds empty. Keep the right-hand doorway's jambs vertical, raised lintel near the top edge and indoor floor continuing through; do not lower it into a railing. Left wall remains solid. No extra exits, freestanding barricades, additional shelves, sacks, supply crates, packages, people or weapons such as spears, swords, bows or staves. No text, labels, actual readable characters, UI, cast shadows, vignette or glow. Same 16:9 full opaque background.

### human/background.png — sill, wall mounting and lantern refinement

Use case: precise-object-edit.
Input image 1 is the EDIT TARGET, a nearly finished Human Gateway room background. Image 2 is the original room, a POSITION reference only for the lanterns and floor. Keep image 1's new helmet, bracers, shields, simple warm barracks style and empty central wall.

Make ONLY these small corrections:

1. The two back-wall WINDOW SILLS must be genuinely identical in vertical placement and shape. Align BOTH upper front edges to the SAME HORIZONTAL IMAGE ROW and BOTH bottom front edges to the same row. In image 1's native 1672x941 canvas, use top row about 220, bottom row about 255 and matching brackets ending around row 286. Keep their existing widths/centers. The left and right sills and their brackets should look like matched pieces attached to the same front-facing wall, not one higher or thicker.
2. The shields must be HANGING ON THE BACK WALL, not standing on or overlapping the floor. Shrink the shield pair to roughly two thirds of their present diameter and RAISE them beneath the right sill, with the lowest shield edge clearly ABOVE the back-wall/floor boundary at image row 338. Aim for 65-75px shield diameters centered around row 292, leaving a visible gap above the floor. Keep the pegs/straps connected under the right sill. Remove the dark cast shadow from under them completely. Restore the original unobstructed floor and its seams in the area where the large shields used to overlap it.
3. Restore the RIGHT hanging lantern to EXACTLY the original image 2 position, center approximately x1463,y84 in this image canvas, rather than x1515. The game's lantern light is tied to that point. Leave the left lantern at its current position. Move the small warning gong and its bracket to the OPEN WALL GAP LEFT of the right window (between the central-right timber post and that window, roughly x1120,y170), so it does not force the lantern to move or obstruct the side doorway. Keep the gong small and simple, with its padded striker.

All remaining image 1 pixels/layout/subjects stay unchanged: same wall and floor colors, floor/back-wall boundary, beams, window lattice, helmet/bracers, right doorway framing and perspective, empty central back-wall span for a separate portal, all open floor. NO portal painted into this background, no people, packages, weapons, text, UI, extra openings, shadows, glow, gradients or new decorative objects. Keep the same crisp dark-brown outlines and flat warm fills. Full opaque 16:9 background.

### human/background.png — final wall mounting cleanup

Use case: precise-object-edit. Make a very localized cleanup to this room background. Keep everything else exactly as shown.

The pair of shields at the lower right are still too large and overlap the FLOOR, making them read as leaning there. DELETE BOTH shields, their hanging straps and their brown oval shadows, then restore the clean wooden wall and the empty floor beneath them. REDRAW the pair as SMALL protective shields hanging from two pegs immediately below the RIGHT WINDOW SILL. Each new shield should be only about 50-55 pixels in diameter in this native 1672x941 image, centered approximately at (1260,295) and (1335,295). Their bottom edges must stop around y322, fully within the DARK WOODEN BACK WALL BAND, with a clear strip of wall visible between shield bottoms and floor boundary at y338. The pegs attach just under the sill, short straps connect down to the shield tops. The entire new shield pair must fit inside the box x1225..1370, y259..325. Keep the simple red-band wooden shield and iron-rimmed wooden shield designs. They are suspended, with no cast shadows at all. The floor from y338 downward in this area must be completely empty restored planks, with no shadow marks, shield edges or contact spots.

Do not change the now-aligned sills or brackets, windows, helmet and bracers, small gong left of the right window, lantern positions, timber posts, floor seams, warm colors, doorway geometry, framing, outline style or any other subject. Do not add anything else. No portal, characters, text, UI, weapons, ground shadows or glow. Full opaque 16:9 background.

### human/gateway.png — final carved heavy gate prompt

Use case: precise-object-edit.
Asset type: transparent stone portal/gateway prop for a hand-drawn 2D wuxia browser game.
Input image 1 is the EDIT TARGET, the current upright oval stone gateway. Input image 2 is a STYLE AND PALETTE reference for the room it sits in. Do NOT reproduce the room.

Refine the existing gateway into a slightly grander, HEAVIER-LOOKING defensive seal gate. Keep the same upright near-circular oval silhouette, frontal camera, centered opening, broad horizontal stone plinth and compact proportions. It will be drawn at 400x440 in game; every detail must remain bold and readable there.

Give the ring larger weighty masonry blocks, about 20% thicker toward the opening while keeping the overall exterior footprint roughly the same. Add one broad beveled face and a darker recessed INNER STONE REVEAL so the opening looks cut through deep solid stone, rather than a thin hoop. Use two or three flat warm-grey/slate planes, with restrained ochre-grey edge highlights; no metallic shine. Slight depth can show along the inner lower/right edges without making the gateway isometric. Strengthen the two supporting feet and plinth with chunky square stone construction. Include a modest central keystone; keep it a round/oval ring, not a rectangular temple gate.

Etch 6 to 8 sparse RUNE-LIKE SEAL CHARACTERS directly into the broad stone blocks around the ring, one symbol per selected block. These are invented wuxia seal-script marks, each composed of three to five strong angular incised strokes; varied but clearly from the same visual alphabet. Show them as darker stone grooves with one offset light edge to imply carving. They must not look like painted labels, Latin letters, numbers, Norse runes or real readable Chinese words. No long inscription, micro-writing, dense filigree, evenly tiled patterns or ornament covering the whole ring. Keep the four small parchment ward strips from the original, with at most one simple muted cinnabar seal mark each, secondary to the etched stone.

Style: match the game's confident slightly imperfect thick dark-brown outlines, crisp simple fills and chunky hand-painted shapes. Warm-grey stone within a warm walnut barracks, restrained danger, a secure gate built to contain a threat. Sparse broad edge chips and a few masonry joints only. The center of the opening MUST remain genuinely transparent all the way through; make the stone frame feel deeper without painting an opaque center or casting shadows into the hole. No black void, scene through the opening, glowing energy, mist, portal swirl, gradients, texture noise, realistic shading, tiny cracks, floor, ground shadow, people, weapons, UI, label or watermark.

Output only the complete gateway on real transparent RGBA background, including its center hole and around its feet. Same square canvas shape and similar clear margins as image 1; complete top and base in frame, no cropping. Do not add a background or a shadow under the plinth.

## Simplified overworld food counter — 2026-11-22

Generated with the built-in image generation tool. The new close-up dishes inspire
four simplified serving groups: rice ball, dumplings, noodle soup and grilled
fish, with tea beside the bowl. The full spread represents the feast. Bold food
silhouettes and broad color planes remain readable at the counter's roughly
500-pixel visible width. The olive cloth, table frame and legs are retained.

The counter remains at x1115, y425, width557, height188 in room-art data. Its
front and back edges are horizontal; the left depth edge is nearly vertical and
the right edge retreats up/left toward the room's shared vanishing point. The
existing right-counter geometry guide is an input, rather than a new symmetric
table perspective. Original PNG and room-art data are preserved under
`references/art-pass/food-counter-generated-v1/before/`. The selected PNG and
matched in-game views are in its `after/` folder; the installed file is
`public/images/rooms/potions/food-table.png`. Generated alpha is preserved.

### potions/food-table.png — final simplified food prompt

Use case: precise-object-edit.
Asset type: transparent food counter prop for the zoomed-out overworld of a hand-drawn 2D wuxia browser game.

Input image 1 is the EDIT TARGET: the existing complete food table sprite. Input image 2 is a GEOMETRY REFERENCE ONLY for the right-hand counter. Input image 3 is a FOOD STYLE/SUBJECT REFERENCE ONLY, showing the new five-dish food seller UI. Do not reproduce either screenshot or the guide's beige background.

Change the FOOD DISPLAY on image 1 to simpler versions of the new foods in image 3. It must look tasty but intentionally less detailed, because this entire counter is only about 500 pixels wide in the running game. Four generous, clearly separated serving groups across the olive cloth: from left to right, a shallow cream/celadon oval plate with one rounded triangular leaf-wrapped rice ball and one brick-red pickle shape; a small low bamboo steamer holding three plump cream dumplings with just two or three pleat strokes each; a broad celadon noodle bowl with amber soup, three chunky noodle curves, one halved golden egg and one dark green leaf; and a shallow oval plate with a golden grilled fish, just three dark grill scores, a small green garnish and one lime wedge. One small celadon cup of amber tea sits neatly behind or beside the noodle bowl. The complete spread suggests the temple feast; do NOT add a tiny duplicate feast tray. Remove the old soup pot/ladle, plain white balls, cluster of cups and tall blue jug. Do not draw unrelated food or stock.

Style: match image 1's confident slightly imperfect dark-brown outlines and simple warm color planes. Keep every ingredient broad and readable with two flat fill colors at most. Warm golden food, creamy dough, muted celadon vessels, olive greens and small brick-red accents. Appetizing silhouettes, no realistic textures, no soft gradient highlights, no glossy 3D, no tiny rice grains, fine bamboo weave, many garnish bits or ornate patterns. Keep the servings low enough that the seller standing behind the counter remains visible.

LOCK the existing table, muted olive cloth, wooden frame, legs, size, silhouette and placement in the transparent canvas. Same wide 3:1 frame as image 1, complete object uncropped. Preserve the current transparent margins and leg baseline. The table top's front and back long edges remain horizontal. This table sits to the RIGHT of the room's centre: its depth edges recede gently UP/LEFT toward one shared off-canvas vanishing point far ABOVE and LEFT of the counter. Follow image 2's asymmetric geometry, which image 1 already approximates: the LEFT short tabletop edge is almost vertical with a very slight leftward retreat; the RIGHT short tabletop edge retreats noticeably left from front to back, about 6% of the table's width. Do not make a symmetric trapezoid, centred product-display perspective, strong isometric angle, diagonal front edge or rightward-receding tabletop. Table apron and legs remain vertical; bowl and cup axes stay vertical; all vessels share the same mild elevated frontal view and sit firmly on the top surface. Keep all food inside the tabletop outline, without covering its perspective corners.

Output ONLY the revised food table sprite with real transparent RGBA background, including under and between legs. No cast shadows, contact shadows, shadow blobs, floor, room, beige guide background, characters, text, labels, UI, borders or watermarks. Preserve the rest of the table unchanged.

## Human Gateway right-door correction — 2026-11-22

The first side-room draft's right-door lintel read as a low railing. The user
requested a correction. The selected background rebuilds it as a tall opening
within the side wall, using the approved Provision Hall's right passage as the
perspective reference. The previous draft is preserved as
`references/art-pass/human-chunky-v1/door-before.png`; the final file replaces
`public/images/rooms/human/background.png` and the comparison's `after/background.png`.
Generated with the built-in image generation tool and exported losslessly.

### human/background.png — final right-door refinement prompt

Clean hand-drawn 2D wuxia browser-game room background with crisp flat color planes, dark-brown contours and the restrained warm walnut palette already present.

Use case: precise-object-edit, architecture correction.
Image 1 is the EDIT TARGET, the new Human Gateway background. Image 2 is the approved Provision Hall, used ONLY as a reference for a correctly built RIGHT side-wall passage.

Change ONLY the awkward right-side doorway in image 1. Its current diagonal top is much too low and reads like a fence or railing. REBUILD it as a convincing FULL-HEIGHT DOOR OPENING cut into the RIGHT side wall. Match the structural logic of image 2's right passage: tall vertical jambs attached to the wall, a properly raised lintel above head height, sensible wall thickness, and visible indoor floor continuing through the opening. The far and near jambs must stand vertically; the lintel, threshold and reveal edges must obey the same room perspective. The lintel must sit substantially HIGHER than the current one, clearly above the back wall's low panelling/chair rail rather than aligned to it. No low diagonal handrail, floating plank, fence, freestanding doorway or pasted-on frame. No timber crossing the walkable part of the opening. Keep the passage's floor threshold and its exit location in the same right-edge area; do not move the exit to the rear wall or add another door.

The rest of image 1 is LOCKED: same two windows, two lanterns, broad timber joints and pegs, left shelf with folded olive cloak and tied bundle, warm medium-brown walls and ochre floor, all floor seams, wall/floor boundary and framing. Keep the centre free for the separate portal prop; do not paint a portal. Do not copy image 2's extra lantern, shelf, crockery, left passage or lower stairs. No objects, people, text, labels, UI, arrows, shadows, textures, realistic lighting or color grading. Output the full opaque background at the same 16:9 framing and resolution as image 1.

## Human Gateway, Armoury and counter perspective — 2026-11-22

Provision Hall's darker indoor background is approved and installed. This batch
updates the two side rooms to that style and corrects both Provision Hall counters.
All four assets were generated with the built-in image generation tool.

Original images, room-art data and in-game screenshots are preserved under
`references/art-pass/human-chunky-v1/before/`,
`references/art-pass/armoury-chunky-v1/before/`, and
`references/art-pass/provision-table-perspective-v1/before/`.
Selected assets and matching screenshots are under their respective `after/`
folders and installed at the public paths named below.

The counters move 25 scene units left, to x535 and x1115. Draw widths of 580 and
557 compensate the new cutouts' transparent margins, keeping the visible counter
widths close to their originals. Both stay 188 high at y425. Sellers and
interaction positions stay in place. The room's
side-wall floor lines imply a gentle one-point perspective toward approximately
(800,-500), above the image. The left counter recedes up/right and the right one
up/left. Native geometry guides are saved with the counter comparison. The final
table edits use each guide's asymmetric top plane rather than separate centred
perspectives. All existing bottles, dishes and utensils are retained. Counter
PNGs preserve alpha. Exports use lossless compression, with zero pixel differences
verified against the generated files.

### human/background.png — final prompt

Clean hand-drawn 2D wuxia browser-game environment: confident slightly imperfect dark-brown contours, crisp flat fills, a restrained warm palette and broad geometric forms. Moderate construction detail and sparse practical barracks furnishings, all readable as large shapes. Use two or three hard-edged color planes to show form. Frontal slightly elevated view; see tops of objects. NO painterly shading, gradients, grain, realistic fine texture, ornate patterns, text, UI or characters.

Use case: style-transfer. Asset: opaque 16:9 room background, same full framing and resolution as image 1.
Image 1 is the EDIT TARGET: Human Gateway's empty room. Image 2 is the APPROVED STYLE AND PALETTE reference: Provision Hall.

Preserve image 1's exact perspective, back-wall/floor boundary, two lattice windows and two lantern positions. Its ONLY exit is the RIGHT side-wall passage, at its present position and diagonal perspective. Keep the left wall and back wall solid; no central doorway, left exit or lower exit. Keep the broad floor open. The central stone gateway is a SEPARATE transparent game prop, drawn from scene x600 to1000 and y100 to540; DO NOT paint a gateway, portal, ring, pedestal or second opening into this background. Leave that central background area simple for the prop. Also leave the right rear floor clear for an existing travel bundle and the guard at (1080,490).

Match image 2's warm medium walnut wall panels and beams: slightly darker than the Entry room, near the original indoor brown, visibly darker than the ochre floor. Warm muted tan-cream plaster. No bright yellow/orange wall fills, no global lightening, no cool grey grade. Keep the floor close to image 1's ochre. Background contours and interior seams are quieter than character silhouettes.

Add chunky readable interlocking timber joints, sparse square wooden pegs, plain block post collars, and thick window sills with sturdy brackets, matching the reference's construction detail. Show thickness with a few flat color planes. A few broad notches only, no wood grain, realistic fine markings or surface noise. Add ONE modest fixed wall shelf directly below the LEFT window: it holds a neatly folded olive guard cloak and a compact tied travel pack. It stays above the wall/floor boundary and does not extend toward the central gateway space. No floor furniture, crates, benches, floor patterns, new weapons or extra props; all existing game sprites remain separate.

Mood: safe maintained martial barracks shared by comrades, sturdy and practical. No people, animals, text, calligraphy, symbols, labels, arrows, UI, external shadows, glow, haze, blur, gradients, ornate patterns or vignette. Preserve all original room boundaries and opening positions.

### merchant/background.png — final prompt

Clean hand-drawn 2D wuxia browser-game environment: confident slightly imperfect dark-brown contours, crisp flat fills, a restrained warm palette and broad geometric forms. Moderate construction detail and sparse practical barracks furnishings, all readable as large shapes. Use two or three hard-edged color planes to show form. Frontal slightly elevated view; see tops of objects. NO painterly shading, gradients, grain, realistic fine texture, ornate patterns, text, UI or characters.

Use case: style-transfer. Asset: opaque 16:9 room background, same full framing and resolution as image 1.
Image 1 is the EDIT TARGET: the Armoury's empty background. Image 2 is the APPROVED STYLE AND PALETTE reference: Provision Hall.

Keep image 1's camera and every main room boundary. Preserve exactly the LEFT side-wall passage with its correct diagonal perspective, and the TOP-CENTRE open doorway. There is NO right or lower exit, and there are NO windows in this room: do not add any. Keep the two lanterns in their existing positions. Keep the top doorway's aperture and jamb positions, with a visible floor continuing into the passage beyond. Make that passage read as open continuation, not a flat orange panel or a dead-end wall. Add only restrained receding interior trim inside its existing outline, without an extra door or changing the opening's size.

Match image 2's darker indoor warmth: medium walnut panels and timber, muted warm tan-cream plaster and ochre floor. Slightly darker walls than Entry, nearer the original brown. Floor brighter than wall wood. No bright orange/yellow wall treatment, global lightening, cool grey wash or murky dark overlay. Keep the original floor color close.

Add broad interlocking timber joints, a few square pegs, substantial block post collars, and a thicker constructed lintel and simple corner brackets at the top doorway. Flat readable top/front/side planes, sparse broad nicks and economical floor seams. Crisp confident slightly rough dark-brown lines, no tiny textures, grain, fine scratches or ornate carving.

The sword rack at (450,210), polearm rack at (1150,200), parcel shelf at (1380,220), and kit bench at (1140,355) are ALREADY SEPARATE GAME SPRITES. Do not paint any weapons, racks, shelves, parcels, benches, furniture or merchandise into this background. Leave their spaces clear. Keep the entire central lane between the top doorway and the foreground open for movement and for the merchant at (800,490). The large separate props supply the room's practical furnishing; construction detail supplies this background's new character.

A sturdy maintained martial barracks armoury, safe and communal, not a plush domestic room. No people, animals, writing, calligraphy, symbols, arrows, labels, UI, borders, ground shadows, cast shadows, haze, glow, gradients or vignette. Complete edge-to-edge room with only its existing two openings.

### potions/potion-table.png — final prompt

Use case: precise-object-edit, game-prop perspective correction.
Image 1 is the EDIT TARGET and supplies the exact stock, colors and hand-drawn style.
Image 2 is a GEOMETRY GUIDE for the tabletop footprint, not a palette or background reference.
Image 3 is ROOM/CAMERA CONTEXT ONLY. Do not include its people, text, background or UI.

Produce ONLY the complete counter and its existing contents as one wide transparent PNG cutout, about 3:1 proportions, small transparent margins. Genuine alpha outside the silhouette and through all gaps beneath the apron and between the legs. No floor, room, background color, checkerboard, text, people, new props, cast shadows or ground shadows. Keep confident slightly imperfect dark-brown strokes, plain square wooden legs, warm brown wood, simple flat color faces and the existing tablecloth. No fine texture, ornate detail, glow or photorealistic rendering.

The whole room uses a gentle one-point perspective with a vanishing point ABOVE THE ROOM near (800,-500) on a 1600-wide scene. These counters should remain almost frontal, with LEVEL HORIZONTAL long front edges and VERTICAL legs and item axes. No isometric or dramatic three-quarter angle, no sloping long front edge. The tabletop's ASYMMETRIC outline in image 2 is mandatory; correct the original symmetric standalone-object perspective. Preserve the original apron/leg height proportions rather than making an unusually tall table. All four feet sit at the same ground depth, with the two front feet on a level baseline. Keep the complete sprite intact and neatly framed.

This is the LEFT counter, centred at room x535, 525 units wide.
Match image 2's LEFT-counter footprint: the BACK-LEFT corner shifts right by about 6% of the front width; the BACK-RIGHT corner stays DIRECTLY ABOVE the FRONT-RIGHT corner. The entire RIGHT outer edge of the tabletop is practically VERTICAL in the image, not a diagonal sloping down-right. Do NOT inset the back edge equally from both ends. Do NOT show an exposed left short end face. The front/back long edges remain horizontal and parallel, and the only significant tabletop depth slope is at its LEFT edge. This corner alignment is the required change.

Retain the PLUM cloth, folded over the front apron. Exactly five corked upright bottles in the same order and colors as image 1: round red, round amber, angular blue, round green, purple teardrop. Preserve their recognizable silhouettes and simple highlights. They sit securely on the corrected top plane; do not tilt, duplicate or omit bottles. Keep a little bare wood visible at both ends. No labels or symbols.

### potions/food-table.png — final prompt

Use case: precise-object-edit, game-prop perspective correction.
Image 1 is the EDIT TARGET and supplies the exact stock, colors and hand-drawn style.
Image 2 is a GEOMETRY GUIDE for the tabletop footprint, not a palette or background reference.
Image 3 is ROOM/CAMERA CONTEXT ONLY. Do not include its people, text, background or UI.

Produce ONLY the complete counter and its existing contents as one wide transparent PNG cutout, about 3:1 proportions, small transparent margins. Genuine alpha outside the silhouette and through all gaps beneath the apron and between the legs. No floor, room, background color, checkerboard, text, people, new props, cast shadows or ground shadows. Keep confident slightly imperfect dark-brown strokes, plain square wooden legs, warm brown wood, simple flat color faces and the existing tablecloth. No fine texture, ornate detail, glow or photorealistic rendering.

The whole room uses a gentle one-point perspective with a vanishing point ABOVE THE ROOM near (800,-500) on a 1600-wide scene. These counters should remain almost frontal, with LEVEL HORIZONTAL long front edges and VERTICAL legs and item axes. No isometric or dramatic three-quarter angle, no sloping long front edge. The tabletop's ASYMMETRIC outline in image 2 is mandatory; correct the original symmetric standalone-object perspective. Preserve the original apron/leg height proportions rather than making an unusually tall table. All four feet sit at the same ground depth, with the two front feet on a level baseline. Keep the complete sprite intact and neatly framed.

This is the RIGHT counter, centred at room x1115, 525 units wide.
Match image 2's RIGHT-counter footprint: the BACK-LEFT corner is practically DIRECTLY ABOVE or a tiny bit LEFT of the FRONT-LEFT corner; the BACK-RIGHT corner shifts LEFT by about 6–7% of the front width. Depth therefore recedes UP AND LEFT toward the room centre. The entire LEFT outer tabletop edge is practically vertical, NOT a strong diagonal sloping down-left. Do NOT inset the back-left corner rightwards. Do NOT make a symmetric tabletop trapezoid. Do not expose a right short end face; at most a very thin LEFT end face. This asymmetry is the required change.

Retain the OLIVE tablecloth and every original dish and utensil: a white plate of steamed dumplings at left, a dark soup pot and its long wooden ladle, a white plate of round rice balls, THREE cream cups, and one tall blue jug at right. Preserve their positions, counts, colors and readable simple shapes from image 1. Keep dish ellipses consistent with the corrected top plane; all cups, the jug and pot stay upright on the tabletop. Keep the folded cloth front overhang and a little bare wood at the ends. No extra food, steam, labels or symbols.

## Approved Entry and Provision Hall review — 2026-11-22

Entry v2 is approved and installed as `public/images/rooms/entry/background.png`;
its live file matches `references/art-pass/entry-chunky-v2/background.png`.
Keep its approved brightness. For Provision Hall and subsequent indoor rooms,
the walls should be a tiny bit darker and closer to the original warm brown.

The Provision Hall background was generated with the built-in image generation
tool. Image 1 is the original Provision Hall background; image 2 is approved
Entry, used only for style and detail scale. Counter props, the tonic urn, actor
positions, doorway links and room-art data retain their existing placements.
Original files and matched in-game screenshots are preserved under
`references/art-pass/provision-chunky-v1/before/` and `after/`.
The selected background is installed as
`public/images/rooms/potions/background.png`.
The PNG was losslessly compressed; pixel comparison reported zero differences.

### potions/background.png — final prompt

Clean hand-drawn 2D wuxia browser-game environment: confident slightly imperfect dark-brown contours, crisp flat fills, a restrained warm palette and broad geometric forms. Moderate construction detail and sparse practical barracks furnishings, all readable as large shapes. Use two or three hard-edged color planes to show form. Frontal slightly elevated view; see tops of objects. NO painterly shading, gradients, grain, realistic fine texture, ornate patterns, text, UI or characters.

Use case: style-transfer.
Asset: opaque 16:9 game background, same framing and resolution as image 1, at least 1600 by 900 pixels.
Image 1 is the EDIT TARGET: the original Provision Hall background. Image 2 is a DETAIL AND STYLE REFERENCE: the approved Entry room, not a layout reference.

Recreate image 1 with the crisp chunky construction details of image 2, while preserving image 1's EXACT camera, perspective, room boundaries, floor level and exit geometry. This room is entirely INDOORS. Keep exactly the original LEFT and RIGHT side-wall passages with their correct diagonal perspective, and the BOTTOM-CENTRE opening leading down to Entry. The whole BACK wall stays solid: NO upper doorway or centre door. Retain the two paper lattice windows and three lanterns in their original positions. Side passages remain visibly open; do not cap them with new walls. No new doors, windows or exits.

IMPORTANT WALL COLOR DIRECTION: the user wants further indoor rooms a TINY BIT DARKER than the approved Entry image 2, closer to image 1's original warm brown wall palette. Make a small restrained lift from image 1's dark wood, retaining a warm medium walnut / muted honey-brown, never bright orange or yellow-gold walls. The wall panels, posts and beams must be a little darker than the Entry reference and visibly darker than the floor, so this feels enclosed and sheltered. Deepest brown is for joints and gaps; background outlines stay quieter than game characters. Plaster is muted warm tan-cream, a shade quieter than Entry's plaster. Keep the original warm ochre floor color, no overall brightness increase, cold grey grading, translucent wash or global darkening.

Large readable detail: show substantial interlocking timber joints, a few square wooden pegs and simple post-foot collars, thicker window sills with plain block brackets, and sturdy wooden trim at the lower entrance. Use two or three flat planes for wood thickness, economical floor seams, and at most a few broad nicks. Crisp clean silhouettes; no realistic grain, tiny scratches, weathering noise, intricate carving or ornamental patterns.

Add ONE modest fixed wooden supply shelf against the central back wall, under the middle lantern and between the two central posts. Keep it shallow and above the back-wall/floor boundary. It holds two chunky lidded clay/olive storage jars and one small nested stack of cream bowls, all broad plain shapes with no lettering. A few pegs and block brackets show how it is built. Keep a clear gap below the lantern, and do not turn the shelf into a door or large cabinet.

The room's merchant tables, bottles, dishes, crate and indoor tonic urn ALREADY EXIST AS SEPARATE GAME SPRITES. Do not paint any tables, counters, food, bottles, floor furniture or refill station into the background. Keep all the open floor EMPTY, especially the merchant areas at scene coordinates (560,455) and (1140,455), the tonic-station space around (300,680), the player space, and approaches to all three exits. Background wall dressing is the only extra grouping. No characters, animals, text, symbols, UI, arrows, labels, borders, ground shadows, cast shadows, haze, glow, vignette or realistic lighting. A sturdy maintained martial barracks shared with comrades: warm and safe, practical rather than plush. Complete edge-to-edge 16:9 image.

## Entry wall-brightness revision — 2026-11-22

The first detailed revision was too bright. This version keeps its construction
details and targets wall brightness between the original room and the v1 trial.
Generated with the built-in image generation tool; image 1 is the v1 candidate,
image 2 the original dark room as a colour reference only.
The v1 background and screenshot remain under
`references/art-pass/entry-chunky-v1/after/`. This revision is preserved under
`references/art-pass/entry-chunky-v2/` and used as
`public/images/rooms/entry/background.png`. Entry remains the only trial room.

### entry/background.png — wall midpoint prompt

Clean hand-drawn 2D wuxia browser-game environment: confident slightly imperfect dark-brown contours, crisp flat fills, a restrained warm palette and broad geometric forms. Moderate construction detail and sparse practical barracks furnishings, all readable as large shapes. Use two or three hard-edged color planes to show form. Frontal slightly elevated view; see tops of objects. NO painterly shading, gradients, grain, realistic fine texture, ornate patterns, text, UI or characters.

Use case: precise-object-edit, wall palette refinement.
Image 1 is the EDIT TARGET: the latest detailed room. Image 2 is a COLOR REFERENCE ONLY: its older, darker walls. Keep Image 1's exact geometry and every added detail.

The user finds Image 1's walls too bright. Make ONLY the walls moderately darker: aim approximately HALFWAY in brightness between Image 1's light golden wood and Image 2's dark brown walls. Lower wall panels, structural posts, lintels, window sills and door jambs should be warm medium brown / honey walnut. Keep them distinctly lighter and warmer than the old walls in Image 2, but noticeably darker and less orange-yellow than Image 1. The broad plaster wall fields should be a slightly quieter warm cream/tan, also intermediate between the two references. Preserve warmth and color saturation; no cold, grey or desaturated treatment. Preserve crisp outlines and flat color planes.

Leave the main wooden FLOOR, foreground platform edge and front posts, stone steps, dirt path, rocks, grass, window paper, lantern colors, and the hanging olive/red cloth and baton grouping unchanged from Image 1. Do not darken the whole picture. Keep every square peg, chunky joint, thick sill, stone division, notch and furnishing from Image 1. Do not remove details or revert to Image 2's architecture. Preserve every position, opening, edge and proportion: central top doorway and bottom steps only, two windows and two lanterns, same open floor and same view. No new objects, characters, text, symbols, UI, shadows, texture, blur, vignette or glow. Output one complete opaque background in the same 16:9 composition and resolution as Image 1.

## Entry construction-detail trial — 2026-11-21

Generated with the built-in image generation tool. Entry is the only review room
for the revised brief; further rooms await the user's style decision. The original
background, kit bench and room-art table are preserved under
`references/art-pass/entry-chunky-v1/before/`. The candidate background and matching
in-game screenshot are under `references/art-pass/entry-chunky-v1/after/`.
The existing separate kit bench, all character positions and exit links are kept.
The final PNG uses lossless compression; a pixel comparison against the generated
output reported zero changed pixels. It is 1672×941 and about 1.21 MB.

### entry/background.png — candidate prompt

Clean hand-drawn 2D wuxia browser-game environment: confident slightly imperfect dark-brown contours, crisp flat fills, a restrained warm palette and broad geometric forms. Moderate construction detail and sparse practical barracks furnishings, all readable as large shapes. Use two or three hard-edged color planes to show form. Frontal slightly elevated view; see tops of objects. NO painterly shading, gradients, grain, realistic fine texture, ornate patterns, text, UI or characters.

Use case: style-transfer.
Asset type: a finished opaque 16:9 background for an existing browser game room, at least 1600 by 900 pixels.
Input image 1 is the EDIT TARGET and exact spatial layout reference. This is a restrained next art pass on this particular room, not a new composition.

Preserve the original camera and perspective, the back wall ending roughly one third down, the broad raised wooden floor, exactly one TOP-CENTRE open doorway, the two lattice windows, the two lanterns in their existing positions, the BOTTOM-CENTRE stone steps and outdoor dirt path, the low grass and rocks at the lower edges. Keep every opening, window, principal post and floor boundary in the same position and scale. The room transitions indoors at the top to outdoors only along the bottom strip. No new side exits, rooms, windows or doors. Keep the central doorway visibly open to the continuing passage.

Palette adjustment: the present lower wood wall and structural wood are too dark relative to the ochre floor. Lift those wood fills noticeably into medium honey brown and warm tawny ochre, a little closer to the floor's hue and value. The walls should feel quieter and more unified with the floor, with slightly darker structural posts still readable. Keep plaster a gentle warm cream. Use warm dark brown outlines, quieter interior seams, no near-black filled beams or oversized dark areas. Preserve warm saturation, not a cool or grey wash. The original floor color is already good; keep it close. Maintain crisp sharp edges. Do not add any blur, glow, haze, soft shading, vignette or atmospheric filtering.

Add a moderate amount of LARGE, CHUNKY construction detail: a few clear interlocking beam joints and square wooden pegs, substantial simple window sills, slightly thicker door jamb construction, a few large stone divisions in the outdoor steps, and two or three broad chips or notches total. Replace soft surface mottling with broad deliberate flat color planes. Keep floor seams economical, without filling every plank with grain.

Add just ONE compact wall-mounted barracks equipment grouping along the lower RIGHT back wall beneath the right window: a short peg rail with two hanging folded olive/brick-red cloth straps and a simple tied bundle of short training batons. Keep the whole grouping above the wall/floor boundary; it is background wall dressing, not furniture in the room. The main floor stays OPEN and EMPTY. There is already a separate kit-bench sprite placed under the left window; do not paint a bench, crate, table or other floor furniture there or elsewhere. Leave the middle and right floor areas clear for game-drawn stick figures.

Mood: a maintained military martial barracks shared by comrades, familiar and safe, sturdy and used, with restrained personality. It is not a luxurious tea house. Very readable broad cartoon geometry with controlled moderate detail, simple enough to complement thick-limbed black stick figures. No people, animals, faces, readable writing, calligraphy, symbols, banners with lettering, labels, HUD, arrows, borders, ground contact shadows or cast shadows. Deliver the complete room background edge to edge, preserving the original 16:9 framing.

## Earlier passes

Generated with the built-in image generation tool, following `docs/art-brief.md`.
The Human Gateway is the first review room. Its background and transparent gateway
are stored in `public/images/rooms/human/`. Original generated alpha is preserved.
The gateway sits behind characters at scene centre (800, 320), drawn at 400×440,
with its base just above the interaction point. Only the right wall has an exit.

## human/background.png

Second pass under the warm martial-barracks direction. Edit target: `references/art-pass/second-pass-before/human/background.png`; perspective reference: the corrected Merchant background. The right opening now recedes in the side-wall plane, with the existing exit approach (1460, 560) clear. Other architecture and the warm palette are preserved.

Simple MS Paint-like 2D wuxia browser game art: bold dark brown outlines, flat solid color fills, limited muted warm palette, basic polygon and ellipse shapes, slightly imperfect hand-drawn lines. Intentionally low detail, like an achievable amateur Flash game background. NO painterly texture, gradients, grain, realistic lighting, ornate detail, text, UI, or characters. Frontal slightly elevated game view, see tops of objects. Edit the supplied Human Gateway room background. Keep the warm golden wood, cream plaster, windows, lanterns, back wall, open floor and bottom edge exactly. Correct ONLY its RIGHT SIDE doorway perspective using the second image's corrected LEFT passage as a mirrored perspective reference. Remove the big front-facing rectangular frame protruding into the floor. The right passage must be a cutout IN the receding right side wall: nearest jamb is clipped by the RIGHT image edge and ends around scene (1600,620), farther jamb hugs that wall near (1490,400). Its lintel and floor threshold therefore recede diagonally UP AND LEFT toward the back-right corner. No upright post planted far out on the open floor. The exit approach (1460,560) remains clear, immediately inside the passage. Exactly one exit, right only; keep all other walls solid. Also very slightly soften floor-seam contrast, about 15 percent, while preserving the original golden warmth and all plank positions. No palette change, cool grading, extra objects, furniture, portal, people, writing, symbols or UI. Same simple safe barracks-temple mood. Full opaque 16:9 PNG.

## human/gateway.png

A separate stone moon gate with blank paper seals. The exterior and the opening
have real transparency; the warm room palette shows through the opening. No glow
or painted shadow. Final generation prompt:

Simple MS Paint-like 2D wuxia browser game art: bold dark brown outlines, flat solid color fills, limited muted warm palette, basic polygon and ellipse shapes, slightly imperfect hand-drawn lines. Intentionally low detail, like an achievable amateur Flash game background. NO painterly texture, gradients, grain, realistic lighting, ornate detail, text, UI, or characters. Frontal slightly elevated game view, see tops of objects. A single isolated Chinese stone moon gate prop: a simple tall circular stone ring on a low stone footing, with four blank cream paper seals stuck around its edge. The ring is an EMPTY HOLLOW opening: fully transparent inside, fully transparent outside. No door panel. No portal surface. No green, blue, qi, energy, magic, fog, rim-light or luminous outline. Just a physical stone ring made from eight big block shapes. Use only four solid colors: dark brown outlines, flat warm grey stone fronts, a darker grey hard-edged base top, flat cream seal strips. No shading, gradients, texture, grain, scratches or highlights. Low detail, slightly rough confident outlines, front view with a little of the base top visible, matching simple warm wuxia temple props. Complete near-square portrait silhouette with small transparent margins and a clean hard inner edge. No background, floor, shadow, text, UI or characters.

## merchant/background.png

Restrained warm finishing pass. Original preserved at `references/art-pass/second-pass-before/merchant/background.png`. Existing geometry, exits, fixtures and prop placements are retained; floor seam contrast is softened slightly. The Upstairs name label is placed at (800, 240), inside the doorway and clear of the merchant's head.

Simple MS Paint-like 2D wuxia browser game art: bold dark brown outlines, flat solid color fills, limited muted warm palette, basic polygon and ellipse shapes, slightly imperfect hand-drawn lines. Intentionally low detail, like an achievable amateur Flash game background. NO painterly texture, gradients, grain, realistic lighting, ornate detail, text, UI, or characters. Frontal slightly elevated game view, see tops of objects. Edit this Weapons & Merchant background. Make only a MINOR finishing pass: keep at least 95 percent of this room's appearance unchanged, including the golden ochre floor, honey-brown beams, warm cream plaster, amber lanterns, exact outlines and architectural proportions. Keep EVERY exit, window, post and floor plank in exactly the same position. Reduce the contrast of the floor seam lines by roughly 15 percent and gently smooth tiny uneven color variations on the broad floor and wall faces. Preserve the warm color saturation and friendly shelter of a practical, maintained martial barracks shared by comrades. No grey or cool color grading, no redesign, no added furniture, characters, writing, arrows, UI or decorations. Opaque PNG at the original 16:9 framing and resolution. Preserve the corrected diagonal LEFT side-wall passage and the TOP-CENTRE doorway exactly. Right wall and bottom edge remain solid.

## merchant/sword-rack.png

Separate transparent wall fixture, drawn behind characters. Final generation prompt:

Simple MS Paint-like 2D wuxia browser game art: bold dark brown outlines, flat solid color fills, limited muted warm palette, basic polygon and ellipse shapes, slightly imperfect hand-drawn lines. Intentionally low detail, like an achievable amateur Flash game background. NO painterly texture, gradients, grain, realistic lighting, ornate detail, text, UI, or characters. Frontal slightly elevated game view, see tops of objects. Single isolated wall-mounted wooden sword rack game prop on genuinely transparent background. Two plain horizontal dark timber rails supported by two short vertical side battens; three simple Chinese straight jian swords hung upright, equally spaced. Flat steel-grey blades point upward, dark brown handles below, tiny muted brick-red handle wraps. No decorative carvings or scabbard patterns. Simple narrow portrait silhouette, about 4:5 proportions, complete rack and swords visible, tightly framed with small transparent margins. Only flat shapes and thick dark brown outlines, very low detail. No wall, floor, external cast shadow, stand legs, people, writing, labels or UI. Show just a little of the tops of the wooden rails. Designed to hang above the open floor beside a temple doorway.

## merchant/polearm-rack.png

Separate transparent wall fixture, drawn behind characters. Final generation prompt:

Simple MS Paint-like 2D wuxia browser game art: bold dark brown outlines, flat solid color fills, limited muted warm palette, basic polygon and ellipse shapes, slightly imperfect hand-drawn lines. Intentionally low detail, like an achievable amateur Flash game background. NO painterly texture, gradients, grain, realistic lighting, ornate detail, text, UI, or characters. Frontal slightly elevated game view, see tops of objects. Single isolated wall-mounted wooden weapon rack game prop on genuinely transparent background. Two plain horizontal dark timber rails supported by two short vertical side battens; a simple wooden staff, a single long spear with a plain steel-grey spearhead and one short straight sword hung vertically side by side. The long weapons have warm brown shafts and one muted ochre binding each. No ornate designs, tassels or filigree. Simple narrow portrait silhouette about 4:5 proportions, complete rack and weapons visible, tightly framed with small transparent margins. Flat fills, thick dark brown outlines, very low detail matching a simple Flash game. No wall, floor, external cast shadow, stand legs, people, writing, labels or UI. Show just a little of the tops of the wooden rails.

## merchant/parcel-shelf.png

The parcel shelf uses real alpha outside its silhouette and through its empty cubbies. Lossless PNG compression reduces its size below 1 MB; decoded RGBA pixels were verified identical. Final refinement prompt:

Simple MS Paint-like 2D wuxia browser game art: bold dark brown outlines, flat solid color fills, limited muted warm palette, basic polygon and ellipse shapes, slightly imperfect hand-drawn lines. Intentionally low detail, like an achievable amateur Flash game background. NO painterly texture, gradients, grain, realistic lighting, ornate detail, text, UI, or characters. Frontal slightly elevated game view, see tops of objects. Edit the provided isolated parcel shelf sprite. Keep its simple outer frame, two shelves and three plain tied tan parcels, but REMOVE the entire solid dark backing panel: this is an OPEN-BACK wall shelf. All gaps above, below and beside the parcels between the timber rails must be fully transparent, showing through to the room wall. Real alpha transparency outside and through all empty cubbies. Only the wooden frame, shelf planks and the three parcels remain opaque. Simplify every surface into a single flat solid color, no soft shading, gradients, grain or texture. Plain broad flat tan faces on the packages, dark brown outlines, one cord each. Simple compact square silhouette, no thin tiny details, no writing, characters, UI or shadows. Complete object tightly framed, small transparent margins. Export a small efficient PNG game sprite.

## upstairs/background.png

Restrained warm finishing pass. Original preserved at `references/art-pass/second-pass-before/upstairs/background.png`. The paper window, left passage, lower stairs and all prop placements remain; floor seam contrast is softened slightly.

Simple MS Paint-like 2D wuxia browser game art: bold dark brown outlines, flat solid color fills, limited muted warm palette, basic polygon and ellipse shapes, slightly imperfect hand-drawn lines. Intentionally low detail, like an achievable amateur Flash game background. NO painterly texture, gradients, grain, realistic lighting, ornate detail, text, UI, or characters. Frontal slightly elevated game view, see tops of objects. Edit this Upstairs lounge background. Make only a MINOR finishing pass: keep at least 95 percent of this room's appearance unchanged, including the golden ochre floor, honey-brown beams, warm cream plaster, amber lanterns, exact outlines and architectural proportions. Keep EVERY exit, window, post and floor plank in exactly the same position. Reduce the contrast of the floor seam lines by roughly 15 percent and gently smooth tiny uneven color variations on the broad floor and wall faces. Preserve the warm color saturation and friendly shelter of a practical, maintained martial barracks shared by comrades. No grey or cool color grading, no redesign, no added furniture, characters, writing, arrows, UI or decorations. Opaque PNG at the original 16:9 framing and resolution. Preserve the diagonal LEFT side-wall passage, paper lattice window and BOTTOM-CENTRE stair opening exactly. Top and right walls remain solid.

## upstairs/lounge-table.png

A separate low table and two cushions, placed to the right of the mentor with the bottom exit approach left clear.

Simple MS Paint-like 2D wuxia browser game art: bold dark brown outlines, flat solid color fills, limited muted warm palette, basic polygon and ellipse shapes, slightly imperfect hand-drawn lines. Intentionally low detail, like an achievable amateur Flash game background. NO painterly texture, gradients, grain, realistic lighting, ornate detail, text, UI, or characters. Frontal slightly elevated game view, see tops of objects. Single isolated low Chinese wooden lounge table and two floor cushions as one compact game prop group, genuinely transparent background. Simple squat dark brown rectangular table with four very short legs, plain empty tabletop in warm ochre wood; a small flat muted olive oval floor cushion beside the left end and a small flat muted brick-red oval cushion beside the right end. See the top of the table and cushions in a frontal slightly elevated game view. Simple broad low 2:1 group silhouette, all objects fully visible, tightly framed with small transparent margins. Very few lines, flat fills, thick dark brown outlines. No teapot or tiny objects, no decorative carvings, no people, room, wall, floor patch, cast shadow, writing or UI. The cushions rest on the same ground plane as the table legs, not stacked on the tabletop.

## upstairs/hanging-scroll.png

Blank wall decoration above the lounge table, drawn behind characters.

Simple MS Paint-like 2D wuxia browser game art: bold dark brown outlines, flat solid color fills, limited muted warm palette, basic polygon and ellipse shapes, slightly imperfect hand-drawn lines. Intentionally low detail, like an achievable amateur Flash game background. NO painterly texture, gradients, grain, realistic lighting, ornate detail, text, UI, or characters. Frontal slightly elevated game view, see tops of objects. Single isolated narrow hanging scroll wall decoration, genuinely transparent background. Entirely blank cream paper rectangle, muted olive cloth border, two simple short brown wooden rods at top and bottom and one dark cord above. Portrait 1:2 silhouette, complete object tightly framed, small transparent margins. Fill-bucket colors, confident dark brown outlines, slightly imperfect edges. No writing, calligraphy, symbols, illustration, tassels, patterns, ornate detail, wall, shadows, room, people or UI.

## advanced/background.png

Minor warm refinement from the original room, using `references/art-pass/advanced-before/background.png` as the edit target. The intended mood is a maintained martial barracks workshop: warm timber, sturdy functional equipment, and a familiar safe place shared by comrades. The original golden palette, all doorway geometry, original prop sizes and original placement are retained. Only floor-line contrast and uneven shading receive a small adjustment. The colder study remains in `references/art-pass/` for comparison.

Simple MS Paint-like 2D wuxia browser game art: bold dark brown outlines, flat solid color fills, limited muted warm palette, basic polygon and ellipse shapes, slightly imperfect hand-drawn lines. Intentionally low detail, like an achievable amateur Flash game background. NO painterly texture, gradients, grain, realistic lighting, ornate detail, text, UI, or characters. Frontal slightly elevated game view, see tops of objects. EDIT the ORIGINAL WARM forge room background with an extremely light touch. Keep at least 95 percent of its appearance unchanged. Preserve its golden ochre wooden floor, honey-brown timber, warm cream plaster, amber lanterns, dark brown outlines, all existing plank seams, architectural proportions and all three doorway openings EXACTLY. Keep the same inviting warmth and color saturation. Make ONLY two subtle finishing adjustments: reduce the contrast of the floor plank seam lines by about 15 percent, and gently smooth small uneven color variations on the broad floor and wall faces. Colors must look nearly identical to the supplied original. Mood: a maintained martial barracks workshop, sturdy and practical, a familiar safe place where comrades rest between training. Warm, calm and communal, with plain disciplined architecture and functional equipment supplied as separate game props. This is a minor polish of the existing art, not a redesign or recoloring. Do not introduce grey, cool or desaturated color grading, new objects, furniture, decorations, people, text, symbols, UI, arrows, shadows or floor markings. Opaque PNG, original 16:9 framing and resolution.

## advanced/furnace.png

Original warm brick furnace restored from `references/art-pass/advanced-before/furnace.png`, at (1140, 280), drawn at 260×325. Original generation prompt:

Simple MS Paint-like 2D wuxia browser game art: bold dark brown outlines, flat solid color fills, limited muted warm palette, basic polygon and ellipse shapes, slightly imperfect hand-drawn lines. Intentionally low detail, like an achievable amateur Flash game background. NO painterly texture, gradients, grain, realistic lighting, ornate detail, text, UI, or characters. Frontal slightly elevated game view, see tops of objects. Single isolated small Chinese workshop brick furnace game prop on genuinely transparent background. Simple squat rectangular muted brick-red masonry body with only about eight large rectangular brick divisions. A broad dark brown arched fire opening on its front contains three simple flat orange flame shapes, no glow. Short dark rectangular chimney above the body, simple dark iron hood, one broad flat stone footing. Warm muted brick, brown, grey and ochre colors, thick confident dark brown outlines, basic shapes, very few lines. Frontal slightly elevated view, see top edge, complete compact 4:5 portrait silhouette, small transparent margins. No person, extra tools, bellows, pots, furniture, floor patch, cast shadow, smoke, particles, texture, soft light, writing or UI. Exterior and space around the chimney genuinely transparent.

## advanced/anvil.png

Original anvil and wooden block restored from `references/art-pass/advanced-before/anvil.png`, at (1080, 480), drawn at 240×160. Original generation prompt:

Simple MS Paint-like 2D wuxia browser game art: bold dark brown outlines, flat solid color fills, limited muted warm palette, basic polygon and ellipse shapes, slightly imperfect hand-drawn lines. Intentionally low detail, like an achievable amateur Flash game background. NO painterly texture, gradients, grain, realistic lighting, ornate detail, text, UI, or characters. Frontal slightly elevated game view, see tops of objects. Create a tiny simple ANVIL SPRITE, drawn as a flat hand-drawn sticker. Only a chunky charcoal-grey anvil on a short square brown wooden block, seen from the front and slightly above. Flat light-grey trapezoid for the top face, dark-grey broad front face with a short pointed left horn, simple narrow waist and rectangular foot. The wooden base is a simple flat square block, not a round stump. Use a thick dark-brown hard outline and only four flat fill colors. Crisp poster shapes, very simple line art, no surface rendering. The whole sprite has absolutely NO glow, aura, haze, soft edge, lighting, shadow, grain, texture, gradient or dark background panel. Genuinely transparent background. Leave a modest clear transparent border on all four sides; the complete hard-edged outline must not touch the canvas edge. Compact 3:2 object. No wall, floor, scenery, lettering, characters, UI, extra tools or decorative detail.

## advanced/tool-rack.png

Original warm timber tool rack restored from `references/art-pass/advanced-before/tool-rack.png`, at (1380, 210), drawn at 150×170. Original generation prompt:

Simple MS Paint-like 2D wuxia browser game art: bold dark brown outlines, flat solid color fills, limited muted warm palette, basic polygon and ellipse shapes, slightly imperfect hand-drawn lines. Intentionally low detail, like an achievable amateur Flash game background. NO painterly texture, gradients, grain, realistic lighting, ornate detail, text, UI, or characters. Frontal slightly elevated game view, see tops of objects. Single isolated small wall tool rack game prop, genuinely transparent background. One broad plain dark timber horizontal rail with two small supports, holding a single simple grey hammer and a pair of simple blacksmith tongs hanging vertically beside it. Exactly two large easily readable tools, no other tools or accessories. Thick dark brown outlines, flat muted wood browns and steel-grey fills, slightly imperfect confident lines. Compact square silhouette, see a little of the rail top, complete object with small transparent margins and no background panel behind it: empty gaps are fully transparent. No wall, floor, external shadow, texture, writing, labels, people or UI.

## library/background.png

Restrained warm finishing pass. Original preserved at `references/art-pass/second-pass-before/library/background.png`. Existing right-side passage, shelving and desk placements are retained; floor seam contrast is softened slightly.

Simple MS Paint-like 2D wuxia browser game art: bold dark brown outlines, flat solid color fills, limited muted warm palette, basic polygon and ellipse shapes, slightly imperfect hand-drawn lines. Intentionally low detail, like an achievable amateur Flash game background. NO painterly texture, gradients, grain, realistic lighting, ornate detail, text, UI, or characters. Frontal slightly elevated game view, see tops of objects. Edit this Library background with an extremely light touch, retaining at least 95 percent of its appearance. Preserve the exact golden ochre floor, honey-brown timber, warm cream plaster, dark outlines, amber lanterns, all existing floor seams and architectural proportions. Preserve the receding RIGHT SIDE passage exactly; all other walls stay solid. Only reduce floor seam contrast by about 15 percent and gently smooth minor mottling in broad wall and floor color regions. Keep the original warm saturation and welcoming feel of a maintained martial barracks shared by comrades. No grey/cool/desaturated grading or new furniture, shelves, scrolls, people, text, symbols, arrows or UI. Same opaque 16:9 canvas and geometry.

## library/scroll-shelves.png

Separate open-backed scroll shelving across the back wall. Empty cubbies have real transparency.

Simple MS Paint-like 2D wuxia browser game art: bold dark brown outlines, flat solid color fills, limited muted warm palette, basic polygon and ellipse shapes, slightly imperfect hand-drawn lines. Intentionally low detail, like an achievable amateur Flash game background. NO painterly texture, gradients, grain, realistic lighting, ornate detail, text, UI, or characters. Frontal slightly elevated game view, see tops of objects. Single isolated WIDE low-detail wooden scroll bookcase game prop on genuinely transparent background. Plain dark timber shelving divided into two rows of four broad square cubbies. A few simple cream scroll rolls in each cubby: some laid horizontally as plain cream cylinders with brown ends, some tied in small bundles with a broad muted olive band. Sparse collection, about twelve scrolls total, do not fill every space. No writing, letters, symbols, ornate carving or tiny objects. No Western books. Broad horizontal 4:1 silhouette, flat front view with just a little shelf-top surface visible, full complete rectangular bookcase tightly framed with small transparent margins. Muted warm brown wood, flat cream scrolls and a few olive bands, dark brown outlines. Empty cubbies truly transparent, open-back shelves with no big solid backing board. No room, floor, external shadows, lighting effects, grain, people or UI.

## library/reading-desk.png

Separate reading desk with an unlettered scroll, inkstone and brush, beside the archivist. This keeps the fixed character and the approach unobstructed.

Simple MS Paint-like 2D wuxia browser game art: bold dark brown outlines, flat solid color fills, limited muted warm palette, basic polygon and ellipse shapes, slightly imperfect hand-drawn lines. Intentionally low detail, like an achievable amateur Flash game background. NO painterly texture, gradients, grain, realistic lighting, ornate detail, text, UI, or characters. Frontal slightly elevated game view, see tops of objects. Single isolated low wooden reading desk game prop on genuinely transparent background. A wide simple dark brown counter with a flat warm ochre tabletop, a short plain front panel and short sturdy legs, like the market table reference. An unlettered open cream scroll lies across the middle of the tabletop, with one rolled end at either side. One small plain dark brown inkstone beside it and a single short brush resting horizontally. Everything uses very few large flat shapes and confident thick dark brown outlines. Compact broad 3:1 silhouette, see the tabletop in a frontal slightly elevated view. Complete object tightly framed, small transparent margins. NO writing or symbols anywhere on the scroll. No people, wall, floor patch, outside shadow, glowing edges, decorations, patterns, grain, gradients or UI.

## potions/well.png

Replacement with an indoor communal tonic dispenser: covered olive ceramic urn, sturdy wooden stand, bamboo outlet and small catch bowl. Generated with the built-in image tool. The sprite retains the existing `well.png` filename and internal `well` interaction id; the displayed name is Tonic station. The existing centre (300, 680), 215×215 display box, side approach (470, 690), and free refill of every owned bottle are preserved. Original outdoor well: `references/art-pass/indoor-refill-before.png`.

Simple MS Paint-like 2D wuxia browser game art: bold dark brown outlines, flat solid color fills, limited muted warm palette, basic polygon and ellipse shapes, slightly imperfect hand-drawn lines. Intentionally low detail, like an achievable amateur Flash game background. NO painterly texture, gradients, grain, realistic lighting, ornate detail, text, UI, or characters. Frontal slightly elevated game view, see tops of objects. Single isolated INDOOR communal tonic refill station game prop on a genuinely transparent background, to replace an outdoor stone well inside a warm practical martial barracks supply room. A large plain muted olive-green ceramic urn with rounded shoulders, a narrow neck and a simple fitted brown lid, sitting securely on a low sturdy warm-brown wooden stand. A short bamboo dispensing spout projects to the RIGHT from the lower side of the urn, with a tiny plain wooden stop lever. Beneath that spout is a small shallow brown catch bowl resting on a short projecting shelf attached to the stand. The stand has broad simple square legs and one crossbar, not delicate furniture. Compact near-square silhouette: the low stand supports the whole urn, and the small catch bowl sits beside the urn under the outlet. Warm ochre wood top, muted olive pottery, warm cream rim accent, confident dark brown outlines, a few large simple color shapes. At most one hard-edged darker side face per material. Complete prop, all legs and lid fully visible, tightly framed with small transparent margins. No stone masonry, well, open water basin, floor patch, exterior shadows, plants, people, labels, calligraphy, symbols, carvings, ornate decoration, cloth, steam, glow, glossy highlights or backdrop. This is a functional shared supply fixture, clean and welcoming but sturdy and utilitarian. Preserve real alpha transparency around and through the open space between the stand legs.

## potions/potion-table.png

Light reduction of glass glare and cloth/wood shading. The five bottle silhouettes, original colours, plum cloth and full table are preserved. Edit target: `references/art-pass/second-pass-before/potions/potion-table.png`. Original alpha and object gaps remain transparent.

Simple MS Paint-like 2D wuxia browser game art: bold dark brown outlines, flat solid color fills, limited muted warm palette, basic polygon and ellipse shapes, slightly imperfect hand-drawn lines. Intentionally low detail, like an achievable amateur Flash game background. NO painterly texture, gradients, grain, realistic lighting, ornate detail, text, UI, or characters. Frontal slightly elevated game view, see tops of objects. Edit the existing potion merchant table sprite with an extremely light touch. Keep the exact whole table silhouette, viewing angle, wood color, warm plum cloth, five bottles, their shapes, original red/amber/blue/green/violet colors, corks, proportions and placement. Retain at least 95 percent of the original appearance. Only reduce the bright glass highlight intensity by roughly 15 percent, and make the cloth and wooden front panel shading a little more even. Keep all five bottle contents bright and recognizable and keep their warm cream glass rims. Preserve the friendly practical supply stand feeling of a martial barracks, with confident dark brown outlines. No extra objects, ornament, writing, characters, room, floor or external cast shadow. Genuine transparent background with every gap and the full silhouette intact. Same broad horizontal composition, no cool or grey grading, no resizing or redesign.

## statue/background.png

New Statue Room background, generated with the built-in image tool using `public/images/rooms/potions/background.png` as the architectural and palette reference. The central stone sentinel is painted into the back wall; no separate props are needed. The left/right diagonal passages and bottom-centre entrance retain the reference geometry. The guards stay at their existing (690, 490) and (910, 490) positions. A second edit reduced the monument so the room title has clear space above it. No floor shadows were added.

Initial generation prompt:

Simple MS Paint-like 2D wuxia browser game art: bold dark brown outlines, flat solid color fills, limited muted warm palette, basic polygon and ellipse shapes, slightly imperfect hand-drawn lines. Intentionally low detail, like an achievable amateur Flash game background. NO painterly texture, gradients, grain, realistic lighting, ornate detail, text, UI, or characters. Frontal slightly elevated game view, see tops of objects.

Use case: precise-object-edit. Asset type: 16:9 background for the Statue Room in this game. The supplied image is the EDIT TARGET and exact architectural/style reference. Retain its warm golden ochre timber floor, cream plaster, dark honey-brown structural beams, two paper lattice windows, two outer amber lanterns, and dark brown hand-drawn outlines. Preserve at least 90 percent of this reference, especially the exact perspective and framing. The feeling is a practical martial barracks shared by comrades: maintained, safe and warm, modestly solemn in this hall.

Make only this architectural change: REMOVE the middle hanging lantern and its entire cord. In the central back-wall bay place ONE plain solid stone sentinel monument on a low broad rectangular stone plinth, centred at x800 in a 1600x900 composition. Statue and plinth together occupy roughly x690..910 and y85..350. The statue is a clearly inanimate simple carved martial guardian, made from warm grey-brown stone with a round helmet-like head, blank face, blocky shoulders and chest, two bent stone arms resting on the pommel of one vertical sheathed sword, and a short plain angular base. Broad simplified shapes, about six contour lines and a single hard darker side face. No realistic muscles, facial features, fingers, patterns, ornate armour or carving. Monument must read as a temple fixture, not a living NPC. It stays entirely in the upper back-wall area. Do not draw any living people or stick figures.

CRITICAL ROOM GEOMETRY: retain BOTH the left and right side-wall passage openings of the reference EXACTLY, each a receding opening in its diagonal wall, leading to the playable exit near (140,560) and (1460,560). Retain the BOTTOM-CENTRE opening near (800,805), its foreground wall and two posts EXACTLY. The TOP wall is SOLID, with NO central door or opening. These are the ONLY three exits. Keep the open wooden floor empty from y370 down, especially x600..1000: two guards are drawn by game code at (690,490) and (910,490), so never draw furniture or architecture there. Do not change the side-door perspective or create front-facing doors in the side walls. No other furniture or objects. No shadows on the floor, cast shadows, glows, particles, lettering, calligraphy, labels, UI, arrows or watermark. Same opaque wide 16:9 canvas as the supplied reference, edge to edge.

Final sizing edit prompt:

Simple MS Paint-like 2D wuxia browser game art: bold dark brown outlines, flat solid color fills, limited muted warm palette, basic polygon and ellipse shapes, slightly imperfect hand-drawn lines. Intentionally low detail, like an achievable amateur Flash game background. NO painterly texture, gradients, grain, realistic lighting, ornate detail, text, UI, or characters. Frontal slightly elevated game view, see tops of objects.

Use case: precise-object-edit. EDIT TARGET: the supplied Statue Room background. Make one targeted change ONLY: shrink the whole central stone sentinel and its plinth to roughly 80 percent of their present width and height while keeping the plinth's bottom edge at exactly the same floor position. This should put the very top of the helmet at approximately y95 in a 1600x900 scene, and the base bottom at y340. Keep the sentinel centred horizontally at x800. The topmost 85 scene units of the centre wall must be empty cream wall and timber only, because the game places its room title there. Restore the warm plaster and wall panelling in the small area exposed by shrinking the statue. Keep the exact simple blocky shape, blank face, upright sword, flat warm grey-brown stone colours and thick dark brown outline of the existing monument. Do not add detail.

Preserve EVERYTHING ELSE unchanged: exact canvas and framing, golden wooden floor, every plank seam, cream back wall, beams, both paper windows, two outer amber lanterns, both diagonal side-wall passages and bottom-centre entrance with its two posts and foreground wall. Do not move doorways, change their perspective, introduce another opening, or recolour any part of the room. The top wall remains solid. Keep the floor clear for code-drawn guards at (690,490) and (910,490). No living people, furniture, lettering, symbols, arrows, UI, atmospheric effects or shadows on the ground. Same opaque wide 16:9 canvas.

## riftEntry/background.png

Localized stone-cave transition generated with the built-in image tool, editing the previous wooden stair hall. The surrounding wooden room and right-side passage are retained. Only the central doorway and ascending steps become rough slate stone, fading into darkness with a faint violet hint. The existing separate rope-and-paper-seal prop is retained. Before art and screenshots: `references/art-pass/rift-before-cave/`.

Simple MS Paint-like 2D wuxia browser game art: bold dark brown outlines, flat solid colour fills, basic polygon shapes, slightly imperfect hand-drawn lines, deliberately low detail like an achievable amateur Flash game. Frontal slightly elevated game view. No painterly texture, grain, realistic lighting, ornate detail, text, UI or characters.

Use case: precise-object-edit. EDIT TARGET: the supplied High-difficulty Entryway background. Make ONE LOCALISED change to foreshadow the sinister stone cave upstairs: change only the existing central stair doorway and the stairs inside it, approximately x675..925 and y25..335 in a 1600x900 scene. Replace that doorway's brown wooden inner jambs and lintel with a plain irregular rough-hewn dark slate stone surround in the SAME exact position, width and perspective. The opening is the mouth of an ascending rocky tunnel. Replace the five wooden steps with five broad simple cool grey stone steps that climb away from the viewer, becoming darker as they approach the top landing. The top of the opening reveals a deep charcoal natural rock passage disappearing upward, with just a very faint muted violet edge at the farthest upper turn, hinting at the glowing rift above. It remains a visibly OPEN stairway, not a sealed solid door. No rift is directly visible from this room. The stone surround and dark opening should clearly signal the transition from the safe barracks into a dangerous cavern.

Preserve EVERYTHING outside that central stair opening and frame unchanged: exact warm golden wooden floor and every plank seam, cream plaster, dark timber wall panels and structural beams, both amber hanging lanterns, closed LEFT side wall, the existing receding RIGHT side-wall passage, camera, canvas and original warm room colours. Do not recolour the whole room. Do not move or resize either exit. Keep the central steps' bottom at the existing floor/wall boundary near y330, leaving the central floor approach clear. The ONLY exits are UP at (800,160) and RIGHT at (1460,560). The existing rope with three paper seals is a separate game sprite; do NOT draw rope or paper into this background. No furniture, rubble, floor shadows, torches, creatures, characters, runes, writing, labels, arrows or UI. Opaque PNG with the same 16:9 framing and resolution as the reference.

## riftEntry/seals.png

Separate transparent rope-and-three-seals prop generated with the built-in image tool. Placed at (800, 235), drawn at 240×80, behind characters, depicting the existing `stairway` object so its placeholder ring is hidden. Paper strips contain no writing. No gameplay or renderer changes.

Simple MS Paint-like 2D wuxia browser game art: bold dark brown outlines, flat solid color fills, limited muted warm palette, basic polygon and ellipse shapes, slightly imperfect hand-drawn lines. Intentionally low detail, like an achievable amateur Flash game background. NO painterly texture, gradients, grain, realistic lighting, ornate detail, text, UI, or characters. Frontal slightly elevated game view, see tops of objects.

Use case: stylized-concept. Asset type: one isolated transparent 2D game prop for a ritual seal over a stairway opening in a warm wooden wuxia barracks. Draw only ONE modest warm-brown rope stretching horizontally from left to right, with a very shallow downward curve. Exactly THREE short blank cream paper seal strips hang vertically from it, evenly spaced across the middle two thirds. Their lower ends may have one slight angular notch. One simple small tied loop at each rope end, no more. Rope is drawn with a few solid thick brown strokes, not individual fibres or coils. Papers are flat muted warm cream with thick confident dark brown outlines. A maximum of one subtle hard-edged darker side face per paper. Each paper is a plain narrow rectangle, only about one quarter of the rope's total width in height. Tightly framed complete broad 3:1 silhouette with small transparent margins; all rope loops and all three papers fully visible and intact. Entire surrounding canvas and gaps must have genuine alpha transparency. No white/grey/checkerboard backdrop, wall, doorway, stairs, floor, frame, cast shadow, glow, smoke, particles, ornament, tassels, people, lettering, writing, characters or symbols. The paper strips must be ABSOLUTELY BLANK. This is a tiny readable Flash-game sprite, deliberately simple, with only dark brown rope and warm cream paper colours.

## rift/background.png

Sinister natural stone cave generated with the built-in image tool, replacing the wooden Dark Rift room at the user's request. This is an explicit exception to the usual warm barracks palette. Charcoal walls and a lighter ash-grey open floor preserve character readability. The only exit remains at bottom centre; both existing interaction positions are unchanged. Rift and forge remain separate props. Before art and screenshots: `references/art-pass/rift-before-cave/`.

Simple hand-drawn 2D wuxia browser game environment: bold confident dark outlines, broad flat colour shapes, slightly rough MS Paint-like lines, very low detail and a few simple hard-edged rock facets. Keep the achievable amateur Flash-game look that fits black stick-figure martial artists. This particular room is an intentionally sinister cave, a deliberate exception to the warm wooden barracks elsewhere. No realistic texture, grain, elaborate detail, painted characters, text or UI.

Use case: precise-object-edit. EDIT TARGET: the supplied wooden Dark Rift room background, used ONLY to preserve the camera, framing, walkable area and exit location. Completely REPLACE EVERY wooden board, beam, post, plaster wall and hanging lantern with a natural dark stone cavern. No wood or timber remains anywhere. A broad irregular charcoal rock back wall fills roughly the top third. Chunky dark slate rock faces form the sloping side walls and upper cave rim, with very few confident angular contour lines. The broad open cavern floor is bare fairly even medium ash-grey stone, slightly lighter than the back wall so the game's black stick figures remain clearly readable. Only four or five very broad simple floor cracks or rock-plane divisions; no tile grid. The palette is charcoal, muted slate grey and a restrained cool plum undertone, ominous and isolated. The cave should feel unmistakably dangerous and remote, not a cosy safe room or wooden temple recoloured grey.

GEOMETRY IS CRITICAL: preserve the existing BOTTOM-CENTRE exit at logical scene (800,805) on a 1600x900 canvas. Replace the two old foreground timber posts and low wall with rough natural rock shoulders around a clear central gap. Two or three broad stone steps descend AWAY from the room toward the viewer and bottom image edge inside this gap. All surrounding foreground rock lies below the walkable floor edge near y805, never obstructing the centre arrival point (800,695). This is the ONLY exit. The entire top/back wall and both side walls are solid natural rock, without doorways, arches or extra tunnels. Maintain the same frontal slightly elevated view and wide 16:9 framing.

The floor from y350 to805 stays open. A separate glowing rift sprite will be added near (800,260), with a separate forge to its right near (1110,305); leave those areas entirely empty in the background. Do NOT draw the rift or forge here. No braziers, lanterns, furniture, statues, cobwebs, bones, skulls, spikes, lava, gems, stalagmites, rubble piles or other obstacles. No characters, creatures, writing, runes, labels, arrows, UI, grain, painterly shading or realistic volumetric effects. Use simple deliberate silhouettes and flat fills. The cave can have darker wall planes but avoid crushing the entire image into black: keep the full walkable floor readable. Opaque PNG, edge-to-edge 16:9 landscape.

## rift/dark-rift.png

Glowing rip in space generated with the built-in image tool, replacing the previous dull zigzag sprite. A near-white lavender core and violet-magenta rim surround an opaque black void; the exterior glow fades to genuine transparency. A second edit added clear margins to keep all glow and both tips intact. Placed at (800, 270), drawn at 400×440, behind characters, still depicting the existing `dark-rift` interaction at (800, 470). Previous sprite: `references/art-pass/rift-before-cave/dark-rift.png`.

Initial edit prompt:

Simple hand-drawn 2D wuxia browser game sprite with confident slightly rough contours and broad bold shapes, matching a low-detail Flash game with thick-stroke black stick-figure characters. This rift is a deliberate exception allowing MAGICAL GLOW, while still avoiding photorealism, noisy detail and airbrushed fantasy painting.

Use case: precise-object-edit. EDIT TARGET: the supplied dull angular dark rift sprite. Replace it with an unmistakably sinister GLOWING RIP IN SPACE. Keep one upright tear and genuine alpha transparency outside it, but completely change the old regular lightning-bolt outline and thick solid brown/plum frame. Make an irregular vertical wound in reality, with an almost-black opaque interior and two ragged curving asymmetric edges that bulge apart into a wider central opening and taper to sharp tips above and below. The opening should be wide enough at the middle to feel like a portal someone could enter, not a thin crack or a zigzag sticker. Only five or six long confident uneven contour strokes; no tiny fractal detail.

Along both torn edges use a narrow very bright near-white lavender core, then a saturated violet-magenta rim and a small soft TRANSLUCENT purple halo that fades fully to alpha outside the object. The glow must be visibly luminous against a charcoal cave wall, with no thick brown outer border. A few short tapered violet energy splinters cling close to the edge, at most four. Deep black inner void with one or two very broad dark violet curved shapes suggesting impossible depth; mostly empty darkness, not a starfield. Restrained but intense and menacing. No face, eyes, creature, skull, gore, stone frame, background scenery, floor, floor shadow, smoke, big cloud, detailed particles, runes, text, UI or watermark.

Complete roughly 3:4 portrait silhouette, broad at its centre, all glow and tips fully intact, modest transparent margins on all four sides. The central dark void must be opaque; everything outside the complete glow must be genuinely alpha-transparent, with no black rectangle, coloured background or checkerboard baked in. Draw the glow with two bright confident edge bands and one modest soft bloom, not many layered effects. A simple bold supernatural portal sprite, not a detailed fantasy illustration.

Final framing prompt:

Use case: precise-object-edit. The supplied transparent glowing rift sprite is the edit target. Make ONLY a framing correction: uniformly shrink the COMPLETE existing rift, including both pointed tips, every luminous edge and the entire purple halo, to approximately 85 percent of its present height, centred on the same canvas. There must be a clearly visible fully transparent margin on ALL FOUR sides, at least 5 percent of the canvas height above the top glow and below the bottom glow. Nothing luminous or opaque may touch the image borders. Restore genuine alpha transparency in the newly exposed margin. Preserve the exact current tear silhouette, broad black void, near-white lavender edge, magenta-violet glow, inner dark curves, colours and drawing style without any redesign or extra detail. The middle dark void remains opaque. Do not add a background rectangle, shadows, text, symbols or other objects. Keep the same portrait canvas dimensions and transparent background.

## rift/masterwork-forge.png

Separate transparent masterwork forge generated with the built-in image tool, editing `public/images/rooms/advanced/furnace.png` as the style reference. Placed at (1110, 305), drawn at 300×350, depicting the existing `masterwork` interaction at (1110, 470). The footing ends around y480; the prop uses normal depth sorting so characters can pass in front of or behind it. No gameplay, renderer or interaction positions changed.

Simple MS Paint-like 2D wuxia browser game art: bold dark brown outlines, flat solid color fills, limited muted warm palette, basic polygon and ellipse shapes, slightly imperfect hand-drawn lines. Intentionally low detail, like an achievable amateur Flash game background. NO painterly texture, gradients, grain, realistic lighting, ornate detail, text, UI, or characters. Frontal slightly elevated game view, see tops of objects.

Use case: precise-object-edit. Asset type: separate transparent MASTERWORK FORGE sprite for the Dark Rift chamber. The supplied ordinary brick furnace is the EDIT TARGET and exact drawing-style reference. Make a sturdier, heavier counterpart, retaining its simple arched fire opening, short chimney, hood, broad flat footing and bold dark-brown contours. Broaden the masonry body slightly and use a deeper muted warm maroon-brown for the bricks, dark charcoal-brown for the iron hood, and warm stone-grey for a thicker foundation and broad work ledge. Exactly two plain dark iron reinforcing bands on the furnace body are enough to suggest improved equipment. Keep only about eight large brick divisions. The fire consists of exactly three small flat muted orange flame shapes inside a nearly black opening, without light cast onto anything. Frontal slightly elevated game view, with a little top surface visible. Squat sturdy 6:7 portrait silhouette, all chimney, hood, walls, ledge and footing fully intact, small transparent margins. Flat fills, at most one hard-edged darker side face per material, basic broad shapes and very few lines. Preserve the humble Flash-game quality, not a shiny ornate legendary forge. Genuinely alpha-transparent background and spaces around the chimney. No wall, room, floor patch, ground shadow, glow, haze, sparks, smoke, particles, gradients, painterly texture, extra tools, anvils, weapons, carving, ornament, text, symbols, labels, people or UI.

## entry/monk-mat.png

The Meditating Monk's reed mat is based on the ImageGen study in
`references/art-pass/record-keeper-mat-v1.png`. The monk's shoes are baked
into the front left of that cutout, displayed at 224×66, centered at
(1170, 487) under the monk and his writing supplies.

```text
Make a tightly localized edit to this exact 2D wuxia game prop. Preserve this exact trapezoidal straw mat, its broad tan straw strips, olive cloth border, weight of the near-black warm hand-drawn lines, horizontal axis, stated perspective, and its size and readable proportions. Only add two LITTLE worn dark desaturated indigo and slate monk's cloth slip-on shoes lying neatly side by side on the front LEFT portion of the mat, at about a fifth to a quarter of the way from the left, near the front edge, above the border. The shoes are seen a little from above at the same camera elevation as the mat, as if the tops and openings are visible, and arranged with toes toward viewer. Each shoe is tiny, about 6 to 7 percent of the total width of the mat, so the two together take up 13–15 percent of the mat width and around a third of its height. Use a flat warm off-black outline, 2–3 broad color shapes and at most one subtle sole or cuff band each. Keep the rest of the original mat visually intact. No other objects or any person, keep full exterior real transparent alpha, tightly framed as one game prop.
```

## advanced/hermit-rug.png

Generated with built-in ImageGen. The transparent cutout is shown at 204×60,
centered at (560, 745) under the Silk Hermit's hovering pose and shadow.

```text
Use case: stylized-concept.
Asset type: one separate transparent alpha floor rug cutout for The Wandering Path, a hand-drawn 2D wuxia game. The rug belongs under the Silk Hermit, a violet-robed cross-legged mystic who levitates in a plain timber forge room. Draw the rug alone. Image 1 is the project's line weight, scale, and shallow top-face reference. Image 2 is the warm timber palette and vanishing direction reference.
Create a small flat well-worn rectangular meditation rug for one person with mostly matte subdued dusty blue-violet cloth, a restrained double stripe of warm pale flax near the edge, and exactly one very simple broad stepped shape in each of the two visible front corners if needed. The center is plain muted violet-grey, open for a hovering character's shadow. Quiet slightly imperfect dark brown ink contours. Two or three flat tones suffice. Small textile details only in two or three broad forms, ordinary practical cloth, no glow, no calligraphy or fine realistic fiber. No cushion.
View: match the shallow slightly elevated frontal 2D game floor view in the reference. Screen-space width about three times the visible depth. Front and back edges both very nearly horizontal. The mat sits left of the room's center, so short sides recede slightly toward screen right at their back ends. Show a slight rightward shift of the back edge against the front edge, with the back edge modestly narrower. It should sit flat, never read as a tilted sign or a raised object. Center a single fully visible rug with generous clean alpha around it. No person, floor patch, scene, lettering, backdrop, external shadow, halo, visual checkerboard, tassels, or other props.
```

## training/broom-and-rope.png

Generated with built-in ImageGen using the existing training posts as a style
reference. The cutout is mirrored in the room so the broom leans toward the
left post, whose wrap was recolored in `scripts/build-room-details.mjs`.

```text
Create a new transparent 2D prop for a wuxia game's Training Yard. The reference shows ONLY the visual style and the shape colors of its wooden training posts. Output just one small composition of a loose, low coil of golden hemp replacement rope and one simple old straw broom leaned diagonally at about 28 degrees off vertical, its straw bristles resting on the ground alongside the coil, near the base of its wooden pole. The coil and broom have a common ground line, with the coil offset to one side so the props each read distinctly. Match the reference's flat, clear hand-inked silhouette, warm charcoal-brown outlines, broad warm tan and medium wood fill shapes, minimal simple bands on the rope and the bristles. Keep earthy modest colors and very simple large details, no dense straw texture. The camera is primarily front facing and sees a little of the tops on ground-level shapes. Keep a transparent margin around the entire prop. True alpha transparency only around the cutout, with no ground shadow, floor, vignette, labels, backdrop, people, or reproductions of the posts.
```

## upstairs/tea-set.png and upstairs/guest-teacup.png

Generated on one sheet with the lounge table as a style reference and cropped
into two cutouts. The teapot and first cup stay on the table. The guest cup
uses the same world condition as the Gate Guard's move upstairs.

```text
Create a two-cell sprite sheet of new little props for this exact wuxia game table, using the reference ONLY for style, colors and perspective, without drawing any of the table or cushions. On the left half draw one compact round muted celadon green clay teapot with a low lid and plain short curved spout, plus one tiny matching handleless low cup to its right. On the right half draw a second matching handleless low cup on its own, visually the SAME PROPORTIONS and SAME SIZE as the cup alongside the teapot. Leave a broad transparent vertical gutter down the center of the sheet. Tiny props with a small bit of their top visible, with simple warm charcoal outlines, large matte celadon and tea brown fill shapes, a wide top opening at this angle and at most one narrow highlight so they read at game scale. Teapot is roughly twice the cup's height. The two props on the left stand on a common line, compact but without touching. Keep transparent room between the left group and the right cup and broad transparent room around the cells. True alpha transparency outside the pottery, no floor shadow, steam, backdrop, labels, text or ornaments.
```

## shared/monster-portal.png

Generated with built-in ImageGen, scaled to 600×720 with alpha, and displayed
at 300×360 beside the Training Yard passage. The previous sprite is saved at
`references/room-details/monster-portal-before.png`.

```text
Use case: stylized-concept.
Asset type: one finished cutout PNG prop for The Wandering Path, a 2D wuxia game.
Inputs: Image 1 is the existing simplified portal, used only for silhouette, viewing angle, and footprint. Image 2 is placement and house-style reference only.
Replace the portal artwork with a weathered claw-marked stone portal. A slightly irregular rounded arch made of about seven chunky cut blocks, occasional chipped edges, hard-edged planes on the sides, two or three long claw scratches incised in one stone, and a broad shallow stone base. The center is a recessed opening with a deep near-black moss-green interior, two overlapping shadow planes and a restrained darker-green inner rim. It should read as an opening you could walk into, without a rune, lightning bolt, or poster-like graphic. Two very small moss patches cling to the lower stone.
Composition: upright frontal view, slightly elevated so the base has a small visible top face, close to the source footprint of a 300 by 360 prop. Fully visible, centered, modest transparent padding on all sides. The thick dark umber hand-drawn outlines, large clean shapes, muted warm gray stone, and two hard-edged planes per block match the illustrated timber hall. Quiet grim atmosphere, simple detail at phone size. Genuine transparent background outside the silhouette, including the corners. No floor, no external ground shadow, frame, lettering, game UI, people, haze or outer glow.
```

## Master Forge, Library, and Mentor’s Loft background pass

Generated with built-in ImageGen. Each room used its original background as
the geometry reference and the approved Entry as the style reference. The
original backgrounds and in-game comparisons are under
`references/art-pass/forge-library-loft-v1/`.

### advanced/background.png

Image 1 is the edit target and geometric template. Image 2 is the current Entry, a style reference only. Create a full-bleed 16:9 opaque 2D wuxia browser-game room background. Match the template exactly in framing, camera angle, wall/floor boundary, doorways including side passages, and all doorway sizes and locations. Preserve lantern centers exactly, since the game animates their light. Clean hand-drawn 2D illustration with confident slightly imperfect dark-brown contours, crisp flat fills, restrained warm colors and broad geometric forms. Enclosed warm brown wall framing with chunky joints and stone or wooden bases. Two or three hard-edged color planes. Keep the lower two-thirds a clear open walkable floor with quiet seams; keep all doorway lanes clear. Only draw fixed structural details above the floor. Existing foreground furniture, wall props and characters will be added by the game. No new furniture or props, glowing effects, heavy floor shadows, characters, signage, text, UI, fine grains or painterly treatment. Master Forge. Maintain the three openings on the left and right side walls and center rear wall, and a solid bottom edge. Give the right back-wall bay a broad, simple warm slate and soot-dark stone firebreak behind the separate furnace and tool rack. Thicker, reinforced beams and muted terracotta plaster on the left suggest a practical workshop. Preserve plain warm timber in the open floor area. No baked-in furnace, flame, tools, benches or anvil.

### library/background.png

Image 1 is the edit target and geometric template. Image 2 is the current Entry, a style reference only. Create a full-bleed 16:9 opaque 2D wuxia browser-game room background. Match the template exactly in framing, camera angle, wall/floor boundary, doorways including side passages, and all doorway sizes and locations. Preserve lantern centers exactly, since the game animates their light. Clean hand-drawn 2D illustration with confident slightly imperfect dark-brown contours, crisp flat fills, restrained warm colors and broad geometric forms. Enclosed warm brown wall framing with chunky joints and stone or wooden bases. Two or three hard-edged color planes. Keep the lower two-thirds a clear open walkable floor with quiet seams; keep all doorway lanes clear. Only draw fixed structural details above the floor. Existing foreground furniture, wall props and characters will be added by the game. No new furniture or props, glowing effects, heavy floor shadows, characters, signage, text, UI, fine grains or painterly treatment. Library archive. The sole opening is the right side passage; the rear and left walls remain closed, and there is no foreground door. Aim for a quiet enclosed room with deep timber reveals and warm cream upper wall panels. Give the rear bays substantial dark honey-brown framing, narrow high paper transoms in the outer bays only, and a restrained red-brown trim. Reserve the large central back-wall area for the existing separate scroll shelving; no baked-in shelving, books, reading desk, chest or furnishings.

### upstairs/background.png

Image 1 is the edit target and geometric template. Image 2 is the current Entry, a style reference only. Create a full-bleed 16:9 opaque 2D wuxia browser-game room background. Match the template exactly in framing, camera angle, wall/floor boundary, doorways including side passages, and all doorway sizes and locations. Preserve lantern centers exactly, since the game animates their light. Clean hand-drawn 2D illustration with confident slightly imperfect dark-brown contours, crisp flat fills, restrained warm colors and broad geometric forms. Enclosed warm brown wall framing with chunky joints and stone or wooden bases. Two or three hard-edged color planes. Keep the lower two-thirds a clear open walkable floor with quiet seams; keep all doorway lanes clear. Only draw fixed structural details above the floor. Existing foreground furniture, wall props and characters will be added by the game. No new furniture or props, glowing effects, heavy floor shadows, characters, signage, text, UI, fine grains or painterly treatment. Mentor’s Loft. Keep the sole side opening on the left and keep the foreground stair and its two posts exactly at bottom center. Right and rear walls closed. Make it a quieter, lived-in upper room through architecture: retain the left lattice window with a substantial sill, add gently warm plaster, exposed warm timber brackets and a restrained muted olive strip in the wall paneling. Give the bottom stair posts thick joinery. Reserve the back-right bay for existing separate hanging scroll and low table. No extra windows resembling doors, furnishings, rugs or floor props.
