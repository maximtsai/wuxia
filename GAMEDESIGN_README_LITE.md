# Game design: common novice mistakes

Read this before designing a new game, or before adding a system, an unlock or a tutorial to one. It covers design
only: what makes a game fun, engaging and worth coming back to.

Most of these mistakes have one root: the designer knows the game too well to see it as a new player does, and copies
what they love about finished games, not what made those games work.

## How to use this

- Before proposing a feature, run it through "The core" and "Decisions".
- Before proposing a tutorial, tip, toast or hint line, run it through "Feedback and learning".
- When reviewing a game, sort every entry into: likely issue, fine, or can't tell without a real player. Say which
  findings come from reading code and which from play.
- Any fix follows the two "Rules for any fix" at the end.

## The core

### 1. Starting from a theme, story or world, with no verb

- Mistake: players repeat one or two actions thousands of times. If that action isn't satisfying alone in an empty
  room, no lore rescues it.
- Why common: people fall for games through their worlds and characters, and a setting is easier to describe than
  how a jump feels.
- Example: in a platformer the verb is the jump. If jumping across an empty screen isn't fun, no level design fixes
  it.
- Check: name the verb. Is doing it once, with nothing at stake, already pleasant?

### 2. Adding features in place of deepening the core

- Mistake: ten shallow systems are less interesting than one with ten consequences. Each addition dilutes attention
  and creates combinations nobody tuned.
- Why common: when a prototype feels flat, adding feels like progress; admitting the core is dull means starting over.
- Example: a tower defense game gets fishing and crafting added, when what it lacked was towers that combine.
- Check: what does each system change about the core decision? No answer means give it a purpose or cut it.

### 3. Copying a genre's surface without its reasons

- Mistake: crafting, skill trees, stamina bars and daily quests each solve a specific problem in their original game.
  Transplanted, they are chores.
- Why common: the features are visible; the problems they solve are not.
- Example: a stamina bar in a survival game makes the player plan trips. In a short puzzle game it only makes them
  wait.
- Check: what problem does this solve here? If the game doesn't have it, leave it out.

### 4. No hook

- Mistake: a player decides whether to open a game, or come back to it, from one image and one sentence. "A solid
  platformer" has no reason to exist beside the thousand others.
- Why common: the designer's reason for making it ("I love this genre") feels like a reason for others to play it.
- Example: "A racing game" describes hundreds. "A racing game where the track is drawn by the player in last place"
  describes one.
- Check: one sentence that could describe no other game.

## Decisions

### 5. Choices that aren't choices

- Mistake: if one option is always best, the player solves it once and repeats it. If options are indistinguishable
  (+2% damage or +2% speed), nothing is decided. If everything is affordable, a shop is a checklist.
- Each option of a class-based or multiple-choice pick (a character, class, faction, loadout) needs a clear identity:
  one idea a player can name, every part of it serving that idea, and nothing another option already owns. A money
  leader with a rocket strike, or two characters with the same big attack, blur into each other.
- Why common: a long upgrade list looks like depth on paper, and real trade-offs are hard to balance, so designers
  default to small safe numbers.
- Check: would two reasonable players pick differently, and would it matter later in the run, or tomorrow? Can a
  player say in a word what each option is about?

### 6. Complexity mistaken for depth

- Mistake: depth is how many interesting situations the rules produce; complexity is how many rules there are.
  Players pay for complexity up front in learning and get depth back later, if it's there.
- Why common: complexity can be written into a design document. Depth only shows up in play.
- Example: chess has a few rules and endless situations. A card game with forty keywords can still play the same way
  every match.
- Check: can a rule be removed without losing a situation players care about?

### 7. Rewarding the boring strategy

- Mistake: players optimize, even against their own enjoyment. If grinding, waiting or an automation button is most
  effective, they will use it and then find the game dull.
- Why common: the designer plays the fun way and never tries the degenerate path. A "quality of life" feature that
  feels essential is a sign that what it replaces is a chore.
- Example: if an RPG's safest way to level is fighting the same slime for an hour, players will do it and call the
  game a grind.
- Check: what is the most efficient way to play, and is it the fun one?

## Feedback and learning

### 8. Weak feedback

- Mistake: the same mechanic feels broken or great depending on whether the hit pauses, the sound lands and the
  number pops. Players read missing feedback as their input not counting.
- Why common: the designer already knows the hit registered. Feel gets treated as end polish, when it is the thing
  being tested.
- In combat, move quickly between poses and spend the time where the player needs to look. Let the windup
  hang for a moment, then snap through the release. Try that change in timing before adding another effect.
- Check: with the sound off, then with eyes half closed, can you tell the action worked?

### 9. Feedback that reads as something else

- Mistake: an effect drawn beside the thing that changed looks like a new object. A ring spreading from a stop that
  just joined a line reads as an event of its own, and a bright pulse sent along the new track reads as a projectile;
  the player looks for what it does. Put the feedback on the thing itself: its size, outline, face, color or number.
- The same goes for motion. If a hop means "delivered", a hop for "connected" says the wrong thing; if shaking means
  danger, nothing safe shakes. Give each movement one meaning and use it for nothing else.
- Why common: rings, sparks and pulses are easy to add anywhere, and their maker knows what each one stands for.
- Check: describe the effect to someone who hasn't seen the game. Would they name the thing that changed and what
  happened to it? Does any other event already use this movement?

### 10. Everything emphasized at once

- Mistake: when every object has a bright edge, a pulse or a glow at rest, none of them can say "this one". Keep the
  resting state plain and spend emphasis on what the player is holding, aiming at or must act on: a route being
  drawn outlines the points it connects, a paused map dims and lights only what still needs attention. Take it away
  once that is over.
- Why common: each object is polished alone, and looks better alone with a highlight.
- Check: in a still picture of ordinary play, does anything stand out that the player doesn't need right now? While
  they hold something, is it the clearest thing on screen?

### 11. Things that vanish or teleport

- Mistake: an object that disappears or turns up somewhere else in one frame leaves the player to work out what
  happened to it. Let it leave and arrive: it shrinks away and pops in, it flies from where it was won to where it is
  kept, and the counter for what's earned goes up as it lands (what's spent leaves its counter at once).
- Show what is still pending. If a change takes effect later, mark where it will land (a faint copy at the drop
  point); if something lingers after its support is gone, keep a trace of the support (a ghost of a removed
  bridge until the last unit has crossed it).
- Why common: state changes at once in code, and the builder already knows where the thing went.
- Check: for everything that can be removed, moved, spent or awarded, can the player's eye follow it from where it
  was to where it is, or to its end?

### 12. Silent refusals

- Mistake: when a press can't do anything (a locked door, a full inventory, the wrong tool or time of day), nothing
  happens, or a generic "can't do that" appears. Silence reads as a misclick or a bug; a generic line gives no
  reason. Either way the player presses again or gives up.
- Show the cause and cost where the player's eyes already are. In a sliding-piece puzzle, highlight the piece
  blocking the exit. Show points lost beside the attempted move or by the score if that's where the player is looking.
- Why common: the designer builds the path that works and already knows why the others fail. Refusals are many small
  cases, each easy to skip, and only show up as a whole when a stranger plays.
- Check: does every press that can do nothing answer at once, where the player is looking, with the game's one
  refusal sound and a few-word reason saying what would make it work ("Needs pickaxe", "Pantry full", "Not at
  night")? Is any fallback line answering every case the same way?

### 13. Controls that don't look or act like what they are

- Mistake: the player can't tell what can be pressed or grabbed until they try it, or something that looks pressable
  isn't. A draggable thing answers before the press: it grows or lightens slightly under the mouse, over exactly the
  area a press would catch. A "Paused" sign looks like a button, so it resumes; a notice that does nothing has no
  button shape.
- What is being dragged shows what letting go will do: it settles onto the target, points the way it will go, and
  shows red where the drop is refused or takes something away.
- Preview the action with subtle motion. A piece nudges toward where it would go on hover while its hit area stays
  fixed. Its resting shape should still show the direction.
- Why common: the builder knows every hit area by heart, and drop targets are tested by people who know them.
- Check: list everything that can be pressed or dragged. Does each one react before the press (and to the press
  itself on touch, where there is no hover)? Does anything look pressable and ignore a press?

### 14. UI that needs knowledge the player doesn't have yet

- Mistake: a display can match the system exactly and still mean nothing to someone new. Three small stars and four
  large ones may picture a meter with two thresholds perfectly, but a new player sees a row of stars.
- Use a form most players already read (a progress bar, a button that fills until it can be pressed), or one that
  explains itself where the player looks: a button or icon with a hover or tap explanation.
- Why common: the designer reads the display through the rules they wrote.
- Check: for each thing on screen, what does a new player need to know to understand it, and where would they get
  that from?

### 15. Teaching with text, up front

- Mistake: nobody retains instructions for things they don't need yet. People learn a mechanic by needing it once in
  a safe spot.
- Keep **How to Play** to the bare minimum a player needs to start. Give the goal, the first action and how to tell
  whether it will work. Leave out exhaustive mechanic lists, exact costs and timings, menu behavior and scoring
  details unless they affect that first move. Show hint costs on the Hint control and scoring details beside the
  score. Say what each key does, as in "Keyboard: Tab to select a piece. Enter to move it."
- Show one or two examples using the actual game pieces. For example, show an open exit beside a blocked one. When the
  difference is easier to feel than to see, let players try both in a small optional practice board before the real
  run.
- Teach new moves as they come up in play. Hold the clock until the first move, trace the gesture on the real objects
  and hang a few words on the thing itself ("Needs a key") only while it needs them. End the lesson once the player
  has made the move and let them replay it if they want.
- Don't caption what the screen already shows. Face-down cards need no "Tap each card to flip it". A list of orders
  with Cook buttons needs no "Choose an order to cook". A 0 × 0 score under "Select up to 5 cards" needs no "Select
  cards to see their score". Players see the picture first and skip the sentence.
  - Say each thing once. If a tutorial step, an arrow or a label on the object already says it, no hint line repeats
    it.
  - A status or hint line may stay empty. Fill it only with what the player can't see: a refusal's reason, a result,
    a count, a goal.
  - A heading's subtitle doesn't restate the heading or the list under it ("Pick a date" over a list of dates).
  - Say what a thing does, not what it doesn't. Players assume nothing happens beyond what is listed, so "Doesn't
    end your turn", "No cost", "Doesn't stack" and "No requirements" are filler. Write "Take another action", and
    leave out a cost, limit or requirement that isn't there. Keep a "not" only when it is the effect itself ("Enemies
    can't heal") or a refusal's reason (entry 12, "Not enough gold").
  - Put the detail of a rule where it's asked for. Use a tooltip on hover or tap, the result of the first use, or How
    to Play. A "Tea +35s" button with the tip "Keeps guests patient a while longer" is enough, and the first tap shows
    the result.
- Why common: a paragraph takes five minutes; a situation that teaches takes days. The curse of knowledge also hides
  how much needs teaching. A game written by describing each screen in words also tends to put the description on
  the screen. It reads as helpful in the code, where nobody sees the picture.
- Check: for each tip, could the situation force the first use, with the target placed in front of the player? Is
  the lesson gone once they have shown they know it? Cover each line of UI text: would a new player do anything
  differently without it? If not, delete it.

### 16. Unclear goals and unreadable failure

- Mistake: a player who doesn't know what to do next, or why they lost, quits. A loss they understand makes them
  retry.
- Major transitions make this worse when they land with no beat before them: the results card appears the same frame
  health hits zero, or a boss is suddenly on screen. The player misses the moment that caused it. Give each one a
  beat: a warning before it comes (a boss's roar or banner, a "Last wave" sign, a low-health pulse), or a short hit
  pause on the blow that ends the run (you hit an enemy and run out of health: the game freezes on that hit for a
  moment before the game over).
- A win needs the same run-up as a loss. A full ending goes: feel it coming (the goal's counter stirs over the last
  stretch), reach it, a beat (a countdown, the world slowing), the burst, a hold of a second or two to take it in,
  then the results. Settle the outcome the moment it is reached, so nothing can still go wrong during the show and
  leaving early loses nothing.
- Spend the time on wins: up to five or six seconds. A loss gets one short beat that shows its cause, about two
  seconds, then the retry (entry 19): a player may see it twenty times.
- Why common: to the builder, the next step and the cause of failure are always obvious.
- Check: can a first-time player say what they're trying to do and, after a failure, what caused it? Does every
  major transition (a win, a game over, a boss arriving, a new phase) get a warning or a beat first?

## Pacing and difficulty

### 17. A slow start

- Mistake: the opening is the only part every player sees, and where they leave. Holding the best mechanic for later
  (round five, or behind an intro clip and a tip screen before the first input) means most people never meet it.
- Why common: designers want to build up to things, and each intro clip, story card or tip screen seems worth a few
  seconds on its own. Together they keep the player's hands off the game.
- Check: how soon is the best thing in the game in the player's hands? In a short game, the first round should
  already show it.

### 18. Difficulty tuned to the designer

- Mistake: a game tuned against scripted test runs, a bot that never misses or the builder's own practised
  runs is tuned for a perfect player; what passes there is a wall to anyone else. The reverse also happens: so easy
  that nothing is ever tight (enemies that never threaten, prices always affordable), which removes the decisions.
- Why common: a harness or a bot is the easiest test instrument, and it never hesitates, misreads the screen or gives
  up.
- Check: tune from first-time players, not your own runs or a test harness.

### 19. Punishment that costs time, not pride

- Mistake: failing should cost redoing the hard part. Long runbacks, unskippable scenes and lost progress make
  players replay what they've already mastered.
- Give routine mistakes one meaningful cost. A blocked move in a puzzle costs points while the clock runs normally.
  Check that repeatedly trying invalid moves can't beat deliberate play under the scoring rules.
- Why common: harshness gets confused with challenge.
- Check: how many seconds from failing to being back at the hard part?

### 20. Judging the player's inputs exactly

- Mistake: a game that judges inputs literally feels broken even when it is correct. A jump pressed a frame after
  leaving the ledge, a press a moment before the action can start, a hit that grazes the edge of a sprite, a run of
  honest bad luck: each reads as "I did it and the game ignored me." Players judge by what they meant and saw, and a
  frame of screen latency or a sprite's soft outline is enough to separate the two.
- Cheat in the player's favour instead: a few frames of jump grace after a ledge (coyote time), a press remembered
  briefly until it can act (input buffering), hitboxes a little smaller than the art for what hurts the player and a
  little larger for what they collect. Where nothing is scored or paid, chance can be kind too: a drop guaranteed after
  a long dry run, an enemy whose first shot misses.
- Keep it subtle unless the design explicitly calls for visible help (an assist mode, a shown pity counter). It
  should be small enough that nobody can tell it's there: the player should feel skilled, not helped. Help that gets
  noticed stops feeling like their own success and becomes something to lean on or exploit.
- It never changes what a run scores or pays. A score means the same for every run, so the help goes into the inputs
  (a late jump still jumps), never into points, multipliers, currency rewards or the luck of a scored run.
- Why common: the designer plays with exact timing and knows where every edge is, and the code's honest geometry
  and true randomness look fair from the inside.
- Check: watch a first-time player's near misses. Does a jump they clearly meant fail? Does a hit they'd swear
  missed count against them? Does the bad luck they remember match what the odds should give?

### 21. Flat pacing

- Mistake: constant intensity is as tiring as constant calm. Without rests, peaks and the occasional new idea, the
  end is the start with bigger numbers. This holds within a single round as much as across a long game.
- Why common: content is built one piece at a time and never seen as a whole curve.
- Example: a shooter alternates a big fight with a quiet room of supplies. The quiet room makes the next fight hit
  harder.
- Check: list what changes at each step (each level, each stretch of a round, each day of a daily game). Empty steps
  are the problem; move existing content onto them before inventing more.

## Motivation

### 22. Progression as a substitute for fun

- Mistake: unlocks and levels make a good loop last longer; they don't make a bad loop good. Once the numbers stop
  going up, players notice there was nothing underneath.
- Why common: progression is cheap to build and looks good in a first playtest, because unlocking carries the first
  sessions.
- Check: with every unlock already granted, is one more round (or ten more minutes of an idle game) still enjoyable?

### 23. Padding for length

- Mistake: players remember the average quality of their time and how it ended. A tight game gets recommended; a
  padded one gets abandoned. In a short game, padding is a round that drags or a filler step between the good parts.
- Why common: more content feels like value.
- Example: a puzzle game with 200 levels where levels 40 to 120 reuse one idea. Forty levels with a new twist each
  would be remembered better.
- Check: which stretch, round or step would nobody miss?

### 24. Nothing there just for the joy of it

- Mistake: when every object and interaction must serve a system, the game feels like a product. A few small things
  that exist only because they're fun (a creature you throw into a bell rings it, a hidden tune under a bed) are what
  players remember and retell, and show someone made it on purpose.
- Why common: each is hard to justify on a task list, and cutting "unnecessary" things feels like discipline.
- Check: can a player find something that does nothing useful and makes them smile, found by poking around or
  slowing down, never announced or rewarded with progress?

### 25. Framing a rule as a penalty

- Mistake: players feel the same numbers differently depending on how they're framed, and a loss weighs about twice a
  gain of the same size. A rule that takes something away ("half XP after an hour of play") is resented; the same
  math stated as a gift ("double XP while rested") is welcomed.
- Why common: the designer thinks in balance sheets, where the two are identical.
- Check: for each cap, cost, cooldown and limit, does the player see something taken or something earned? Could it
  be said as a bonus that runs out (a daily limit shown as what's left to earn today, not as being blocked)?
- Not this rule: penalties that are part of the game stay penalties. Don't soften or reword them as bonuses:
  - A consequence of a misplay (a cost for dying to an enemy, a lost turn after a bad move) is fine when it is
    short-lived, clearly shown as the result of what the player did, and avoidable with decent play.
  - A built-in weakness (a leader's, class's or faction's weaker stats, a trait's drawback) gives it personality.
    It is fine when the player is told before choosing it.
    This rule is for limits that land on every player whatever they do, like caps, timers and rate limits.

### 26. Unlocks that count only volume

- Mistake: "100 knockouts" rewards grinding the strategy the player already uses. Unlocks for different feats (win
  with a unit they never pick, win a mode they don't usually play, beat an enemy far above their level, finish a level
  without jumping) send players into corners of the game they'd skip, and each one tells a story.
- Why common: one number is easy to track, and volume looks fair.
- Check: does each unlock ask for something different? Is at least one silly one cheap enough to find in the first
  session (petting the cat three times), telling the player the game invites play, and is at least one still a goal
  after a month?

## Process

### 27. Not watching strangers play, or explaining over their shoulder

- Mistake: every entry above is invisible from the inside. Silently watching a first-time player is the only
  reliable way to find them.
- Why common: watching someone struggle with your work is uncomfortable, and friends are polite.
- Check: has anyone who never saw the game played their first session with nobody helping? Reading the code or
  running automated tests doesn't count.

### 28. Keeping things because they were expensive or because they are yours

- Mistake: a system that doesn't serve the core doesn't help the game, and a clever one players ignore still costs
  them attention. (The small joys of entry 24 aren't systems: they ask for nothing, so nobody pays for missing one.)
- Why common: sunk cost, and the idea you're proudest of is often the one you can least judge.
- Check: if this didn't exist, would you add it today?

## Rules for any fix

1. **Readable from the screen.** A rule the player can't see is not a design fix: no hidden bonuses, and no fix that
   needs new explanatory text to work. Prefer conventions the game already has (a counter, a resource icon, a
   progress bar) over new ones. A few words on the thing itself at the moment they matter (a refusal's reason, entry
   12; a lesson's tag, entry 15) are not explanatory text: a sentence to read and remember is.
   The one thing that may go unseen is the help in entry 20 (forgiven inputs, kinder luck), which never changes a
   score.
   Put extensive optional details that don't guide a player decision in a menu or a popover that opens on hover or tap.
2. **Consistent.** The same sign means the same thing everywhere. Don't make one object an exception to a rule the
   player has already learned.

When cheap content is easy to produce, entries 2, 22 and 23 get more tempting, not less. Deciding what to leave out is
the main design skill.
