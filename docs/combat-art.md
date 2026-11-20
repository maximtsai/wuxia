# Combat artwork

Two opaque backgrounds replace the placeholder fighting floor. They use the
same simple shapes, dark outlines and restrained colors as the temple rooms.
No characters, UI or text are baked into either image.

| File                                 | Used for                                         |
| ------------------------------------ | ------------------------------------------------ |
| `public/images/combat/courtyard.png` | Human Gateway fights and all training encounters |
| `public/images/combat/cave.png`      | Monster Portal and Dark Rift fights              |

`src/content/combatArt.ts` owns this mapping. The scene preloads both images
using the configured base URL and reuses one background image between fights.
Returning to a room hides the combat image and restores that room's artwork.
Battle labels have dark outlines to stay legible over either palette.

Generated with the built-in image generation tool on 2026-11-19. The existing
Entry room and Dark Rift room were supplied as style references only. The new
files leave the existing room images unchanged.

## Courtyard final prompt

Use case: stylized-concept. Asset type: one finished opaque 16:9 combat background for a 1600 by 900 wuxia stick-figure browser game. The attached image is a STYLE REFERENCE ONLY, not an edit target. Match its humble MS Paint/old Flash-game drawing: thick dark brown slightly imperfect outlines, basic polygon shapes, few broad flat fills, deliberately sparse detail. No texture, grain, glossy highlights, realistic lighting, painterly rendering, detailed masonry, small decorations, typography, UI, text, people, characters, weapons, furniture, floor shadows, fog or particles. Frontal slightly elevated view, with a visible floor plane. The entire area from y=300 to the bottom edge must be wide open uncluttered fighting ground; characters will stand near x=325 and x=950..1300 with feet around y=620. Keep their silhouettes readable on a moderately light floor. No arena rings or gameplay markings, no doorway openings or foreground props. Full-bleed wide 16:9 image, no borders. Primary request: a modest martial barracks COURTYARD used for sparring. At the top third only, a simple long cream-plaster temple wall with warm dark timber posts and a low russet tiled eave, a small pale muted blue strip of sky above it. Warm ochre-tan large stone paving fills the lower two thirds; a handful of quiet widely spaced irregular seams, and no small tile grid. Restrained warm gold and brown palette matching the supplied room. Safe, disciplined and practical, a place where comrades train. Low effort, strong simple shapes, not ornate or luxurious.

## Cave final prompt

Use case: stylized-concept. Asset type: one finished opaque 16:9 combat background for a 1600 by 900 wuxia stick-figure browser game. The attached image is a STYLE REFERENCE ONLY, not an edit target. Match its humble MS Paint/old Flash-game drawing: thick dark brown slightly imperfect outlines, basic polygon shapes, few broad flat fills, deliberately sparse detail. No texture, grain, glossy highlights, realistic lighting, painterly rendering, detailed masonry, small decorations, typography, UI, text, people, characters, weapons, furniture, floor shadows, fog or particles. Frontal slightly elevated view, with a visible floor plane. The entire area from y=300 to the bottom edge must be wide open uncluttered fighting ground; characters will stand near x=325 and x=950..1300 with feet around y=620. Keep their silhouettes readable on a moderately light floor. No arena rings or gameplay markings, no doorway openings or foreground props. Full-bleed wide 16:9 image, no borders. Primary request: a sinister natural STONE CAVE fighting chamber matching the attached dark rift room. Charcoal and muted purple-grey rocks form the back wall and upper corners, with only a few large jagged blocky outlines. A broad muted medium-light slate-grey floor fills the lower two thirds, deliberately lighter than the rear wall for dark stick figures. Hint at a violet fissure in the uppermost rear wall with ONE thin restrained lavender accent, no portal object, glow clouds, smoke or lighting across the floor. The arena feels hostile and subterranean without turning the floor black. Minimal cracks confined to the edges, clean central ground, no steps, wooden architecture, exits or foreground stones.
