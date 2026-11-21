# Stick character animation

Service NPCs use small role-specific poses from `npcPresentation.ts`: the Keeper
stands with hands behind their back, the smith holds a hammer, the archivist
reads a scroll, the Mentor gestures, sellers offer a bowl or bottle, and guards
hold staves. The monk keeps the seated pose. Held objects are simple Phaser
shapes, with the same thick limbs and round hands as the player. These looping
poses breathe gently and become still under reduced motion.

Open `/?rigPreview=1` to inspect all four palettes and the idle, ready, walk,
run, attack, hit, guard, drink, qi, and defeat animations against colored
backgrounds.

`HumanoidRig.ts` draws connected thick strokes, round joints and hands, a blank
circular head, and colored headband/sash accents using Phaser Graphics. The
spine is hips -> chest -> shoulders -> neck, so the torso can curve, breathe and
counter-rotate instead of pivoting as one rigid bar. Near and far limbs hang
from their own hip and shoulder points, offset by a few units of depth plus the
pose's `twist`; three ink values (near limbs darkest, torso a step lighter, far
limbs lightest) keep an overlapping near arm readable. No generated textures or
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
exports are the single source of truth and the unit tests assert the planted
foot sweeps exactly that far. Each gait has a target cadence (`WALK_CADENCE`
1.15 and `RUN_CADENCE` 1.5 cycles per second, about two and three steps a
second) and lengthens its stride with speed to hold it, as a person does; only
once the stride is at full reach does the cadence climb, and above
`MAX_CADENCE` the feet skate. Above `RUN_ON` (smoothed, with hysteresis down to
`RUN_OFF`) the rig switches from walk to run. Those thresholds are in unscaled
rig units (about two leg lengths a second), so drawing a character larger slows
it in those terms: at the overworld's 270 px/s and a scale of 0.93 the player
jogs at about three steps a second; the walk shows at slower speeds and in the
workshop. Setting off takes the right gait and stride at once rather than
easing into them. Turning around narrows the figure through side-on over
`TURN_TIME` instead of flipping in one frame. Room transitions do not count as
steps. The workshop plays gaits in place at `IN_PLACE_CADENCE`. Transitions
blend briefly; reduced motion holds a still mid-stride contact or standing pose
and suppresses accessory/effect motion.

`CharacterStage.ts` consumes combat events without changing combat or saves.
The renderer handles player, service NPC, enemies, and shadow ally. Each
`action-used` event arrives in the same batch as its `damage` and
`attack-avoided` events, so the stage groups them: the number of blows per
target is how many hits the skill really landed (including early stops), and
each target's flinch or block is scheduled for the moment that blow visibly
lands. A dying target falls after the last blow on its way, not before:
`defeat` staggers back off the blow and drops onto its back, one knee up and
the weapon on the ground. `hit` snaps the head and chest back and throws the
arms open; `guard` sinks behind a high block; `qi` gathers between the hands
at the belly, then rises and lifts it on a raised palm. Skills
map to motions in `actionMotions` (player skills by id, enemy intents by name,
falling back on the skill's kind); the mapping is presentation only.

`strikes.ts` holds the keyframed actions. Each blow is a cock pose snapping into
a hit pose; repeated blows follow `strikeTiming` (wind-up, interval, recovery),
so `contactTimes` and `impactTimes` say exactly when every blow lands and the
tests pin that. Melee (`attack` slash, `thrust`, `chop`) leaps to a stand-off
point short of the target (`dash`), strikes, and hops home (`retreat`); the
root travels in screen space while the contact shadow stays on the floor.
Repeated slashes alternate forehand and backhand. Ranged motions fire from
where they stand and land when the projectile arrives: `throw` spins blades,
`bolt` drives both palms out level with the shoulders to push a qi orb, `burst` slams a ground wave that reaches each target in
turn. The blade leaves a short fading trail through each blow. Arm channels
blend the short way round, so a chop from behind the head comes over the top.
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
poses, blends, blow timings, gait cadence, turns, the blade ribbon's lifetime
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
`&skin=caster` picks the class stance. The workshop buttons also include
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
