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

5. **End temporary effects with the encounter.** Statuses, buffs, Guard, shields,
   summons and limited technique-use counters do not carry into exploration.
   Fresh encounters and Retry prepared rebuild their own temporary state. Life,
   Qi, Energy and bottle charges persist under their normal recovery rules.

6. **Offer dependable recovery.** Only the Keeper provides full recovery of
   Life, Qi and Energy. Charge a small flat fee, waived entirely if the player
   cannot afford it; keep their remaining gold. There is no lifetime use limit,
   and nothing is charged when already full. The monk only saves progress.
   Bottle charges refill separately, for free, at the tonic station. Up to two
   reusable bottles can be equipped.

7. **Communicate the return to peace.** Lower the character's guard, briefly
   reveal the room, stop combat sounds and resume quiet ambience. Respect sound
   settings and reduced motion. Transitions and celebrations never impose an
   input delay.

8. **Use concise, practical presentation.** Explain when and why a mechanic helps
   the player, alongside its effects and costs. Avoid clever or witty copy and
   decorative punctuation. Keep art simple, readable and easy to retheme.
   E-prompt actions use ALL CAPS; the tonic station reads `REFILL POTIONS`.

Balance values remain provisional. The current full-recovery fee is 5 gold;
the fee can change without changing the affordability waiver or unlimited use.
