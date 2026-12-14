# Art brief: temple rooms

This is the working brief for generating the game's room art. Follow it in order.
It is written for an agent that can generate images, save files, edit one data
file, and run the game.

## Goal

All 13 connected rooms now have painted backgrounds, with separate props where
needed. This brief records their style and placement rules for later passes.

The current revision adds a moderate amount of large, readable detail and brings
the wall wood closer to the floor palette. **Entry v2 and Provision Hall are
approved and installed.** The next requested rooms are Human Gateway (`human`)
and Armoury (`merchant`), with a separate correction to the Provision Hall tables.
For further indoor rooms, make
the walls a tiny bit darker than Entry and closer to their original brown, so the
interior still feels enclosed. Preserve originals and show before/after screenshots
with identical framing. Complete only the room or batch requested by the user.

**References. Look at these before generating anything:**

- `public/images/rooms/entry/background.png`
- `references/art-pass/entry-chunky-v2/background.png` is the approved Entry
  reference for detail scale, construction and overall warmth. Further indoor
  rooms should have slightly darker walls, as described below.
- `public/images/rooms/potions/background.png`, with its props `potion-table.png`,
  `food-table.png`
- `references/entry-room-integrated.png` and `references/market-hud-final.png`
  show them in the running game.
- `references/art-pass/entry-chunky-v1/before/background.png` preserves the
  entry background before this revision. Other rooms are historical references
  for warmth, layout and scale; their former detail limit is superseded below.

## Rules

1. **Finish the requested review batch, then stop.** Entry and Provision Hall are
   approved. The user has requested both side rooms together: Human Gateway and
   Armoury, plus the Provision Hall counter-perspective correction. Show each
   before/after in the running game. Keep original files available for reverting.
2. **Only edit these:** image files under `public/images/rooms/`, the table in
   `src/content/roomArt.ts`, and the prompt log `docs/prompts/room-art-prompts.md`. Do not
   change `SliceScene.ts`, `world.ts`, or any other code. If a room seems to need
   a code change or a moved object, stop and say so instead.
3. **Never draw characters, text, UI, arrows or labels** into an image. The game
   draws every character, name and doorway marker itself.
4. **Keep `public/` to files the game loads.** Screenshots, previews and rejected
   attempts go in `references/`, never under `public/`: everything in `public/`
   ships to players.
5. **Record every final prompt** in `docs/prompts/room-art-prompts.md`, in the same format
   as `docs/prompts/market-art-prompts.md` (one heading per file, the full prompt below).

## Style block

Start ordinary barracks-room prompts with this text, unchanged:

> Clean hand-drawn 2D wuxia browser-game environment: confident slightly imperfect
> dark-brown contours, crisp flat fills, a restrained warm palette and broad
> geometric forms. Moderate construction detail and sparse practical barracks
> furnishings, all readable as large shapes. Use two or three hard-edged color
> planes to show form. Frontal slightly elevated view; see tops of objects.
> NO painterly shading, gradients, grain, realistic fine texture, ornate patterns,
> text, UI or characters.

### Palette and contrast

- Keep the ordinary rooms warm, safe and practical: a maintained martial barracks
  shared by comrades. Avoid a cold colour grade or an overly plush, domestic mood.
- Bring lower wall panels into the floor's honey-brown and ochre family. Lift dark
  timber toward medium warm brown; keep enough difference between wall and floor
  to explain the room's depth. Plaster remains warm cream.
- The first Entry revision made the walls too bright. Target wall brightness
  roughly halfway between the original dark room and the brighter v1 revision.
  Preserve the added construction detail; do not brighten the whole scene or
  change the floor to achieve this. The approved v2 Entry is under
  `references/art-pass/entry-chunky-v2/` and remains at that brightness.
- **Further indoor rooms:** make the walls a tiny bit darker than approved Entry,
  closer to the original room's warm brown. Keep the lift from the original
  restrained, with wall wood visibly darker than the floor. Carry over the chunky
  details and warmth without copying Entry's wall brightness or making the whole
  scene dark. This direction applies to Provision Hall and later indoor rooms.
- Keep edges crisp. Reduce background contrast through colour choices, rather
  than blur or a uniform translucent filter. Background seam lines should be
  quieter than furniture silhouettes, entrances, characters and usable objects.
- Reserve the deepest browns for gaps, joints and selected contours instead of
  filling large wall areas with near-black. Windows and lanterns stay restrained.
- Muted brick red, olive cloth and warm stone can distinguish practical objects.

### Detail scale and density

- Add substance through broad beam joints, wooden pegs, thick sills, stone bases,
  table braces, shelf edges and simple metal bands. Make construction readable.
- Add a few purposeful groups: folded uniforms, bundled staves, supply containers
  or stacks of scrolls, suited to each room. Keep them around the perimeter and
  existing furniture. Preserve open movement areas and doorway approaches.
- Prefer one clear room feature with a few supporting groups. Avoid evenly
  scattering decorations or repeating the same details on every surface.
- Show material and volume with a few distinct flat faces. Replace soft mottling
  with deliberate shapes. Keep the illustration economical enough to suit the
  stick figures and to remain readable on a landscape phone.
- Wear is sparse: a chipped corner, a repaired plank or several broad notches.
  No dense wood grain, fine scratches, speckles, tiny fittings or realistic noise.
- Do not add external ground shadows. The user places those manually.

The Dark Rift is an explicit palette exception: a sinister natural stone cave
with charcoal/slate rock and a glowing violet rip in space. Keep its atmosphere
and simple hand-drawn shapes; use broad rock faces rather than fine texture.
Magical glow is allowed on the rift. The room below stays wooden, but its central
doorway and ascending steps become dark stone to foreshadow the cave.

## How a room is built

The scene is **1600 wide by 900 tall**. All positions below use those units.

**Background (`background.png`)**

- 16:9, exported at 1600×900 or larger, PNG, no transparency, under about 1.3 MB.
- The room fills the image edge to edge.
- Back wall across roughly the top third; open floor below it.
- No furniture that belongs to a separate prop, and no people. Fixed wall details
  such as brackets, shallow peg rails and construction joints may be painted in;
  they must not introduce a floor obstacle or imply an extra exit.

**Doorways.** A room only has openings for the exits it actually has (listed per
room below). Draw each as a clear gap or door at exactly these spots, and leave
every other wall solid:

| Exit  | Centre of the opening | In words                              |
| ----- | --------------------- | ------------------------------------- |
| up    | x 800, y 160          | top centre, in the back wall          |
| down  | x 800, y 805          | bottom centre                         |
| left  | x 140, y 560          | left wall, a little below mid-height  |
| right | x 1460, y 560         | right wall, a little below mid-height |

**Walkable floor.** The player can walk anywhere from x 140 to 1460 and y 160 to 805. Keep that area free of painted obstacles, because nothing in the background
blocks movement. In a room with an **up** exit, keep a clear lane from the top
door down the centre.

**Characters.** The game draws people at fixed spots (listed per room, usually
x 800, y 490, which is where their feet are). A standing figure is about 170
units tall, so size doors, counters and furniture to match. Leave open floor
there. Do not paint a counter or object on that
spot in the background.

**Props (separate transparent PNGs).** Anything a character can stand behind or
that marks a room object is its own image with real transparency: tightly framed,
small transparent margins, no shadow outside the object, no person. Props are
depth-sorted by their **bottom edge**, the same way characters are sorted by their
feet: a character whose feet are above the prop's bottom edge walks behind it, and
one below walks in front. So a counter whose bottom edge is just below a seller's
feet covers their legs, as in the market. Add `behind: true` for something that is
part of the back wall, such as a portal or a wall rack, so it is behind everyone.

Until a room object has a prop, the game marks it with a plain gold ring. Setting
`depicts: '<object id>'` on the prop removes that ring.

## Adding a room to the game

1. Save files to `public/images/rooms/<room id>/`. The folder name is the room id
   from the table below, exactly.
2. Add the room to `roomArt` in `src/content/roomArt.ts`. A room with only a
   background is `human: {}`. With props:

   ```ts
   human: {
     props: [
       {
         file: 'gateway', // gateway.png in the room's folder
         x: 800, // centre, in scene units
         y: 420,
         width: 360, // drawn size, in scene units
         height: 380,
         depicts: 'human-gate', // hides the placeholder ring for that object
         behind: true, // drawn behind characters
       },
     ],
   },
   ```

   Two optional settings exist for awkward art: `walkTop` raises the top walking
   limit (the market uses 490 to keep the player in front of its counters; do not
   use it in a room with an **up** exit, since it would block the door), and
   `signs` moves a doorway's name label when the default spot covers the art.

3. Check it:
   - `npx vitest run tests/unit/roomArt.test.ts` confirms every listed file
     exists, props sit inside the scene, and `depicts` names a real object.
   - `npm run dev`, then walk to the room and take a screenshot.

## Acceptance checklist (every room)

- [ ] Follows the revised flat-fill style, warm palette and contrast hierarchy.
- [ ] Larger details add construction and room identity without fine texture.
- [ ] The wall wood sits closer to the floor palette while the room retains depth.
- [ ] No characters, text, UI, arrows or labels in any image.
- [ ] An opening at each listed exit, at the right spot, and none elsewhere.
- [ ] Walkable floor is clear; the centre lane is clear if there is an up exit.
- [ ] Characters standing at their listed spots look placed, not floating or
      buried in furniture.
- [ ] Props have real transparency and no stray halo or shadow.
- [ ] Background under about 1.3 MB; each prop under about 1 MB.
- [ ] `tests/unit/roomArt.test.ts` passes and the room looks right in the game.
- [ ] Prompts recorded in `docs/prompts/room-art-prompts.md`.

## Rooms

Entry and Provision Hall are approved. Human Gateway and Armoury are the current
requested batch. Show both for review before continuing. Room ids are the folder
names. "People" are drawn by the game;
"objects" are the things that want a prop. Art notes are suggestions for the
subject, not fixed designs.

### Approved reference: `entry` — Entry

- **Exits:** up to Provision Hall; down to the outdoor path. No side openings.
- **People:** Keeper at (325, 490); meditating monk at (1170, 490).
- **Existing prop:** kit bench at (385, 350), drawn at 270×143. Leave its space free
  in the background; it remains a separate object.
- **Art:** retain the original room's framing, raised floor, centre back doorway,
  two paper windows, lantern positions, lower steps and outdoor path. Warm the
  wall wood toward the floor and soften the beam/fill contrast. Add broad joinery,
  simple stone step construction and a small amount of wall-mounted barracks gear.
  Keep the centre lane and all actor positions clear.
- **Comparison:** keep the original background, prop and room-art data in
  `references/art-pass/entry-chunky-v1/before/`; save matching in-game screenshots
  under `before/` and `after/`. The approved wall-brightness revision is v2 and is
  installed in the game. Do not darken Entry to match the later-room direction.

### Approved reference: `potions` — Provision Hall

- **Exits:** left to Human Gateway, right to Armoury, down to Entry. No upper exit.
- **People:** potion seller at (560, 455); food seller at (1140, 455).
- **Existing props:** potion table at (535, 425), food table at (1115, 425), and
  supply crate at (1450, 430). The former refill station is removed. Preserve placements
  and clear approaches; none belong in the background image.
- **Art:** retain both side passages, lower central opening, two windows and three
  lanterns. Add chunky joinery, thicker window sills and a small central wall shelf
  of practical supplies. Keep the room's warm brown walls a little darker than
  approved Entry and close to the original room's palette. Keep the floor clear.
- **Comparison:** originals and matching screenshots go under
  `references/art-pass/provision-chunky-v1/before/` and `after/`.
- **Counter correction:** the user requested both tables move 25 units left.
  Retain seller and interaction positions. Both counters use the room's gentle
  one-point perspective, with a shared vanishing point approximately (800, -500)
  above the image. The left counter recedes slightly up/right; the right counter
  recedes slightly up/left. Keep front edges level, legs vertical and end faces
  subtle. Avoid giving each table a separate centred vanishing point or a dramatic
  isometric angle. Preserve the stock and clear alpha below the counters. Save
  this comparison under `references/art-pass/provision-table-perspective-v1/`.

### 1. `human` — Human Gateway

- **Exits:** right.
- **Objects:** `human-gate` at x 800, y 470.
- **Art:** the main campaign portal. A heavy round stone gateway against the back
  wall, with thick simple blocks, a deep inner reveal and sparse invented
  seal-script carvings. Keep the stone to broad flat tones; omit bright bevel
  stripes, finely shaded glyphs and dense chips. Small parchment wards remain
  secondary. The user's
  requested etched glyphs are an exception to the general no-text rule; no readable
  labels or sentences are painted into the art. Prop: the gateway, `behind: true`.
- **Current pass:** a fresh guardroom generated from scratch, using Provision Hall
  as a style reference. Reinforced walnut framing, diagonal braces, a low warm-grey
  stone footing and a quiet central plaster bay frame the separate gateway. Keep
  the right passage open. Match both window sill heights and construction and
  leave BOTH sills empty: no helmet, bracers, packages or folded clothing. A small
  warning gong and wall-hung shields suggest preparation without weapon racks.
  The shields stay fully above the floor boundary.
- **Room proportions:** wider receding side walls narrow the back wall. Bring the
  two matching window bays toward the central portal space, with the gong under
  the left sill and the shields under the right. Keep windows narrow enough and
  slightly outward from the central braces so every upper frame corner has a
  clear strip of plaster beside the diagonal timber; no touching tips or near
  tangencies. Sills and brackets follow their matching window. The right passage is cut into
  the side-wall plane, with coherent vertical jambs and a raised lintel. Wrap the
  stone footing only along solid wall and stop it at the far jamb; no detached
  frame, stray baseboard sliver or gap behind the door post. Keep the portal,
  resting mat and actor/interaction placements. The latest architecture guide and
  originals are under `references/art-pass/human-room-perspective-v3/`.
  For the doorway/support junction, follow the user's reference under that pass's
  `door-structure/`: stout jambs on stone boots, a simple corbel-supported lintel,
  coherent paneled wall between the rear corner post and far jamb, and a visible
  paneled passage. Mirror its left-door construction for the right-side exit.
- **Floor:** broad low-contrast scratched areas around the gate base
  (roughly x620–980, y500–540) and approach. Use horizontal scrape strips, angular
  exposed-wood patches and hard broken ends. Avoid soft rounded washes and vertical
  wear paths. Keep plank seams readable and the remaining floor quiet; no dense
  grain, dark stains, deep cracks or cast shadows.
- **Resting area:** a separate `resting-mat.png` at (320,715), drawn 340×170 behind
  characters. Both short depth edges recede up/right toward the room's shared
  vanishing point; the rear-right corner extends right of the front-right corner.
  Follow the guide in `references/art-pass/human-scrapes-mat-v2/`. Keep the mat
  simple and clear for a future resting NPC; do not paint a person into it or add a
  new interaction. Preserve the latest originals under
  `references/art-pass/human-scrapes-mat-v2/before/`. Earlier room and gate revisions
  remain in their existing comparison folders.

### 2. `merchant` — Armoury

- **Exits:** left, up.
- **People:** Merchant at x 800, y 490.
- **Art:** weapon racks along the back wall either side of the top door, a
  parcel shelf. Keep the centre lane clear for the up exit, so any counter goes
  beside the lane, not across it.
- **Current pass:** match approved Provision Hall's wall tones and construction
  detail. Preserve the left passage perspective, the top opening and separate
  weapon racks, parcel shelf and bench. Keep the centre lane clear; the upper
  passage should visibly continue. Preserve originals under
  `references/art-pass/armoury-chunky-v1/before/`.

### 3. `upstairs` — Mentor's Loft

- **Exits:** down, left.
- **People:** Mentor at x 800, y 490.
- **Art:** a quiet upper lounge: low table, floor cushions, a hanging scroll with
  no writing, a window.

### 4. `advanced` — Master Forge

- **Exits:** left, right, up.
- **People:** Forge-smith at x 1230, y 550.
- **Art:** a forge room: brick furnace against the back wall off-centre, anvil,
  tool rack. Centre lane clear.

### 5. `library` — Library

- **Exits:** right.
- **People:** Archivist seated behind the reading desk, at x 1075, y 434.
- **Art:** shelves of stacked scrolls across the back wall and a low desk on a
  rust-red rug beside the Archivist. In the lower-left corner, two wooden
  chairs and a candlelit table sit on an olive rug. The table and both chairs
  are separate props, depth-sorted at their feet. The central aisle stays open.

### 6. `statue` — Sentinel Hall

- **Exits:** down, left, right.
- **People:** two temple guards near x 800, y 490.
- **Art:** a large stone sentinel statue at the back centre, between the guards.
  Can be part of the background, since nobody stands behind it.

### 7. `riftEntry` — Rift Stair

- **Exits:** right, up.
- **Objects:** `stairway` at x 800, y 470.
- **Art:** a warm wooden room with a rough dark-stone stair surround and grey
  stone steps rising into a cave passage. The upper passage darkens with a faint
  violet hint. Rope and blank paper seals remain a separate prop. The stairs lead
  to the up exit, so they must not block the centre lane.

### 8. `rift` — Dark Rift

- **Exits:** down.
- **Objects:** `dark-rift` at x 800, y 470; `masterwork` (a forge) at x 1110,
  y 470.
- **Art:** a sinister natural stone cave, without wooden architecture. Keep the
  open stone floor light enough for black stick figures to read clearly, with
  only a bottom-centre exit. Props: a broad, ragged rip in space with an opaque
  black void, bright lavender/violet edges and a translucent purple glow
  (`behind: true`), plus a heavy masterwork forge to its right.

### 9. `monster` — Monster Gate

- **Exits:** left, up.
- **Objects:** `monster-portal` at x 1050, y 470.
- **Art:** a rougher, claw-marked portal frame. It shares the centre with the up
  exit, so place the portal prop to one side of the top door or make the door
  the portal's far side, and say which you chose.

### 10. `training` — Training Yard

- **Exits:** down.
- **Objects:** `wards` at x 800, y 470.
- **Art:** a practice hall. Prop: three wooden training posts wrapped in rope.

### 11. `ending` — Beyond the Temple

- **Exits:** up.
- **Objects:** `road` at x 800, y 420.
- **Art:** outdoors. The temple gate at the top centre, a dirt road running down
  and away, hills and sky. Same outline and flat-fill style as the Entry room's
  garden strip.

## Combat and UI art (separate from this room brief)

- **Combat backgrounds:** courtyard and cave scenes are implemented; files and
  final prompts are in [Combat artwork](combat-art.md).
- **UI and item icons:** the shared [UI atlas](ui-art.md) contains navigation,
  technique, status, potion, weapon and buckler artwork. Some techniques still
  share symbols; distinct technique icons can be a later pass.

Characters are drawn by code (stick figures with class colours), so no character
sprites are needed. Enemies use the same rig: each type's `look` in
`src/content/enemies.ts` sets its colours, held weapon, size, one accessory, and
for the Crawler and Wisp a non-human body. See every enemy with
`/?rigPreview=1&enemies=1`. Enemy sprites are not needed for now; if they come
later, they should keep these silhouettes.
