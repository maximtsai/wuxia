# Unbuilt ability ideas

Ideas for techniques and tree nodes that are **not in the game**. None of this is
approved; it is kept so the ideas can be weighed later.

- What the game has now: `src/content/data/skills.json` and `tree.json`.
- Approved tree and combat rules: [tdd.md](tdd.md) §3.3 and §4.
- Original _Sinjid_ skills, formulas and the old-to-new naming:
  [docs/reference-sinjid.md](docs/reference-sinjid.md).

All ideas keep the combat rules in the TDD: ordinary attacks do not miss, turn order
is fixed after the opening, and Speed affects only the opening side and critical
chance.

## Support techniques

### Guard Stance (Warrior region)

- Low Qi cost; targets self; takes the turn.
- Gain a temporary shield scaling with Max Life and Physical Defence. If an enemy
  damages that shield before the user's next turn, the user's next physical
  technique gains bonus damage.
- Gives durable builds an active defensive choice and a readable
  defend-then-counter rhythm.

### Qi Ward (Qi region)

- Moderate Qi cost; targets self; takes the turn.
- Gain a temporary shield scaling with Max Qi and Qi Damage. It absorbs Qi damage
  more efficiently than physical damage.
- Mastery idea: convert a limited portion of unused shield into Qi when the ward
  expires, capped so repeated casting cannot loop forever.

### Smoke Step (Windstep region)

- Moderate Qi cost; targets self; takes the turn.
- The next direct single-target enemy hit before the user's next turn is
  **Avoided**. Area attacks, damage over time and attacks tagged Unavoidable get
  through.
- Mastery ideas: counterattack after the Avoided hit for physical damage including
  `1.00×SPD`, cleanse one harmful status on use, or empower the next Flying Blades.
- Never advances, delays or refunds a turn.

## Evolutions

Instead of separate buttons, a mastery could replace a base technique in its own
action-bar slot. The game currently has all six as separate skills.

| Base technique | Evolution     | Result                                              |
| -------------- | ------------- | --------------------------------------------------- |
| Qi Strike      | Shadow Strike | Higher-cost strike that applies 25% Weaken, 2 turns |
| Blast Fire     | Annihilate    | Higher-cost three-hit focused attack retaining Burn |
| Double Strike  | Execution     | Higher-cost four-hit finisher                       |

## Small passive nodes

| Idea         | Effect                                                                           | Why it fits                                                      |
| ------------ | -------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Light Body   | Burn, Weaken and Silence on the player last one fewer turn, minimum one.         | Status recovery alongside the Life and Qi recovery nodes.        |
| First Step   | The player's first action in each encounter gains critical chance or damage.     | Rewards opening tempo without changing turn order.               |
| Keen Eye     | Enemy intents also show an estimated damage range; small flat critical chance.   | Supports the telegraph design and helps newer players.           |
| Ready Stance | The player wins opening-Speed ties instead of the enemy.                         | A clean Speed-identity node; matters most in close early fights. |
| Flowing Cut  | Critical hits from techniques restore a little Life. The basic Attack is exempt. | Connects crit identity to sustain without touching Attack's Qi.  |

## Disciplines

One-point named passives that shape a build. Inner Strength and Energy Field are
in the game as passives; the rest are not.

| Region        | Discipline        | Effect                                                                                              |
| ------------- | ----------------- | --------------------------------------------------------------------------------------------------- |
| Warrior       | Iron Constitution | Increases Max Life and improves shields received.                                                   |
| Warrior       | Shield Breaker    | Physical techniques deal more shield damage; excess shield damage partly carries into Life damage.  |
| Qi            | Deep Meridian     | Improves Max Qi or Qi recovery without changing the basic Attack's Qi gain.                         |
| Qi            | Controlled Burn   | Burn lasts longer, but cannot be refreshed beyond its duration cap.                                 |
| Windstep      | First Blood       | Bounded critical chance against targets at full Life.                                               |
| Windstep      | Relentless Rhythm | Later hits in a multi-hit technique gain a small damage bonus.                                      |
| Windstep      | Lightfoot Steps   | Increases Speed and bounded critical chance; no effect on turn order mid-combat.                    |
| Center/hybrid | Flowing Steel     | Part of the lower of Physical Damage and Qi Damage contributes to techniques using the higher stat. |

## Vows

One-point capstones that reshape a build. The drawback is part of the node and
cannot be removed separately.

| Vow               | Benefit                                                                   | Drawback                                                                       |
| ----------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Iron Root         | Greatly improves Defence and shields.                                     | Reduces bonuses gained from Speed; base Speed still determines who acts first. |
| Last Breath       | Strengthens Avenger and other low-Life effects.                           | Reduces all healing received.                                                  |
| Empty Vessel      | Techniques become stronger as current Qi falls.                           | Gather Qi restores less Qi. Attack and potion recovery are unchanged.          |
| Form Without Form | The lower of Physical Damage and Qi Damage rises toward the higher value. | Specialized single-damage-type bonuses are less effective.                     |

## Qi Burst diminishing returns

Let `Qspent` be the Qi consumed after the activation cost. Effective Qi would be
`min(Qspent, 100) + 0.5×min(max(Qspent-100, 0), 100) + 0.25×max(Qspent-200, 0)`:
the first 100 Qi counts in full, the next 100 at half, and anything above 200 at a
quarter. It would apply against every target and show in the tooltip.
