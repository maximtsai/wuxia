# Enemy roster design

Status: **Approved and implemented** (2026-11-19) for all three portals. Revive
once is built; summoning (the Shade's second shade) is deferred. It fills in `tdd.md` §4.7
(authored move sets, patterns, one readable mechanic per enemy). Before it, every
enemy was one level formula plus one of three fixed move patterns, and names were
only labels. Code: `src/content/enemies.ts` (types) and `src/core/session.ts`
(`chooseIntent`, `enemyAct`).

The roster below is original. It does not reuse the reference game's per-enemy
stats, skills or stage order (`docs/reference-sinjid.md`), in line with `tdd.md` §1.1.

## 1. Goals

- Each enemy type has **one defining mechanic** the player can read from its
  telegraphs and learn to answer.
- A new mechanic appears **alone first**, then later in combination.
- Fights differ in **what you should do**, not only in how long they take.
- Balance stays manageable: each type's numbers are written out once, and a
  stage just lists who it sends.

## 2. Stats: fixed per type, normal and elite

There is no level formula. Each type has its own fixed stats in
`src/content/data/enemies.js` (Life, Qi, Speed, damage, Physical Defense, Qi
Resistance, starting shield), in up to two versions:

- **Normal**: the rank and file, which is also what fights in groups.
- **Elite**: the same fighter with stronger numbers, for when it fights alone
  or returns later at full strength. Its name says "Elite". An elite may also
  fight differently from the normal version: an extra move, or its own order
  of moves (`elitePattern` on the type), as long as it is still recognisably
  the same fighter. A type with no elite has `elite: null`.

The practice duel and training fights have their own named one-off fighters
(`trainingFighters`, with the type whose moves they use) and lists
(`trainingFights`) in the same file.

A stage is a fixed list of enemies (`stages` in the same file), with `elite:`
in front of an id for the elite. Harder stages simply name stronger types and
elites, so rebalancing a type changes it everywhere it appears.

Tuning leans on each type's strength rather than raising everything: a quick
type gets more Speed, a heavy hitter more damage or a harder signature blow, a
tough boss more Life, a guard more defense or shield, a healer stronger mends,
and a Qi thief a bigger drain. Moves that make an enemy grow stronger over the
fight (Iron shirt, Focus, Dance, Second wind, Anger, Void blessing) grow by
enough that letting them stack is a real threat. Groups get no
automatic discount: a trio is three full fighters, so crowded stages use normal
versions.

## 3. Moves

Every type has a short **move list** (2–4 moves) and a **pattern** that picks from it.

**Move fields:** name, kind (strike, qi, guard, mend, buff, drain), power (× the
enemy's damage), hits, target (player, shadow, self, weakest ally), Qi cost, status
it applies (Burn, Silence, Weaken, Vulnerable), shield multiplier (extra damage to shields),
buff effect and stack cap, one-and-done.

**How long things last:** a status lasts 2 turns unless its source says
otherwise (`statusTurns` and `selfStatusTurns` on a move, `turns` on a
technique, which a mastery can raise). Turns count at the end of each of the
affected fighter's own turns. A buff lasts the rest of the fight unless it
has `turns`: then every stack goes when it runs out, and each use renews it.
The default length is `statusTurns` in `data/balance.js`.

**Pattern:** ordered steps the enemy cycles through, for example
`[strike, strike, heavy]`. A step may list two moves with weights (a controlled
random choice), and a move may carry a **condition** that overrides the step when
true (an ally below 50% Life, its own Life below 40%, the player shielded, the
player above 70% Qi). The next intent is always chosen and shown before the
player acts, as now.

**Parry and Anger** (added 2026-12-01): a `stance` move puts up a `parry`
status that turns aside the first physical blow and answers with a riposte
once the whole attack is over; a type's `anger` adds a damage stack for each
hit it takes, and a `spendsAnger` move uses them up.

**What the engine already supports:** single strikes, heavy strikes, Burn and
Silence bolts, self-shields, healing an ally.

**Small additions this design needs (tier B):**

1. Multi-hit enemy strikes (2–3 hits, cost paid once).
2. Enemies applying Weaken (already a player-side status).
3. Qi drain: removes some of the player's Qi.
4. Shield-focused attacks: extra damage against the player's buckler shield.
5. Persistent self-buffs that stack (+damage % or +defense per stack), and
   one-and-done moves.
6. Conditions and weighted choice in patterns, as data.

**Bigger additions, later (tier C):** reviving once at low Life, summoning an
extra enemy mid-fight. Both are listed only where noted below.

## 4. Roster

Names are one word: Marksman, Monk, Duelist. A second word only when one would
lose the meaning or clash with another name: the Iron Abbot's armour is his
whole tactic, and the Rift Keeper would clash with the Keeper at the Entry. Descriptors belong in the moves and the gate notes.

### Human Gateway — bandits and martial schools

| Type                   | Original tilt (history)         | Defining mechanic            | Moves (pattern)                                                                                                                             | Answer                                                |
| ---------------------- | ------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| **Brigand**            | baseline                        | Telegraphed uppercut         | Slash, Slash, **Uppercut** ×2.2                                                                                                             | Guard or drink before the uppercut                    |
| **Cutpurse**           | Life ×0.8, Speed +5             | Fast small cuts              | **Quick cuts** (3 hits ×0.5), Slash                                                                                                         | Burst it down first; shields soak small hits          |
| **Iron Disciple**      | Life ×1.2, Speed −3, defense +3 | Hardens over time            | Palm, **Iron shirt** (+4 defense, stacks to 4), Palm                                                                                        | Qi damage ignores its defense; kill it early          |
| **Guardsman**          | shield ×4, defense +2           | Shields its allies           | Thrust, Thrust, **Shield wall** (shield ×0.7 of his start, on his weakest ally)                                                             | Kill order: drop him, or burst the ally between walls |
| **Diviner**            | Life ×0.8, qi resistance +4     | Burns you                    | **Ink fire** (qi, Burn), Staff tap                                                                                                          | Kill fast or out-heal the burn                        |
| **Herbalist**          | Life ×0.9, damage ×0.7          | Heals the weakest ally       | **Mend** (15 Qi) when an ally is below 60%, otherwise Needle (Weaken)                                                                       | Focus it first                                        |
| **Mercenary**          | damage ×1.2                     | Finishes the wounded         | Slash, Slash, **Finishing cut** ×1.5; all +50% against a target below half Life                                                             | Stay above half Life; heal before his turn            |
| **Fencer**             | Speed +6, damage ×1.1           | Parries, then answers        | **Parry** first (until its next turn, the first physical blow is turned aside and answered with a riposte ×1.8), then **Thrust** ×1.1 twice | Qi, a guard or a drink on the parry turn              |
| **Hexer**              | qi ×1.4, qi resistance +3       | Starves your Qi              | Staff tap, **Qi leech** (drain ×1.3), **Hex** (Silence)                                                                                     | Physical attacks; Qi potions                          |
| **Monk**               | Life ×1.1, Speed +2             | Breaks shields               | **Shattering palm** (×3 vs shields), Palm, **Still water** (20 shield)                                                                      | Don't rely on the buckler; out-damage it              |
| **Marksman**           | Life ×0.7, damage ×1.1, slow    | Exposed aim, huge shot       | **Take aim** (Vulnerable to itself), **Fire** ×2.6; elite: **Steady breath** first (next attack a sure critical)                            | Hit it while it aims, or brace for the shot           |
| **Duelist**            | Speed +4, damage ×1.1           | Combo that grows, then rests | 1 hit, 2 hits, 3 hits, **Rest** (no action)                                                                                                 | Defend through the combo, punish the rest             |
| **Grandmaster** (boss) | Life ×1.3, shield ×1.5          | Second wind                  | Mixed strikes; at 40% Life, one-and-done **Second wind** (heal 30%, +35% damage)                                                            | Save burst for after the second wind                  |

**Stage plan** (teach alone, then combine; a trio near the end):

| Stage | Opponents                       | Teaches                          |
| ----: | ------------------------------- | -------------------------------- |
|     1 | Brigand                         | Reading a telegraph              |
|     2 | Cutpurse                        | Fast enemies, small hits         |
|     3 | Iron Disciple                   | Self-buffs that stack            |
|     4 | Brigand + Cutpurse              | First pair                       |
|     5 | Captain (boss)                  | Shields, then a telegraphed blow |
|     6 | Diviner                         | Burn                             |
|     7 | Brigand + Herbalist             | Kill the healer first            |
|     8 | Mercenary                       | Fighting while hurt              |
|     9 | Fencer                          | When not to attack               |
|    10 | Dancer (boss)                   | Escalation and multi-hits        |
|    11 | Guardsman + Marksman            | Punish the aim                   |
|    12 | Iron Disciple + Herbalist       | Healer protecting a tank         |
|    13 | Monk                            | Shield-breaking against you      |
|    14 | Mercenary + Hexer               | Finisher while starved of Qi     |
|    15 | Iron Abbot (boss)               | Silence behind high defense      |
|    16 | Duelist                         | Combo and rest                   |
|    17 | Guardsman + Herbalist + Diviner | First trio                       |
|    18 | Monk + Elite Marksman           | A telegraphed sure-critical shot |
|    19 | Duelist + Hexer + Herbalist     | Trio before the finale           |
|    20 | Grandmaster                     | Boss with a second phase         |

### Monster Portal — beasts and spirits (optional, levels 9–18)

| Type         | Tilt                                    | Defining mechanic                                                                                                              |
| ------------ | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| **Crawler**  | Speed +3, damage ×0.7                   | Every hit Burns; a Burning lunge every third turn                                                                              |
| **Revenant** | Life ×1.2                               | The first time it falls, it rises again at 45% Life                                                                            |
| **Wisp**     | Life ×0.7, qi resistance +6, defense −3 | **Flicker** (Qi, then Veiled: attacks miss it until its next turn), **Lantern glare**; time your blows for when it is in reach |
| **Ogre**     | Life ×1.3, Speed −4                     | Every hit it takes adds Anger (+15% damage, up to 6); every third turn a Ground smash spends it. Few heavy blows, not flurries |

| Stage | Opponents              |
| ----: | ---------------------- |
|     1 | Crawler                |
|     2 | Wisp                   |
|     3 | Revenant               |
|     4 | Ogre                   |
|     5 | Crawler + Cutpurse     |
|     6 | Revenant + Cutpurse    |
|     7 | Wisp + Guardsman       |
|     8 | Ogre + Cutpurse        |
|     9 | Revenant + Wisp        |
|    10 | Revenant + Ogre + Wisp |

### Dark Rift — final optional challenges (levels 21–25)

| Type                   | Tilt                    | Defining mechanic                                                                                     |
| ---------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------- |
| **Warden**             | shield ×2.5, defense +1 | Each shield bash rebuilds part of its shield                                                          |
| **Oracle**             | Life ×0.8, qi ×1.5      | Silence and Qi drain; blesses every ally's damage (+15%, up to 3 stacks)                              |
| **Shade**              | Speed +6                | Flurries and cuts that slip past your shield, straight to Life (summoning a second shade is deferred) |
| **Rift Keeper** (boss) | Life ×1.2, shield ×2    | Cycles the other three's signature moves                                                              |

| Stage | Opponents       |
| ----: | --------------- |
|     1 | Warden          |
|     2 | Shade + Shade   |
|     3 | Oracle + Shade  |
|     4 | Oracle + Warden |
|     5 | Rift Keeper     |

**Tuning.** Profiles were set by simulating 40–60 fights per stage with simple
play (Stab, else Attack; healer first; no potions or other skills) at one level
above the stage. Results jump at thresholds, so treat them as relative. Simple play
wins most Human stages, the Grandmaster about 1 in 15; Monster Portal stages 8–10
about 1 in 4; Dark Rift stages 1–4 about 1 in 5, and the Rift Keeper about 1 in 8.
Groups get no automatic discount (section 2): crowded stages send normal versions.

**Looks.** Each authored type has a `look` that the stick-figure rig draws:
colours, a weapon held at all times (blade, spear, staff, club, twin knives),
size, transparency for ghosts and shades, and one accessory (mask, straw hat, cap,
hood, topknot, horns, shield). The Crawler and Wisp swap the stick
figure for a crawler or a floating lantern. A look should hint at the fight: the
Guardsman and Warden carry shields, the Ogre is big and horned, the
Shade is faint and quick. `/?rigPreview=1&enemies=1` lines them all up.

## 5. Knock-on changes

- **Gate preview:** style icons come from each type's role (Brawler, Qi user,
  Mender, Guardian), and warnings come from the type: Shielded (shield > 0),
  its `traits` (Quick, Hits hard, Tough), plus **Escalates** and **Drains Qi**
  from stacking buffs and drains in its moves.
- **Telegraphs:** every move needs an intent glyph (the canvas already has blade,
  qi orb, cross and shield; buff, drain and multi-hit would be new).
- **Content data:** types and stages move into editable data next to `skills.json`,
  so tuning happens there (and later in the content editor).
- **Tests:** keep them structural (patterns are legal, conditions fire, buffs
  stack and reset on retry), not pinned to numbers.

## 6. Open questions

1. Names: keep generic labels (Brigand), or give a few of them personal names
   (a named Grandmaster boss)?
2. Should the Human Gateway roster replace the current reference-derived stage
   list entirely, as above?
3. Tier C mechanics (revive, summon): include in the first pass or defer?
4. Enemy item drops are listed in the reference but not designed here. Keep stage
   rewards as they are for now?
