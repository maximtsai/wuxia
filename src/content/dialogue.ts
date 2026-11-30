import {
  betReady,
  ERRAND_FROM_SEALS,
  guardOffDuty,
  portals,
  teaPrice,
  type WorldState,
} from './world';

/**
 * What characters say. A talk is a few lines shown one per click; the last
 * line may come with choices, each of which can run a scene command (open a
 * menu, accept a job) and lead into a further talk. Keep talks short: one or
 * two lines unless a choice needs setting up. See docs/writing-style.md;
 * character speech may be warmer than interface text.
 */
export interface Talk {
  lines: readonly string[];
  /**
   * Who says each line, when the figures of one object share a talk (the two
   * Temple Guards): a key of `npcPresentation` per line, which picks the
   * portrait, and of `voices`, which gives the name. Left out, every line is
   * the speaker's own.
   */
  by?: readonly string[];
  /** Offered with the last line; without them the last click ends the talk. */
  choices?: readonly TalkChoice[];
  /** A scene command to run when the last line is clicked away. */
  effect?: TalkEffect;
}
export interface TalkChoice {
  label: string;
  /**
   * A scene command to run on choosing this. One that opens a screen
   * (`progression`) closes the talk; `errand` and `tea` leave the answer
   * showing. `gift` ends a talk: the Resting Swordsman hands over his sword.
   */
  effect?: TalkEffect;
  /** What the speaker says in answer; the talk ends here when omitted. */
  then?: Talk;
}
/**
 * Full stops, question marks and commas pause the typing by themselves
 * (ui/dialogueBox.ts). For a beat anywhere else, or a longer one, put `#`
 * straight after a word: it is never shown, and the next word comes a little
 * later still. `'One cut# then two'`, or `'Very polite.# Hits like...'`.
 */
/** Scene commands a choice may run. Add one here as quests need it. */
export type TalkEffect =
  'progression' | 'delivery' | 'errand' | 'tea' | 'gift' | 'watch';

/** What a speaker may take into account about the player. */
export interface TalkContext {
  level: number;
  /** Potion slots filled, 0 to 2. */
  potions: number;
  /** How many times this speaker has been talked to before, this session. */
  heard: number;
  gold: number;
}

const say = (...lines: string[]): Talk => ({ lines });

/**
 * The Gate Guard's lines by how many Human Gateway seals are broken, so entry
 * `n` is about stage `n + 1`. The first is a greeting and the second a
 * welcome back; from the third on he says what waits behind the next seal.
 * Each takes at most two clicks (one more just after a boss, for
 * `gateGuardReactions`). The first line may name who is there and what they
 * do. The advice is a saying about fights in general that happens to fit the
 * next one ("Never leave a healer for last"): it does not point at the
 * opponents just named ("the quick one of the two", "Herbalist first"),
 * whose names mean nothing to the player before the fight. Hints must match the enemies in `humanStages`
 * (world.ts) and their moves (enemies.ts).
 */
export const gateGuardLines: readonly Talk[] = [
  say(
    'New face. Welcome to the Human Gateway. I keep the watch here.',
    'Step through whenever you’re ready. I’ll be at my post either way.',
  ),
  say(
    'Look at that, back in one piece. I’d already started on what to tell the Keeper.',
    'Don’t get comfortable, though. The gates only get tougher from here on.',
  ),
  say(
    'An Iron Disciple is next. Slow, but blows glance off him, and he hardens further as the fight goes on.',
    'Armour that turns a blade rarely stops Qi. And a fight that gets harder is best ended early.',
  ),
  say(
    'Two this time: a brigand with a club and a cutpurse with quick knives.',
    'Against more than one, drop whoever falls fastest. Every one down is one fewer hitting you.',
  ),
  say(
    'The Captain trained every guard on this wall. He braces his shield, then sweeps the whole gate clear.',
    'A fighter who stops to brace is winding up something big. Beat him and his sabre is yours.',
  ),
  say(
    'A Diviner. Paints fire in the air, and it keeps burning after it lands.',
    'Those who fight with Qi tend to shrug it off, and tend to be frail. Steel is the answer.',
  ),
  say(
    'A brigand again, with a Herbalist patching him up whenever he’s hurt.',
    'Never leave a healer for last. Everything you do to the others gets undone.',
  ),
  say(
    'A Mercenary. Paid to finish fights, and he hits hardest at anyone already hurt.',
    'Walk in hurt and you hand the fight to whoever was waiting for it. Keep your Life up.',
  ),
  say(
    'An Assassin. First a light touch to mark you, then the cut that counts.',
    'A hit that barely hurts is often setting up one that does. Be ready for what follows.',
  ),
  say(
    'The Dancer guards the halfway seal. Every dance makes her flurries hit harder.',
    'The longer it lasts, the worse it gets. There’s an iron shield in it for you if you win.',
  ),
  say(
    'A Guardsman who raises his shield over the Marksman behind him. While that one takes aim, he’s open.',
    'Whoever needs time to get ready is weakest while getting ready. Don’t wait for them to finish.',
  ),
  say(
    'An Iron Disciple with a Herbalist behind him. Hard to dent and quick to mend.',
    'The one to worry about isn’t always the tough one in front. Often it’s whoever keeps him standing.',
  ),
  say(
    'A Monk. Very polite. His palm breaks shields, and when he goes still he’s guarding.',
    'Don’t lean on a shield to save you, and don’t waste your best hit on a guard.',
  ),
  say(
    'A Mercenary with a Hexer at his shoulder. One finishes the wounded while the other drains you.',
    'With two, decide early who you can’t afford to leave standing. Changing your mind halfway costs you.',
  ),
  say(
    'The Iron Abbot. Blades barely mark him, so you’ll want Qi.',
    'But his temple bell seals your techniques for a while. He rings it, strikes three times, then rings it again.',
  ),
  say(
    'The Duelist. One cut, then two, then three. Then he has to breathe.',
    'Anyone who attacks without pause has to rest sometime. That rest is your opening.',
  ),
  say(
    'Three at once: shield, healer and fire. They’ve drilled together.',
    'Somebody has to fall first. I know who I’d pick, but I’m only the guard.',
  ),
  say(
    'The Monk again, and a marksman who steadies his breath before he aims. That shot always lands true.',
    'Two more after this. A blow you can see coming is a blow you can prepare for.',
  ),
  say(
    'The Duelist again, with a Hexer and a Herbalist keeping him on his feet.',
    'Last gate before the Grandmaster. Never start the hard fight tired from the one before.',
  ),
  say(
    'The Grandmaster. Nine years here and I’ve never seen that seal break. They say he finds a second wind.',
    'The best have something left when they look finished. Keep something back yourself.',
  ),
  // Only heard while his errand is unfinished: once it is, he leaves this
  // post the moment the last seal breaks (`guardOffDuty`).
  say(
    'Twenty seals. I’ll be telling that one for years. The way out is below the Entry.',
    'Nothing left to guard, and here I am still. Nine years is a hard habit to break.',
  ),
];

/**
 * What the guard thinks of the player, said once before the usual hint while
 * exactly this many seals are broken: the gates just after a boss. His
 * respect grows. The second answers his "what to tell the Keeper" from the
 * first return; the third leads to "I'll be telling that one for years".
 */
export const gateGuardReactions: Readonly<Record<number, string>> = {
  5: 'You beat the Captain. He trained me, and I never once got past that shield.',
  10: 'Half the seals. I stopped working out what to tell the Keeper some time ago.',
  15: 'The Iron Abbot as well. I’ve started telling the other guards about you.',
};
/**
 * In the Mentor's Loft at last (`guardOffDuty`): thanks for both halves of
 * the errand, then the joke; asked again, an invitation.
 */
const guardVisit = say(
    'You carried my letter up and her tea down. I never thanked you properly. Thank you.',
    'Nine years at that gate, and the tea was up here all along.',
    'Don’t tell her I said that.',
  ),
  guardVisitAgain = say(
    'Have a cup with us. After twenty seals, you’ve earned the rest more than I have.',
  );
/**
 * The guard's errand (core/world.ts `errand`): once half the seals are
 * broken he asks the player to carry a letter to the Tea Lady. Declining
 * gets the usual hint, so the offer never stands between the player and it.
 */
const errandOffer = (hint: Talk): Talk => ({
  lines: [
    'You get about more than I do. Nine years, and I’ve not been past that door.',
    'There’s a lady who pours tea in the Mentor’s Loft. Would you take her a letter from me?',
  ],
  choices: [
    {
      label: 'I’ll take it',
      effect: 'errand',
      then: say(
        'It’s the ninth draft. The other eight were worse. Don’t read it.',
      ),
    },
    { label: 'Not now', then: hint },
  ],
});
const errandAnswer: Talk = {
  lines: [
    'She said yes? And that I might have asked in person. That’s fair.',
    'Here. I’ve nothing to spend it on at this gate anyway.',
  ],
  effect: 'errand',
};
const errandLetter: Talk = {
  lines: [
    'From the gate? Nine years at that post and he’s never once come up for tea.',
    'Tell him the answer is yes. And that he might have asked in person.',
  ],
  effect: 'errand',
};
/**
 * Her flask reaches the guard: the errand's last step, and free tea after.
 * He means to go up when the last seal breaks; if it already has, he goes
 * now, which is what the player sees as the talk ends.
 */
const errandFlask = (w: WorldState): Talk => ({
  lines: [
    'Tea? From her? And still warm.',
    w.cleared.human < portals.human.count
      ? 'Tell her thank you. No. I’ll tell her myself, when the last seal breaks.'
      : 'The last seal’s broken, so I’ve no excuse left. I’ll go up and thank her myself.',
  ],
  effect: 'errand',
});
/**
 * The Tea Lady: what she says by where the errand stands, then her offers. A
 * cup of tea is always on offer unless one is already drunk and waiting
 * (core/world.ts `tea`); once the guard's errand is done she also asks for a
 * flask to be taken down to him.
 */
function teaLady(w: WorldState, gold: number): Talk {
  if (w.errand === 'carrying') return errandLetter;
  const lines =
    w.errand === 'answered'
      ? ['Go on, then. He’ll be counting the floorboards by now.']
      : w.errand === 'done'
        ? [
            w.cleared.human < 20
              ? 'He says he’ll come up when the last seal breaks.'
              : 'The last seal’s broken and he’s still at that gate.',
            'Would you take him a flask of tea? He won’t leave that post for it.',
          ]
        : w.errand === 'flask'
          ? ['Is that flask still warm? Off you go, then.']
          : w.errand === 'served'
            ? [
                guardOffDuty(w)
                  ? 'He finally came up. The pot was still warm.'
                  : 'He drank it all? Good.',
                'Your cups are free here from now on.',
              ]
            : [
                'The tea’s still warm. A cup will steady you for your next fight.',
                'Nobody up here ever stops for one. The Mentor least of all.',
              ];
  const price = teaPrice(w),
    choices: TalkChoice[] = [];
  if (w.errand === 'done')
    choices.push({
      label: 'Take the flask',
      effect: 'errand',
      then: say('Mind you don’t spill it. And don’t let him say it’s too hot.'),
    });
  if (!w.tea)
    choices.push(
      gold < price
        ? {
            label: `A cup of tea · ${price} gold`,
            then: say(`A cup is ${price} gold. Come back when you have it.`),
          }
        : {
            label: price ? `A cup of tea · ${price} gold` : 'A cup of tea',
            effect: 'tea',
            then: say(
              'Drink it while it’s hot. You’ll feel it when the fighting starts.',
            ),
          },
    );
  // Nothing to offer: she has only the cup already drunk to remark on.
  if (!choices.length)
    return say(
      lines[0],
      'You’ve had your cup. It will hold until your next fight.',
    );
  return { lines, choices: [...choices, { label: 'Not now' }] };
}

/**
 * The Resting Swordsman's advice by the player's level: what a newcomer most
 * needs to hear next. Entry `n` is for level `n + 1`; the last serves every
 * level beyond it.
 *
 * His voice: burned out and disillusioned. He has watched too many novices
 * go through the gate, so the advice comes as critique and as what the last
 * one got wrong. Keep it direct: short plain sentences and everyday words,
 * nothing a school-leaver would have to read twice, no wordplay. From level
 * 5 he warms a little, because the player has made a small breakthrough: he
 * admits surprise and encourages, still without gushing. No exclamation
 * marks at any level. Each line must still point at something true of
 * the game: potions are drunk in battle and a second slot can be filled;
 * a skill point with each new level, spent from the menu; 10 Energy for each
 * gate fight, restored by food or the Keeper; the intent plaque over each
 * enemy; a second skill point every fifth level, and the Mentor's refund,
 * which costs gold.
 */
export const swordsmanLines: readonly Talk[] = [
  say(
    'Yet another novice who thinks they can best the gates.',
    'The last one died because he forgot about his potions in battle.',
  ),
  say(
    'You gained a level, so you have a skill point.',
    'The last novice never spent his, and he died weak. Spend yours on a skill.',
  ),
  say(
    'I watched a man walk into that gate too tired to lift his blade. Every fight costs Energy.',
    'The food seller would have fed him, were he not in such a hurry.',
  ),
  say(
    'If you watch closely, every enemy will give away what they will do next.',
    'Most novices never look, and the hit surprises them. Look first, then act.',
  ),
  say(
    'Level five. I did not expect that. You get a second skill point at every fifth level.',
    'If you regret a choice, the Mentor above the Armoury can redo your training for gold.',
  ),
  say(
    'You are still alive. Most novices are not by now.',
    'Keep doing what you are doing. It is working.',
  ),
];
/**
 * Once all twenty seals are broken he turns to the player, sits at ease and
 * says what he kept back: he sits because his leg was ruined behind that
 * gate. The last line is the hint that the careless novices of his warnings
 * were one novice, himself; it also squares "he died" with a man who is
 * plainly alive. Keep it a hint: he never says "it was me".
 */
const swordsmanAfter: Talk = {
    lines: [
      'Twenty seals. You did what I could not. Well done.',
      'I never stood up for you because I cannot. This leg has been bad since my own time behind that gate.',
      'The novice who forgot his potions and went in tired. I said he died in there. In a way, he did.',
      'Take my sword. I cannot use it anymore. You can.',
    ],
    // The sword that lay on his mat all along (core/world.ts `swordGift`).
    effect: 'gift',
  },
  swordsmanAfterAgain = say(
    'Go on. The sword is yours now. I will rest this leg a while longer.',
  );
/**
 * Between the level advice and the ending: one talk at ten seals and one at
 * fifteen, each heard once a visit, to give a reason to come back and to set
 * the ending up. At ten he starts to say "When I" and corrects himself; at
 * fifteen he says where "the last novice" fell, which is where his own leg
 * went. Still a hint: he never says it was him.
 */
const swordsmanTen = say(
    'You are in the second half now. Most novices do not get this far.',
    'When I... When the last novice got here, he thought the hard part was over. It was not.',
  ),
  swordsmanFifteen = say(
    'Only the last five seals are left. This is as far as the last novice got.',
    'He went into the next gate tired, and he forgot his potions. You know better than that by now.',
  );
/**
 * At level 1, asked again, he looks at what the player carries: one potion
 * slot filled, or both.
 */
const swordsmanOnePotion = say(
    'If you’re intent on staying alive, I would suggest bringing a second potion.',
  ),
  swordsmanStocked = say(
    'Your potions get refilled by the alchemists each time you finish a fight.',
    'No point hoarding them.',
  );

/**
 * The two Temple Guards share one talk, line by line: Lan in blue, who goes
 * by the book and says what the watch is for, and Hong in red, who is bored
 * and bets on everything. The keys are their entries in `npcPresentation`.
 */
const LAN = 'guards',
  HONG = 'guards#1';
/** The names lines are shown under when a talk says who speaks (`Talk.by`). */
export const voices: Readonly<Record<string, string>> = {
  [LAN]: 'Guard Lan',
  [HONG]: 'Guard Hong',
};
/** A talk between the two: each line as who says it and what. */
const duet = (...said: (readonly [who: string, words: string])[]): Talk => ({
  lines: said.map(([, words]) => words),
  by: said.map(([who]) => who),
});
/**
 * The Temple Guards (core/world.ts `watch`). Lan always has the line about
 * the Rift, so the quest never stands between the player and it. They cannot
 * leave the stairway: first the player brings them supper, then settles
 * three bets about the temple by asking whoever would know. Lan wins the
 * first and Hong the second; both lose the third, so the pot goes to the
 * player.
 */
function templeGuards(w: WorldState): Talk {
  const rift: readonly [string, string] = [
    LAN,
    w.cleared.human < portals.human.count
      ? 'Break all twenty Human Gateway seals, and we’ll open the Rift.'
      : 'The seals are broken. The stairway is open to you.',
  ];
  const later: TalkChoice = {
    label: 'Not now',
    then: duet([HONG, 'We will be here. We are always here.']),
  };
  switch (w.watch) {
    case 'none':
      return {
        ...duet(
          rift,
          [
            HONG,
            'That is all he ever says. Eleven years on this stair, and not one hot supper.',
          ],
          [LAN, 'The watch may not leave the stairway. It is the first rule.'],
          [
            HONG,
            'You are not on the watch. Would you bring us supper from the Food Seller? We will pay you back.',
          ],
        ),
        choices: [
          {
            label: 'I’ll fetch it',
            effect: 'watch',
            then: duet(
              [HONG, 'Anything hot for me.'],
              [LAN, 'Rice. Plain. As always.'],
            ),
          },
          later,
        ],
      };
    case 'hungry':
      return duet(
        [
          HONG,
          'Any sign of that supper? The Food Seller is in the Provision Hall.',
        ],
        rift,
      );
    case 'supper':
      return {
        ...duet(
          [HONG, 'Is that supper? It is! And still hot.'],
          [
            LAN,
            'Plain rice. Thank you. Here is what it cost you, and a little more.',
          ],
        ),
        effect: 'watch',
      };
    case 'fed':
      return {
        ...duet(
          [
            HONG,
            'While you are here, settle something. I say the Keeper never sleeps. He is at that bench at every hour.',
          ],
          [
            LAN,
            'Everyone sleeps. I say he sleeps like the rest of us. We have a bet on it.',
          ],
          [HONG, 'We cannot leave to find out. Would you ask him?'],
        ),
        choices: [
          {
            label: 'I’ll ask him',
            effect: 'watch',
            then: duet([
              LAN,
              'The Keeper is at the Entry. Do not tell him which of us said what.',
            ]),
          },
          later,
        ],
      };
    case 'bet1':
      return duet(
        [HONG, 'Well? Have you asked the Keeper? He is at the Entry.'],
        rift,
      );
    case 'known1':
      return {
        ...duet(
          [LAN, 'He sleeps. Every night. I told you.'],
          [HONG, 'Sitting up! That hardly counts.'],
          [LAN, 'It counts. Pay up.'],
          [HONG, 'One to you. I will win it back.'],
        ),
        effect: 'watch',
      };
    case 'even1':
      if (!betReady(w)) break;
      return {
        ...duet(
          [
            HONG,
            'Here is one. The Mentor. I say he drinks five cups of tea a day, at least.',
          ],
          [LAN, 'The Mentor drinks water. He told me so himself. I say none.'],
          [HONG, 'The Tea Lady would know. Would you ask her?'],
        ),
        choices: [
          {
            label: 'I’ll ask her',
            effect: 'watch',
            then: duet([
              LAN,
              'She is in the Mentor’s Loft, above the Armoury.',
            ]),
          },
          later,
        ],
      };
    case 'bet2':
      return duet(
        [HONG, 'Have you asked the Tea Lady? She is in the Mentor’s Loft.'],
        rift,
      );
    case 'known2':
      return {
        ...duet(
          [HONG, 'Six! I said five at least. Pay up.'],
          [LAN, 'He told me he drinks water.'],
          [HONG, 'He does. With tea leaves in it. That is one each.'],
        ),
        effect: 'watch',
      };
    case 'even2':
      if (!betReady(w)) break;
      return {
        ...duet(
          [
            LAN,
            'This one decides it. The Mentor again. I say he has never lost a bout in his life.',
          ],
          [HONG, 'Everyone loses. I say he has lost a hundred.'],
          [LAN, 'Ask him. Politely.'],
        ),
        choices: [
          {
            label: 'I’ll ask him',
            effect: 'watch',
            then: duet([HONG, 'Stand well back when you do.']),
          },
          later,
        ],
      };
    case 'bet3':
      return duet(
        [
          LAN,
          'Have you asked the Mentor? He is in his loft, above the Armoury.',
        ],
        rift,
      );
    case 'known3':
      return {
        ...duet(
          [LAN, 'Forty. Not none.'],
          [HONG, 'Not a hundred either. We both lose.'],
          [
            LAN,
            'Then the pot goes to the one who did the walking. That is fair.',
          ],
          [
            HONG,
            'Take it. These were the best days this stair has had in years.',
          ],
        ),
        effect: 'watch',
      };
    case 'settled':
      return duet(rift, [
        HONG,
        'No bets today. He will not take another. Come and talk anyway.',
      ]);
  }
  // Between bets, until more seals are broken.
  return duet(rift, [
    HONG,
    'Nothing to settle yet. Break a few more seals and come back. I will have thought of something.',
  ]);
}
/**
 * What the temple says when asked to settle one of the guards' bets
 * (`watchBets`): a first answer, once, from whoever knows.
 */
const betAnswers: Readonly<Record<string, readonly [who: string, Talk]>> = {
  bet1: [
    'keeper',
    {
      ...say(
        'Do I sleep? The guards sent you. Of course I sleep. Every night, sitting up at this bench.',
        'Someone has to hear the door. Tell them that.',
      ),
      effect: 'watch',
    },
  ],
  bet2: [
    'tea-lady',
    {
      ...say(
        'The Mentor? Six cups a day. He just never sits down to drink them.',
        'Tell those two the pot is always on, if they ever get an hour off.',
      ),
      effect: 'watch',
    },
  ],
  bet3: [
    'mentor',
    {
      ...say(
        'Whether I ever lost? I lost my first forty bouts. Every one.',
        'That is how I learned what to teach. Tell the guards to practise more and bet less.',
      ),
      effect: 'watch',
    },
  ],
};
/**
 * Who can be talked to, by the id of their object in the room
 * (`interactables` in world.ts), and what they say now, given the world and
 * what is known of the player.
 */
export const talks: Record<
  string,
  (world: WorldState, who?: Partial<TalkContext>) => Talk
> = {
  // The second and third answer the Gate Guard, who starts on "what to tell
  // the Keeper" at the first return and gives it up at ten seals.
  keeper: (w) =>
    w.cleared.human >= portals.human.count
      ? say('Twenty seals. Rest as long as you like. You have earned it.')
      : w.cleared.human >= 10
        ? say(
            'The Gate Guard has stopped telling me you won’t be back. Rest whenever you need to.',
          )
        : w.cleared.human >= 1
          ? say(
              'The Gate Guard keeps telling me you won’t be back. He’s been wrong so far.',
            )
          : say('Rest here whenever you need to. The map shows every room.'),
  mentor: () => ({
    lines: [
      'Second thoughts about your training? For a fee I can undo it, and you start over.',
    ],
    choices: [
      { label: 'Rethink my training', effect: 'progression' },
      {
        label: 'Not now',
        then: say('Come back whenever you change your mind.'),
      },
    ],
  }),
  guards: (w) => templeGuards(w),
  'gate-guard': (w) => {
    const usual =
        gateGuardLines[Math.min(w.cleared.human, gateGuardLines.length - 1)],
      reaction = gateGuardReactions[w.cleared.human],
      hint = reaction ? say(reaction, ...usual.lines) : usual;
    return w.errand === 'answered'
      ? errandAnswer
      : w.errand === 'flask'
        ? errandFlask(w)
        : w.errand === 'none' && w.cleared.human >= ERRAND_FROM_SEALS
          ? errandOffer(hint)
          : hint;
  },
  // Left before the end, he says it all again: the sword changes hands on
  // the last line.
  'swordsman-rested': (w) =>
    w.swordGiven ? swordsmanAfterAgain : swordsmanAfter,
  swordsman: (w, { level = 1, potions = 1, heard = 0 } = {}) =>
    heard === 0 && w.cleared.human >= 15
      ? swordsmanFifteen
      : heard === 0 && w.cleared.human >= 10
        ? swordsmanTen
        : // A novice hears the opening once; after that, what their belt
          // deserves.
          level <= 1 && heard > 0
          ? potions >= 2
            ? swordsmanStocked
            : swordsmanOnePotion
          : swordsmanLines[
              Math.max(
                0,
                Math.min(swordsmanLines.length, Math.floor(level)) - 1,
              )
            ],
  'tea-lady': (w, { gold = 0 } = {}) => teaLady(w, gold),
  // Off duty in the Mentor's Loft, once every seal is broken (`guardOffDuty`).
  'guard-visit': (_w, { heard = 0 } = {}) =>
    heard > 0 ? guardVisitAgain : guardVisit,
};

// Asked to settle a bet, the one who knows answers that first, once.
for (const [step, [id, answer]] of Object.entries(betAnswers)) {
  const usual = talks[id];
  talks[id] = (w, who) => (w.watch === step ? answer : usual(w, who));
}
