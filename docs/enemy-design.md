# Enemy roster design

Status: **Approved and implemented** (2026-11-19) for all three portals. Revive
once is built; summoning (the Rift Shade's second shade) is deferred. It fills in `tdd.md` §4.7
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
  or returns later at full strength. Its name says "Elite". A type with no
  elite has `elite: null`.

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
fight (Iron shirt, Focus, Dance, Second wind, Enrage, Void blessing) grow by
enough that letting them stack is a real threat. Groups get no
automatic discount: a trio is three full fighters, so crowded stages use normal
versions.

## 3. Moves

Every type has a short **move list** (2–4 moves) and a **pattern** that picks from it.

**Move fields:** name, kind (strike, qi, guard, mend, buff, drain), power (× the
enemy's damage), hits, target (player, shadow, self, weakest ally), Qi cost, status
it applies (Burn, Silence, Weaken), shield multiplier (extra damage to shields),
buff effect and stack cap, one-and-done.

**Pattern:** ordered steps the enemy cycles through, for example
`[strike, strike, heavy]`. A step may list two moves with weights (a controlled
random choice), and a move may carry a **condition** that overrides the step when
true (an ally below 50% Life, its own Life below 40%, the player shielded, the
player above 70% Qi). The next intent is always chosen and shown before the
player acts, as now.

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

### Human Gateway — bandits and martial schools

| Type                    | Original tilt (history)           | Defining mechanic            | Moves (pattern)                                                                  | Answer                                       |
| ----------------------- | --------------------------------- | ---------------------------- | -------------------------------------------------------------------------------- | -------------------------------------------- |
| **Road Brigand**        | baseline                          | Telegraphed haymaker         | Slash, Slash, **Haymaker** ×2.2                                                  | Guard or drink before the haymaker           |
| **Alley Cutpurse**      | Life ×0.8, Speed +5               | Fast twin cuts               | **Twin cuts** (2 hits ×0.65), Slash                                              | Burst it down first; shields soak small hits |
| **Iron-shirt Disciple** | Life ×1.2, Speed −3, defense +3   | Hardens over time            | Palm, **Iron shirt** (+4 defense, stacks to 4), Palm                             | Qi damage ignores its defense; kill it early |
| **Spear Guard**         | shield ×4, defense +2             | Rebuilds its shield          | Thrust, Thrust, **Brace** (shield ×0.5 of start)                                 | Shield-breaking skills; burst between braces |
| **Ink Diviner**         | Life ×0.8, qi resistance +4       | Burns you                    | **Ink fire** (qi, Burn), Staff tap                                               | Kill fast or out-heal the burn               |
| **Herbalist**           | Life ×0.9, damage ×0.7            | Heals the weakest ally       | **Mend** when an ally is below 60%, otherwise Needle (Weaken)                    | Focus it first                               |
| **Sword-for-hire**      | damage ×1.2                       | Escalates                    | Slash, Slash, **Battle focus** (+15% damage, stacks, no cap)                     | Don't stall; finish it                       |
| **Silent Blade**        | Life ×0.75, Speed +6, damage ×1.1 | Marks, then executes         | **Mark** (Weaken), then **Execution cut** ×2.4 next turn                         | Guard on the cut, or kill before it lands    |
| **Hexer**               | qi ×1.4, qi resistance +3         | Starves your Qi              | **Qi leech** (drain 15 Qi), **Hex** (Silence), Staff tap                         | Physical attacks; Qi potions                 |
| **Wandering Monk**      | Life ×1.1, Speed +2               | Breaks shields               | **Shattering palm** (×3 vs shields), Palm, **Still water** (self-shield)         | Don't rely on the buckler; out-damage it     |
| **Masked Duelist**      | Speed +4, damage ×1.1             | Combo that grows, then rests | 1 hit, 2 hits, 3 hits, **Rest** (no action)                                      | Defend through the combo, punish the rest    |
| **Grandmaster** (boss)  | Life ×1.3, shield ×1.5            | Second wind                  | Mixed strikes; at 40% Life, one-and-done **Second wind** (heal 30%, +35% damage) | Save burst for after the second wind         |

**Stage plan** (teach alone, then combine; a trio near the end):

| Stage | Opponents                             | Teaches                          |
| ----: | ------------------------------------- | -------------------------------- |
|     1 | Road Brigand                          | Reading a telegraph              |
|     2 | Alley Cutpurse                        | Fast enemies, small hits         |
|     3 | Iron-shirt Disciple                   | Self-buffs that stack            |
|     4 | Road Brigand + Alley Cutpurse         | First pair                       |
|     5 | Gate Captain (boss)                   | Shields, then a telegraphed blow |
|     6 | Ink Diviner                           | Burn                             |
|     7 | Road Brigand + Herbalist              | Kill the healer first            |
|     8 | Sword-for-hire                        | Escalation punishes stalling     |
|     9 | Silent Blade                          | Mark, then a big hit             |
|    10 | Fan Dancer (boss)                     | Escalation and multi-hits        |
|    11 | Hexer                                 | Qi pressure                      |
|    12 | Iron-shirt Disciple + Herbalist       | Healer protecting a tank         |
|    13 | Wandering Monk                        | Shield-breaking against you      |
|    14 | Sword-for-hire + Hexer                | Escalation while starved of Qi   |
|    15 | Iron Abbot (boss)                     | Silence behind high defense      |
|    16 | Masked Duelist                        | Combo and rest                   |
|    17 | Spear Guard + Herbalist + Ink Diviner | First trio                       |
|    18 | Wandering Monk + Masked Duelist       | Two strong single threats        |
|    19 | Masked Duelist + Hexer + Herbalist    | Trio before the finale           |
|    20 | Grandmaster                           | Boss with a second phase         |

### Monster Portal — beasts and spirits (optional, levels 9–18)

| Type               | Tilt                                    | Defining mechanic                                                         |
| ------------------ | --------------------------------------- | ------------------------------------------------------------------------- |
| **Venom Crawler**  | Speed +3, damage ×0.7                   | Every hit Burns; a Burning lunge every third turn                         |
| **Grave Revenant** | Life ×1.2                               | The first time it falls, it rises again at 45% Life                       |
| **Lantern Wisp**   | Life ×0.7, qi resistance +6, defense −3 | Drains Qi and Silences; fragile to physical attacks                       |
| **Mountain Ogre**  | Life ×1.3, Speed −4                     | Ground smash every other turn; enrages once (+50% damage) below half Life |

| Stage | Opponents                                     |
| ----: | --------------------------------------------- |
|     1 | Venom Crawler                                 |
|     2 | Lantern Wisp                                  |
|     3 | Grave Revenant                                |
|     4 | Mountain Ogre                                 |
|     5 | Venom Crawler + Alley Cutpurse                |
|     6 | Grave Revenant + Alley Cutpurse               |
|     7 | Lantern Wisp + Spear Guard                    |
|     8 | Mountain Ogre + Alley Cutpurse                |
|     9 | Grave Revenant + Lantern Wisp                 |
|    10 | Grave Revenant + Mountain Ogre + Lantern Wisp |

### Dark Rift — final optional challenges (levels 21–25)

| Type                   | Tilt                    | Defining mechanic                                                        |
| ---------------------- | ----------------------- | ------------------------------------------------------------------------ |
| **Rift Warden**        | shield ×2.5, defense +1 | Each shield bash rebuilds part of its shield                             |
| **Void Oracle**        | Life ×0.8, qi ×1.5      | Silence and Qi drain; blesses every ally's damage (+15%, up to 3 stacks) |
| **Rift Shade**         | Speed +6                | Triple-hit flurries (summoning a second shade is deferred)               |
| **Rift Keeper** (boss) | Life ×1.2, shield ×2    | Cycles the other three's signature moves                                 |

| Stage | Opponents                 |
| ----: | ------------------------- |
|     1 | Rift Warden               |
|     2 | Rift Shade + Rift Shade   |
|     3 | Void Oracle + Rift Shade  |
|     4 | Void Oracle + Rift Warden |
|     5 | Rift Keeper               |

**Tuning.** Profiles were set by simulating 40–60 fights per stage with simple
play (Stab, else Attack; healer first; no potions or other skills) at one level
above the stage. Results jump at thresholds, so treat them as relative. Simple play
wins most Human stages, the Grandmaster about 1 in 15; Monster Portal stages 8–10
about 1 in 4; Dark Rift stages 1–4 about 1 in 5, and the Rift Keeper about 1 in 8.
Groups get no automatic discount (section 2): crowded stages send normal versions.

**Looks.** Each authored type has a `look` that the stick-figure rig draws:
colours, a weapon held at all times (blade, spear, staff, club, twin knives),
size, transparency for ghosts and shades, and one accessory (mask, straw hat, cap,
hood, topknot, horns, shield). The Venom Crawler and Lantern Wisp swap the stick
figure for a crawler or a floating lantern. A look should hint at the fight: the
Spear Guard and Rift Warden carry shields, the Ogre is big and horned, the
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

1. Names: keep generic labels (Road Brigand), or give a few of them personal names
   (a named Grandmaster boss)?
2. Should the Human Gateway roster replace the current reference-derived stage
   list entirely, as above?
3. Tier C mechanics (revive, summon): include in the first pass or defer?
4. Enemy item drops are listed in the reference but not designed here. Keep stage
   rewards as they are for now?
