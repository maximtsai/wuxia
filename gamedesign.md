# Game design

Recent rules for the combat and overworld loop. See [the TDD](tdd.md) for the
full mechanics and [writing style](docs/writing-style.md) for player-facing copy.

1. **Keep combat and peace distinct.** Combat is for tactical decisions. The
   temple is a safe, practical barracks shared with comrades, where players
   recover, change equipment and bottles, and develop their builds. Walking and
   exploration cost no Energy.
   E uses a nearby actionable object first. Otherwise, it enters a connected
   doorway within its hint range, subject to the normal unlock requirements.

2. **Collect rewards after leaving the portal.** EXP, gold, item ownership, win
   counts and stage unlocks commit together on return to the room, exactly once.
   Retries, repeated input and reloading cannot duplicate rewards.

3. **Keep useful training feedback.** Show the running EXP total and per-hit
   gains during training, but bank them until exit. Training EXP is retained on
   voluntary return, exhaustion or defeat. No leveling up or level-up recovery
   occurs during combat.

4. **Make progression clear.** Show one level-up celebration for all levels
   gained on return, with points, stat gains and restored resources. Include
   collected loot and unlocks in the same popup. Provide Continue and direct
   Skill Tree access. Without a level-up, show a dismissible reward summary.
   Each piece of equipment won (a boss's reward, the first win's blade) or
   given gets its own popup first, one at a time, with the choice to wear it.

5. **End temporary effects with the encounter.** Statuses, buffs, Guard, shields,
   summons and limited technique-use counters do not carry into exploration.
   Fresh encounters rebuild their own temporary state. Life,
   Qi, Energy and bottle charges persist under their normal recovery rules.

6. **Offer dependable recovery.** Only the Keeper provides full recovery of
   Life and Qi; Energy comes back from food, so each fight's 20-Energy entry
   is a real cost. Defeat throws you out of the gate at 1 Life and 1 Qi,
   limping until you recover. Charge a small flat fee, waived entirely if the player
   cannot afford it; keep their remaining gold. There is no lifetime use limit,
   and nothing is charged when already full. The monk only saves progress.
   All owned bottles refill for free on return from a gate fight, including defeat
   or retreat. Training never refills bottles. Up to two reusable bottles can be
   equipped; there is no refill station.

7. **Communicate the return to peace.** Lower the character's guard, briefly
   reveal the room, stop combat sounds and resume quiet ambience. Respect sound
   settings and reduced motion. Transitions and celebrations never impose an
   input delay; the one exception is a boss's entrance (rule 17).

8. **Use concise, practical presentation.** Explain when and why a mechanic helps
   the player, alongside its effects and costs. Avoid clever or witty copy and
   decorative punctuation. Keep art simple, readable and easy to retheme.
   E-prompt actions use ALL CAPS.

9. **Animate combat so every blow reads.** A fight is watched at a glance, so
   each action has to be legible before, during and after it lands. Spend the
   time on the poses either side of a blow, not on the blow itself.
   - **Anticipation.** Wind up in the opposite direction first, and further
     than feels necessary. The wind-up tells the player what is coming and how
     heavy it is, so heavier moves wind up longer.
   - **Hold the pose.** Reach the wind-up early and stay in it. A held pose
     keeps drifting a little in the same direction; a frozen one looks dead.
   - **A short strike.** The blow itself is three or four frames and is
     fastest as it lands. Never ease gently into a contact.
   - **Contact.** Freeze the contact pose for a few frames (hit-stop) so the
     eye catches the moment the blow lands. Damage shows on that frame.
   - **Follow-through.** Carry on past the contact, overshoot, then settle.
     The recovery is long and is where the weight of the move shows.
   - **Smears and multiples.** A blow that crosses the screen in three frames
     needs its path drawn: fill the arc the weapon swept and leave faint
     copies of the arm and body behind it. Use them only on the fast frames.
   - **Squash and stretch.** Compress in the wind-up and on landing, stretch
     into the blow and in the air. Keep it slight, a few frames long, and
     return to normal proportions.
   - **Clear silhouettes.** Key poses should read as a black shape: weapon and
     arms clear of the body, the line of the body pointing where the force
     goes.
   - **Arcs.** Hands, weapons and the body travel on curves. A blade raised
     behind the head comes over the top, not straight through the body.
   - **Reactions sell the hit.** Both fighters freeze on the contact frame.
     The target flashes pale with a mark where the blow landed, then is thrown
     back faster than the attacker moved and holds the recoil. A blocked blow
     still jolts the defender and shows where it was stopped.
   - **Announce the big moves.** A heavy attack shows a tell during its
     wind-up: a glint on the blade, qi streaming into the hands. The tell ends
     before the blow lands, so it reads as a warning, not decoration.
   - **Let the world answer.** Dust rises where a foot drives off, lands or
     skids, and where a weapon or body meets the floor. Cloth trails behind a
     lunge and swings past on a stop. Small secondary motion is what makes a
     figure feel like it has weight and is standing somewhere.
   - **Ration the shake.** The screen shakes only for blows that should feel
     heavy: the overhead cut, the ground slam, a big hit, the finishing blow.
     Keep it to a few pixels for a tenth of a second. Shake on every hit stops
     meaning anything.
   - **Contrast gives weight.** Tell light and heavy moves apart by timing,
     not just size: a quick slash, a slow overhead chop, a long slam.
   - **Respect the player.** Fast combat shortens everything in proportion.
     Reduced motion keeps the poses and the tells, and drops the smears,
     multiples, leaps, flashes, dust and shake. Screen shake has its own
     setting.
     See [the rig notes](docs/character-rig.md) for how these are built.

10. **Give each status one clear purpose.** A status, buff or mark does a single
    thing that fits in a short sentence, such as Burn taking 6% of max Life each
    turn, Weaken cutting damage dealt by 25%, or Silence stopping techniques
    that cost Qi. No status carries a hidden second effect: a shield only
    absorbs damage. When an idea needs two effects, it becomes two statuses or
    a draught or technique that applies both.

11. **Describe in words, not numbers.** Descriptions give the general sense of
    what something does and how the player can affect it, such as "Used for
    fighting and training. Recovers with food." for Energy. Leave numbers out
    unless the thing is about combat and exact damage or mechanics are what the
    player needs to decide.

12. **Tune difficulty from players, not the simulator.** The balance simulator
    plays like a perfect player who never hesitates, so use it to compare
    changes, never to set the final numbers: those come from watching someone
    new play their first session with nobody helping. Keep something tight at
    every stage. If every fight is safe and every price affordable, there is
    nothing left to decide, and a shop becomes a checklist.

13. **Answer every refused press with a reason.** A locked door, an item the
    player cannot afford or is too weak to wear, a full bag, too little Energy:
    each answers at once, where the player is looking, with the refusal sound
    and a few words saying what would make it work ("Needs 18 Strength",
    "Bag full"). Silence reads as a misclick, and one generic line for every
    case gives no reason.

14. **Give each choice its own identity.** Every class, seller, enemy type and
    kind of gear is one idea a player can name, with every part of it serving
    that idea and nothing another option already owns. No option is always
    best: two reasonable players should pick differently, and it should matter
    later.

15. **Let things travel instead of appearing.** Whatever is won, bought, sold
    or moved goes from where it was to where it is kept, so the eye can follow
    it: a draught flies to its slot, gear to its bag slot, gold to the purse.
    What is earned counts up as it lands; what is spent leaves at once.

16. **Spend emphasis only where action is needed.** The HUD and the room stay
    plain at rest. A glow, pulse or bright edge means "act on this", like the
    portrait glowing while points wait to be spent, and goes away once that is
    done. If everything stands out, nothing does.

17. **Give big moments a beat.** A boss arriving, the blow that ends a fight
    and a defeat each get a warning or a pause before the result, so the
    player sees what caused it. A win can take its time; a defeat gets one
    short beat that shows its cause, then play goes on.

18. **Frame limits as earned; let penalties follow mistakes.** Players feel a
    loss about twice as much as an equal gain, so a limit on ordinary play is
    stated as what is left to earn or a bonus that runs out, not as something
    blocked or taken. A penalty is fine when it is the clearly communicated
    consequence of a poor choice, like losing a fight: the player should see
    what caused it and what it costs, as defeat leaves you at 1 Life and
    walking slowly until you recover.

Two rules hold for any fix:

- **Readable from the screen.** A rule the player cannot see is not a fix: no
  hidden bonuses, and nothing that needs a new paragraph of explanation to
  work. Prefer signs the game already uses (an icon, a counter, a bar). A few
  words on the thing itself at the moment they matter, such as a refusal's
  reason, are fine; optional detail goes in a hover or tap box.
- **Consistent.** The same sign means the same thing everywhere, and no object
  is an exception to a rule the player has already learned.

Balance values remain provisional. The current full-recovery fee is 5 gold;
the fee can change without changing the affordability waiver or unlimited use.
