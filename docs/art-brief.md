# Art brief: temple rooms

This is the working brief for generating the game's room art. Follow it in order.
It is written for an agent that can generate images, save files, edit one data
file, and run the game.

## Goal

Eleven temple rooms still use a plain placeholder floor. Give each one a painted
background, plus separate prop images where the room has objects, in the same
style as the two finished rooms.

**Finished references. Look at these before generating anything:**

- `public/images/rooms/entry/background.png`
- `public/images/rooms/potions/background.png`, with its props `potion-table.png`,
  `food-table.png` and `well.png`
- `references/entry-room-integrated.png` and `references/market-hud-final.png`
  show them in the running game.

## Rules

1. **Do one room, then stop.** Finish the first room in the work order completely,
   show a screenshot of it running in the game, and wait for approval before
   starting the next. Style drift is the main risk; one room catches it early.
2. **Only edit these:** image files under `public/images/rooms/`, the table in
   `src/content/roomArt.ts`, and the prompt log `docs/room-art-prompts.md`. Do not
   change `SliceScene.ts`, `world.ts`, or any other code. If a room seems to need
   a code change or a moved object, stop and say so instead.
3. **Never draw characters, text, UI, arrows or labels** into an image. The game
   draws every character, name and doorway marker itself.
4. **Keep `public/` to files the game loads.** Screenshots, previews and rejected
   attempts go in `references/`, never under `public/`: everything in `public/`
   ships to players.
5. **Record every final prompt** in `docs/room-art-prompts.md`, in the same format
   as `docs/market-art-prompts.md` (one heading per file, the full prompt below).

## Style block

Start ordinary barracks-room prompts with this text, unchanged:

> Simple MS Paint-like 2D wuxia browser game art: bold dark brown outlines, flat
> solid color fills, limited muted warm palette, basic polygon and ellipse shapes,
> slightly imperfect hand-drawn lines. Intentionally low detail, like an achievable
> amateur Flash game background. NO painterly texture, gradients, grain, realistic
> lighting, ornate detail, text, UI, or characters. Frontal slightly elevated game
> view, see tops of objects.

The ordinary rooms use a warm palette: ochre and brown wood, dark timber beams,
paper-white lattice windows, muted accent colours. The Dark Rift room is an
explicit exception: a sinister natural stone cave with charcoal/slate rock and
a glowing violet rip in space. Retain the same simple hand-drawn shapes and low
detail. Magical glow is allowed on the rift. The room below stays wooden, but its
central doorway and ascending steps become dark stone to foreshadow the cave.

## How a room is built

The scene is **1600 wide by 900 tall**. All positions below use those units.

**Background (`background.png`)**

- 16:9, exported at 1600×900 or larger, PNG, no transparency, under about 1.3 MB.
- The room fills the image edge to edge.
- Back wall across roughly the top third; open floor below it.
- Empty: no furniture that belongs to a prop, no people.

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

- [ ] Matches the two reference rooms in outline weight, flatness and palette.
- [ ] No characters, text, UI, arrows or labels in any image.
- [ ] An opening at each listed exit, at the right spot, and none elsewhere.
- [ ] Walkable floor is clear; the centre lane is clear if there is an up exit.
- [ ] Characters standing at their listed spots look placed, not floating or
      buried in furniture.
- [ ] Props have real transparency and no stray halo or shadow.
- [ ] Background under about 1.3 MB; each prop under about 1 MB.
- [ ] `tests/unit/roomArt.test.ts` passes and the room looks right in the game.
- [ ] Prompts recorded in `docs/room-art-prompts.md`.

## Rooms

Work in this order. Room ids are the folder names. "People" are drawn by the game;
"objects" are the things that want a prop. Art notes are suggestions for the
subject, not fixed designs.

### 1. `human` — Human Gateway (do this one first)

- **Exits:** right.
- **Objects:** `human-gate` at x 800, y 470.
- **Art:** the main campaign portal. A tall round stone gateway against the back
  wall, ringed with paper seals (plain paper strips, no writing). Prop: the
  gateway, `behind: true`.

### 2. `merchant` — Armoury

- **Exits:** left, up.
- **People:** Merchant at x 800, y 490.
- **Art:** weapon racks along the back wall either side of the top door, a
  parcel shelf. Keep the centre lane clear for the up exit, so any counter goes
  beside the lane, not across it.

### 3. `upstairs` — Mentor's Loft

- **Exits:** down, left.
- **People:** Mentor at x 800, y 490.
- **Art:** a quiet upper lounge: low table, floor cushions, a hanging scroll with
  no writing, a window.

### 4. `advanced` — Master Forge

- **Exits:** left, right, up.
- **People:** Forge-smith at x 800, y 490.
- **Art:** a forge room: brick furnace against the back wall off-centre, anvil,
  tool rack. Centre lane clear.

### 5. `library` — Library

- **Exits:** right.
- **People:** Archivist at x 800, y 490.
- **Art:** scroll shelves across the back wall. Prop: a low reading desk just
  below the archivist, like a market counter.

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
- **Objects:** `monster-portal` at x 800, y 470.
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
for the Venom Crawler and Lantern Wisp a non-human body. See every enemy with
`/?rigPreview=1&enemies=1`. Enemy sprites are not needed for now; if they come
later, they should keep these silhouettes.
