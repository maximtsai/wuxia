# Stick character animation

Service NPCs use small role-specific poses from `npcPresentation.ts`: the Keeper
stands with hands behind their back, the smith holds a hammer, the Mentor gestures, and guards hold staves; the Gate Guard's long spear stands upright with its butt on the
floor. The monk keeps the seated pose, and so does the Resting Swordsman on
the mat by the Human Gateway, his sheathed sword laid on the mat before him.
Once every seal is broken he sits at ease instead (`lounge`): one leg folded
under, the other stretched out along the floor, leaning back on one arm, and
turned toward the room (`faces` on the room object). In both poses he has a
`habit` (`npcPresentation.ts`, `setHabit`): now and then he bends to his bad
leg and runs a hand along the thigh and back (`legRub` in `outfitMotion.ts`),
on the same timer as the outfits' fidgets. The sword is gone from the mat once
he has given it away. People who wait on the player (`front`
in `npcPresentation.ts`: the Keeper, merchant, Mentor, sellers and guards)
stand facing the viewer, in the square view a turn passes through
(`setFacingViewer`), with `FRONT_ARMS` giving the poses that hold something an
arm that reads from the front; the smith, busy at his anvil, stays side-on. A forward-facing character may also wear an `outfit`
(`setOutfit`), in place of the arms, headband and sash. A `robe` goes over the
standard figure (`drawRobe`, then `drawRobeHead` over the head): a top with
wide sleeves and a long skirt in a darker shade, in one of two cuts. The
`lady` (the Tea Lady) folds her hands inside the sleeves, with hair down the
back, a braid over one shoulder and a flower in her hair. The `sage` (the
potion seller) hangs one sleeve and raises the other arm to hold up an elixir
gourd, under a scholar's cap with a pin through it, with a long beard. A
`cook` (the food seller) is drawn whole by `drawCook` in place of the standard
figure, since the build itself differs: a round belly on wide-set legs, no
neck, a stained apron and a cook's cap, one hand on the belly and a ladle held
up in the other. A third cut, `physician`, is the Keeper: a pale robe and a
head cloth, a herb satchel on a strap, and a steaming bowl of medicine held at
the chest, held out a little to someone in reach and swirled now and then.
The Meditating Monk is a `scribe`, drawn whole by `drawScribe` like the cook:
seated cross-legged facing the viewer, an open scroll across his knees, a
brush in one hand, an inkstone and spare scrolls on the floor beside him. He
writes a line every little while and lifts the brush for a visitor. A seated
pose never turns to the viewer, so the scribe is the one outfit worn in a
seated pose: it is drawn whenever its figure is held facing the viewer. The
Silk Hermit is a `mystic`, drawn whole the same way (`drawMystic`): cross-legged
with a hand on each knee, but hanging in the air, a band of silk adrift in a
ring behind his shoulders and three paper charms about him. He is never still:
he rises and sinks while his shadow shrinks and grows, and the silk, its
trailing ends and each charm drift on slow waves of their own (`mysticDrift`
in `outfitMotion.ts`). He rises a little for someone in reach. The Archivist is a `clerk`
(`drawClerk`): seated on the floor behind the Library's low reading desk in
spectacles, a spare brush through his topknot, writing on the desk's scroll.
Only what shows above the desk is drawn. His room object gives his figure a
`sortY` in front of the desk (`sortAt`), so his arms lie over it, and his robe
stops at the desk's back edge (`edge` on the outfit); its last few units are
drawn without the rim so no pale line runs along the desk. He writes a line
every little while and lifts the brush for a visitor. The two Temple Guards wear
`armour` (`drawArmour`): a plain breastplate, shoulder guards, a plated skirt, bracers and greaves, kept to a few bold shapes. They are alike but for the outfit's `band`,
which colours the headband and sash in place of the skin's cloth colour: blue
for one, red for the other. An object with several figures gives a later one
its own entry in `npcPresentation` as `id#index` (`guards#1`). Like the
watchman, each shifts his staff now and then. The
Mentor wears a fourth cut, `master`: a dark robe with both sleeves hanging,
his hands behind his back, a grey topknot and a wooden practice sword at his
hip; he nods as someone comes within reach. The Merchant is a `dealer`
(`drawDealer`): a studded jerkin and a round cap over the standard figure,
two sheathed swords crossed on his back (`drawDealerBack`, behind everything)
and a bare one stood point-down on the floor at arm's length, a hand resting
on its pommel; now and then he tips it a little and sets it straight. Like a robe, the
dealer draws his own arms in place of the rig's. The Forge-smith's `smith` is
the one outfit worn side-on, since he works at his anvil: the standard figure
drawn thicker in the chest, neck and limbs (`bulk` in `draw`), with a leather
apron down his front (`drawSmithApron`), a short beard and a sledge for the
hammer prop. His arms are the rig's own, the usual length. In the `work` pose
the far hand is held low toward the work; every few seconds the hammer comes
down three times (`hammerTaps`). The
lady reacts too, more quietly: she dips her head as
someone comes within reach and again as they leave, and left alone she now and
then shakes out her sleeves, her braid swaying with them. A `watch` (the Gate
Guard) is the lightest: the standard
figure keeps its stance, sash and spear and gains a short mantle over the
shoulders (`drawMantle`, under the arm that holds the spear) and a bamboo hat
in place of the headband (`drawWatchHat`); his spear carries a red tassel.
Every several seconds he eases the spear a few units off the floor, holds it a
moment and sets it back down (`spearLift`), the hand on it rising with it;
unlike the sellers' fidgets this plays whether or not the player is near.
Dressed characters react to the player (`setAttentive`,
set by the stage for whoever is in reach, eased over `ATTENTION_SECONDS`): the
cook's ladle arm hangs at his side until someone comes up to the stall, then
swings up and out, and the sage lifts his gourd a little higher. Left alone
they fidget every few seconds instead: the cook scratches his belly, and the
sage's moustache twitches and the tip of his beard sways. The numbers are in
`outfitMotion.ts` (`ladleArm`, `gourdHand`, `fidgetWave`, `FIDGET_PAUSE`);
reduced motion snaps the reaction and leaves the fidgets out. Sellers stand
behind stalls that hide them below the waist,
so what identifies them is on the head, chest and hands. Curved pieces are
polygons (`fillPoints`), which the rim grows like any other solid shape. An
outfit is worn only squarely facing the viewer, and none of them can walk or
fight; cloth is the one place a figure carries more colour than its accent, so
it is kept to people who stand and wait. Held objects are simple Phaser
shapes, with the same thick limbs and round hands as the player. These looping
poses breathe gently and become still under reduced motion.

## Drawing cost

Every figure is redrawn each frame, and Phaser replays a Graphics object's
commands each frame too. Its circles are expensive there: each is rebuilt from
a hundred points and triangulated again, and a line is stroked through a path.
A figure is mostly round-ended limbs, so in a three-enemy fight that was about
21 ms of script a frame, and beside a robed seller about 28 ms. The rig's ink
wrapper (`rimmed` in `HumanoidRig.ts`) therefore draws circles, ellipses and
lines as plain triangles (`disc` and `bar` in `inkShapes.ts`), on the ink
layer and on the rim alike, which the renderer batches directly. A limb is one
round-ended shape (`capsule`, through the wrapper's own `capsule` method that
`stroke` and `trace` call), a third to a half fewer triangles than a bar with a circle at
each end, and with no circle drawn twice where two limbs meet; the same
scenes then measured 4 to 9 ms across runs, with the rim a few milliseconds
of that at most (headless Chromium, five-second samples).
Rarer shapes (rounded rectangles, stroked circles, the outfits' polygons)
still go through Phaser. When adding to a figure, prefer `capsule`,
`fillCircle`, `fillEllipse`, `lineBetween` and `fillTriangle` through the
wrapper; anything
drawn on a bare Graphics object with Phaser's own circles pays the old price
every frame it is on screen.

Open `/?rigPreview=1` to inspect all four palettes and the idle, ready, walk,
run, attack, hit, guard, drink, qi, and defeat animations against colored
backgrounds.

`HumanoidRig.ts` draws connected thick strokes, round joints and hands, a blank
circular head, and colored headband/sash accents using Phaser Graphics. The
spine is hips -> chest -> shoulders -> neck, so the torso can curve, breathe and
counter-rotate instead of pivoting as one rigid bar. Near and far limbs hang
from their own hip and shoulder points, offset by a few units of depth plus the
pose's `twist`; three ink values (near limbs darkest, torso a step lighter, far
limbs lightest) keep an overlapping near arm readable. A pale rim runs round the
whole silhouette, weapon and headwear included, so the near-black ink still
reads against dark wood or a textured floor and against another fighter: every
solid shape of the figure is drawn again, a little larger and in cream, on a
layer under the ink (`rimmed` in `HumanoidRig.ts`), and the union of those shows
as one edge with no lines where limbs overlap. It is about 3 px on screen at
fight size and 2 px on small figures, turns dark for the pale hit-stop frame,
fades faster than the ink on ghosts and fading figures, and leaves out effects
(smears, multiples, glows, shots, dust). Each figure can show or drop its rim (`setOutline`; it grows out or draws in
over about a sixth of a second), and `CharacterStage` uses that to pick out who
matters: every fighter in a fight, and in a room the player plus the character
they are close enough to use (the same reach as its interaction card), so a
shopkeeper lights up as you step up to them. The `outline` preference turns it
off (`data-outline` on the document, read each frame), and `?outline=off` or
`?outline=on` in the address overrides the saved setting for one visit. No generated textures or
external rig editor are required. The old `wuxia-parts.png` is kept in
`references/character-rig/` as a reference; it is not shipped or loaded.

`poses.ts` owns animation and class palettes. `kinematics.ts` solves fixed-length
legs against foot targets. There are two player standing poses. `idle` stands at ease:
feet close, legs nearly straight (hips ride above `HIP_HEIGHT`), arms hanging.
`ready` is the fighting stance every combat motion starts from and returns to:
feet apart with the rear heel raised, knees bent ~30°, lead fist chest-high and
the rear fist guarding the body. `CharacterStage` calls `setAlert` so fighters
wait in `ready` and everyone in the overworld stands in `idle`. Folded poses the
two-bone solver cannot reach (`meditate`: seated cross-legged) set `legs` angles
directly instead.

Both gaits build each foot's path with `gaitFoot`: planted, the foot travels
backward at constant speed; lifted, it follows through behind, the heel comes
up early (the knee folds before the foot swings through), and it skims forward
to land. Each foot is placed relative to its own hip, so the two legs move
identically. The foot rolls: heel strike lands toe-up, flattens, then pivots
over the ball at toe-off, and the ankle lifts by `heelLift` so the toe tip stays
the contact point.

Walking lands the foot closer to the hips than it leaves, by just enough that
the pelvis is midway between the feet at each heel strike; both legs are then
the same length at the contact pose, so the trailing leg stays long and pushes
off instead of buckling. The pelvis is lowest at heel strike, solved so the
leading leg lands nearly straight (~8°), and highest over mid-stance (~10° of
knee). Each arm swings opposite its own leg from the shoulder, with only a
little elbow.

Running plants each foot for 32–40% of the cycle, so both are airborne twice
per cycle. The foot lands a little ahead of the hips on a soft knee and leaves
well behind them; the hips sink early in the stance and are already rising at
push-off, so the driving leg extends, and they peak in flight. The heel kicks
up behind, the knee drives through, and the elbows stay near a right angle and
pump from the shoulder.

World stride phase follows actual distance, compensated for character scale:
one cycle per `cycleDistance(stride)` (walk) or `runCycleDistance(stride)` (run)
travelled. Driving it by anything else is what makes feet skate, so those
exports are the single source of truth: the planted foot must sweep exactly
that far, which shows by eye as feet that never slide. Each gait has a target cadence (`WALK_CADENCE`
1.15 and `RUN_CADENCE` 1.5 cycles per second, about two and three steps a
second) and lengthens its stride with speed to hold it, as a person does; only
once the stride is at full reach does the cadence climb, and above
`MAX_CADENCE` the feet skate. Above `RUN_ON` (smoothed, with hysteresis down to
`RUN_OFF`) the rig switches from walk to run. Those thresholds are in unscaled
rig units (about two leg lengths a second), so drawing a character larger slows
it in those terms: at the overworld's 378 px/s and a scale of 0.93 the player
jogs at about 3.3 steps a second, a light jog with low knees and a relaxed arm
swing; the walk shows at slower speeds and in the workshop. Setting off takes the right gait and stride at once rather than
easing into them. Turning around is a pivot over `TURN_TIME`
(0.2 s): the figure turns to face the viewer (no lean or twist, hips and
shoulders spread, arms at the sides, both feet planted, headband knot behind
the head) and on round to the new side. The drawing mirrors at the midpoint,
where the pose is symmetrical, so it never visibly flips. A turn reversed
partway picks up from the same moment. Room transitions do not count as
steps. The workshop plays gaits in place at `IN_PLACE_CADENCE`. Transitions
blend briefly; reduced motion holds a still mid-stride contact or standing pose
and suppresses accessory/effect motion.

## Combat timing

For every combat animation, pick the pose the eye should remember. Get there
quickly, ease almost to a stop, then snap out of it. Keep a little motion in
the pose so the fighter still feels alive. Reserve a true freeze for impact.
Shorten the transitions to pay for the longer anticipation. Check the rhythm
at battle size and at both combat speeds before adding effects.

Borrowed Force uses the same rhythm for three different movements.

- Each projectile flows through the catch into a 160 ms windup. The elbow
  straightens briefly at the peak, then bends again as the hand accelerates
  forward. Slow motion ends at release. The shot returns at 1.5× speed.
- To redirect a melee combo into another enemy, catch the runner once and
  linger for 160 ms as their weight shifts. Snap through the push and let
  the whole combo land at its usual speed.
- When reflecting a combo back at the attacker, brush aside the early blows
  quickly. Spend 120 ms gathering for the final palm strike.

`CharacterStage.ts` consumes combat events without changing combat or saves.
The renderer handles player, service NPC, enemies, and shadow ally. Each
`action-used` event arrives in the same batch as its `damage` and
`attack-avoided` events, so the stage groups them: the number of blows per
target is how many hits the skill really landed (including early stops), and
each target's flinch or block is scheduled for the moment that blow visibly
lands. A dying target falls after the last blow on its way, not before:
`defeat` staggers back off the blow and drops onto its back, one knee up and
the weapon on the ground. `qi` gathers between the hands at the belly, then
rises and lifts it on a raised palm. Skills
map to motions in `actionMotions` (player skills by id, enemy intents by name,
falling back on the skill's kind); the mapping is presentation only.

`strikes.ts` holds the keyframed actions. Each blow is four beats, timed by
`strikeTiming`: a wind-up that is reached early and then held, still sinking a
little (`wind`); a `snap` of three or four frames into the contact pose, eased
so it is fastest as it lands; a `stop` that freezes the contact; and a `follow`
that overshoots the contact before the stance comes back over `recover`. The
wind-up and recovery are several times longer than the snap. Repeated blows are
`interval` apart, so `contactTimes` and `impactTimes` say exactly when every
blow lands. Damage, shake and sound fire on `impactTimes`, so the unit tests
check those; how a blow looks is judged by eye. Key poses are written with `pose()` as they
should look on screen (arm and blade directions, body lean) and converted to
offsets from the ready stance, so class stances still show through.

Because the snap is so short, the rig draws what happened inside it. It samples
the strike's own pose over the last `SMEAR_SECONDS` (from the motion, not from
past frames, so the result is the same at any frame rate) and, when the hand
has travelled far enough, draws a smear (the area the weapon swept, as a
crescent that is brightest at the blade; a thrust thickens into a lance) and
multiples (fainter copies of the striking arm, and of the head and torso when
the whole body lunged). Poses also carry a slight squash and stretch: `stretch`
lengthens the arms into a blow and `squash` shortens or lengthens the torso,
compressing in a wind-up or a landing and stretching in a leap. Both are a few
frames either side of the contact and return to zero. Reduced motion drops the
smears and multiples.

The moment of contact has its own effects, all drawn by the rig that takes the
blow so they need no wiring between fighters. `hit` holds the struck fighter
still for `HIT_STOP` (the same few frames the attacker holds its contact pose),
drawn pale, with an impact mark of uneven spikes where the blow landed; the
recoil follows. `guard` draws a pair of arcs where the block meets the blow.
`CharacterStage` adds a short camera shake for blows that should feel heavy: a
chop or burst that does damage, any hit of `HEAVY_HIT` or more, and the blow
that finishes an enemy. It is a few pixels for about a tenth of a second,
follows the screen-shake setting and is off under reduced motion.

`groundCues` lists when a motion meets the floor (a dash taking off and
landing, the lead foot under each blow, a chop or burst coming down, a struck
fighter's rear foot, a body falling) and the rig kicks up a few puffs of dust
there. Dust is drawn in screen space on its own graphics, so it stays where it
was raised while the figure moves on.

The headband tails and sash are damped springs on their resting places
(`CLOTH`), simulated in a frame that moves with the room: walking, a leap or a
lunge drags them back, and a stop lets them swing past before they settle.

Wind-ups carry two tells, both pose channels that end before the blow. `glint`
puts a four-point star on the weapon at the top of the heavy cut's wind-up.
`charge` streams motes of qi in toward the hands through a `bolt`, `burst` or
`qi` wind-up, faster and brighter as the release nears. Reduced motion drops
the flash, impact marks, dust and cloth drag; the tells stay, since they carry
information.

Melee (`attack` slash, `thrust`, `chop`) leaps to a stand-off point short of
the target (`dash`, which loads the legs before leaving the ground), strikes,
and hops home (`retreat`); the root travels in screen space while the contact
shadow stays on the floor. Repeated slashes alternate forehand and backhand,
each finishing where the next winds up. Ranged motions fire from where they
stand and land when the projectile arrives: `throw` spins blades, `bolt` drives
both palms out level with the shoulders to push a qi orb, `burst` drops to slam
a ground wave that reaches each target in turn. Arm channels blend the short
way round, so a blade raised behind the head comes over the top. A struck
fighter is thrown back within a couple of frames and holds the recoil before
recovering (`hit`); a block snaps up and is jolted back when the blow arrives
`GUARD_LEAD` into it (`guard`).

Projectiles are procedural shapes. At rig scale 1, thrown blades span 40 units,
Qi bolts have a 32-unit solid core with a 48-unit soft glow, and ground waves use
a 66-unit arc radius. Trails and stroke widths grow more modestly than the bodies
to keep their shapes clear. Flight speeds, ranges and landing times still come
from `strikes.ts` independently of these drawing dimensions.

Reduced motion strikes in place without the leap. NPC turns wait for the
exchange on screen to finish (`CharacterStage.busy`) before resolving, and the
player's actions wait with them. Combat resolves instantly, so the stage also
holds each fighter's displayed Life at its old value until the blow that takes
it lands (`pendingLife`); its clock advances by the same clamped step the rigs
use, so a number and its blow stay together even when frames run long.

Out of combat the scene triggers gestures: a baoquan `salute` when a
conversation opens or a delivery completes, a hand-out `purchase` for shops,
food and refills, and the Keeper's recovery sits the player into
`meditate` for a moment. Seated and standing poses blend through explicit leg
angles so the knees fold instead of snapping. Moving cancels a gesture.

Every animation and movement advances on wall-clock seconds from
`core/time.ts`, so 30 fps plays at the same speed as the design target of 60:
poses, blends, blow timings, gait cadence, turns, the smear window
and the enemy-turn delay all take their step from `frameSeconds`. Gaits are
driven by distance travelled rather than time, so they hold at any rate. Below
`MIN_FRAME_RATE` (15) a frame counts as one frame's worth of time and the world
runs in slow motion instead of leaping, which is what keeps a stalled tab from
teleporting the player past a doorway or skipping a blow. Easing uses
`approach`, which is exponential, so ten small steps land where one big step
would.

`/?rigPreview=1&sheet=<motion>` (optionally `&hits=2`, `&dash=1`, `&step=66`)
lays one motion out at eight evenly spaced moments, frozen, for reviewing key
poses; `step` replays at a coarser frame time, and every frame should match the
default. A gait (`walk`, `run`) is laid out as exactly one cycle, labelled by
cycle position; `&from=0.0625` offsets it to see the frames in between.
`&skin=caster` picks the class stance. Any other motion can be zoomed in on
with `&from=` and `&span=` in seconds (`&sheet=attack&from=0.38&span=0.21`),
which is how to see the few frames of a blow. The workshop buttons also include
hit-count and dash toggles.

`/?rigPreview=1&enemies=1` lines up every enemy type in its `look` (see
`EnemyLook` in `src/content/enemies.ts`), with buttons that play one motion on
all of them. `setLook(look)` tints the figure, keeps the named weapon in hand,
adds the accessory, and for `form: 'crawler' | 'wisp'` draws that body instead
of the skeleton; `setLook(null)` restores the plain class figure.

Weapon attacks, bottles and qi effects use simple procedural shapes. Facing mirrors the
skeleton; rear travel adds a headband knot to the same blank silhouette.

Portrait assets are in `public/images/classes/`:

- Warrior: `warrior-stick-wuxia.png`
- Cultivator: `caster-stick-wuxia.png`
- Windstep: `shadow-stick-wuxia.png`
- Wanderer: `wanderer-stick-wuxia.png`

Internal class IDs remain unchanged for save compatibility.

## Enemy looks

An enemy type's `look` (`content/enemies.ts`) gives its colours, weapon and one
head piece. Fighters are drawn side-on and animated through every blow, so
what they wear is kept to a few plain shapes hung on the moving body:

- `garb` (`rig/outfits/garb.ts`): clothes placed along the spine from hips to
  shoulders, so they pitch with a crouch or a blow. `vest`, `cloak`, `plate`
  and `robe` go over the body and under the near arm; `bands` are iron bands
  over the forearms, with prayer beads. A robe's skirt is as wide as the
  stance.
- `build: 'burly'` thickens the chest, neck and limbs.
- `shield: 'tower'` is a tall shield on the off-hand; it lies on its side when
  the bearer is down. `shield` can also name an item shield (see Shields).
- `stance` (`applyStance` in `poses/stances.ts`) is how the type stands while
  it waits: `basic`, `crouch`, `upright`, `guard` or `nervous`. Blows are
  posed on the usual ready stance, but start in the fighter's own stance and
  go back to it over each blow's recovery (`stanceShare`), so a fighter never
  passes through the plain ready stance. The hop home is posed on the stance
  itself. A `nervous` fighter walks to its target in short hurried steps
  (`approach`, `withdraw`) instead of leaping.

The Brigand, Cutpurse, Iron Disciple, Guardsman and Diviner use these. The
rig workshop's enemy line-up (`/?rigPreview=1&enemies=1`) shows every look
and plays each motion on all of them.

## Shields

A fighter's shield points are shown on the fighter, not only in the HUD.
`CharacterStage` sends each rig its shield every frame (`setShield`), counting
shield a blow has already taken in combat until that blow lands on screen.

- A carried shield is drawn while there is shield left. For the player this
  is the equipped shield item. For an enemy it is `look.shield` (an item
  shield, or `'tower'`) or `accessory: 'shield'`. Item shields
  (`rig/shields.ts`) have the shape and colours of their item art and are
  strapped across the forearm.
- A forearm shield is carried lowered in front until it is the other side's
  turn (`setGuarding`), then held up. A flinch raises it too, and a blow the
  shield takes whole is met with the `guard` motion instead of `hit`.
- Under half of the most shield it has had, the shield cracks; under a
  quarter, it splits. At zero it bursts into pieces and is gone. A `guard`
  stance whose shield has broken draws that hand back to the ribs.
- Shield on a fighter who carries none (from a guard move such as Shield wall
  or Brace) shows as a faint ring of light, which swells and fades when spent.
- In the rig workshop, an enemy type's shield is always drawn.
