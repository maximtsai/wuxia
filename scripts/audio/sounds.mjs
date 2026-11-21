// The sound effects to generate. Each prompt describes one sound; `style` is
// added to every prompt so the set sounds like one place: a wooden temple.
// Keep it positive: "no music, no voices" style wording made the model return
// near-silence. `seconds` is the requested length (at least 1; the review step
// trims the silence afterwards).
export const style = 'Close, clean game sound effect, old wooden temple.';
/** Fights happen in courtyards and caves, not the temple's rooms. */
export const combatStyle =
  'Punchy, close game sound effect for a martial-arts fight.';

export const sounds = [
  // Interface
  {
    id: 'ui-click',
    seconds: 0.5,
    prompt:
      'A soft, short click of a small lacquered wooden tile being tapped once, like pressing a wooden button.',
  },
  {
    id: 'ui-close',
    seconds: 0.5,
    prompt: 'A soft, quick flap of a thin paper sheet folding shut.',
    // Softer than the rest.
    level: -4,
  },
  {
    id: 'ui-denied',
    seconds: 0.5,
    prompt:
      'A single dull, muted knock on a locked heavy wooden door, one low thud.',
  },
  {
    id: 'coins',
    seconds: 0.8,
    prompt:
      'A few small bronze coins dropped into a cloth pouch, short metallic clinks.',
    // Starts 10 ms before the first clink, dropping the soft lead-in.
    startAtHit: 0.01,
  },
  {
    id: 'level-up',
    seconds: 2,
    prompt:
      'Two gentle chimes, like a small bronze gong tapped twice, the second a little higher, rising and warm.',
    // Softer than the rest.
    level: -4,
  },
  {
    id: 'skill-learn',
    seconds: 1,
    prompt:
      'A quick calligraphy brush stroke on paper followed by a soft, high wind chime.',
  },
  {
    id: 'save',
    seconds: 0.7,
    prompt: 'A wooden seal stamp pressed firmly onto paper, one soft thump.',
  },
  // World
  {
    id: 'step-wood',
    seconds: 0.5,
    prompt:
      'A single soft footstep of a cloth shoe on an old wooden floorboard.',
  },
  {
    id: 'door-slide',
    seconds: 0.5,
    prompt:
      'A very quick, soft swish of a light paper screen door sliding briefly along a smooth wooden track.',
    // Softer than the rest.
    level: -4,
  },
  {
    id: 'potion-drink',
    seconds: 1,
    prompt:
      'A small cork popped from a ceramic bottle followed by one quick gulp.',
  },
  {
    id: 'refill',
    seconds: 1.5,
    prompt:
      'Water poured from a ladle into a small glass bottle, a short gurgling pour.',
  },
  {
    id: 'eat',
    seconds: 0.5,
    prompt:
      'Two wooden chopsticks sliding swiftly against each other, one quick, soft wooden scrape.',
    // Softer than the rest.
    level: -3,
  },
  {
    id: 'restore',
    seconds: 2.5,
    prompt:
      'A singing bowl struck softly, a long calm resonant hum that fades out.',
  },
  {
    id: 'recover',
    seconds: 1.5,
    prompt:
      'A deep, warm, soothing healing tone with one subtle high melodic chime note on top, gentle and magical.',
  },
  {
    id: 'portal',
    seconds: 1.5,
    prompt:
      'A deep mystical whoosh as an ancient stone gateway awakens, a low hum rising.',
  },
  // Combat: generic sounds keyed to combat events, not to particular skills
  // or enemies, so balance changes do not make them obsolete.
  {
    id: 'swing',
    seconds: 0.5,
    style: combatStyle,
    prompt: 'A quick, sharp swish of a blade cutting through the air.',
    level: -3,
  },
  {
    id: 'hit',
    seconds: 0.5,
    style: combatStyle,
    // Lighter than hit-heavy, so ordinary and big blows sound different.
    prompt:
      'A quick, light punch landing on a body, a short, crisp thud with no crack.',
  },
  {
    id: 'hit-heavy',
    seconds: 0.8,
    style: combatStyle,
    prompt:
      'A heavy, crushing blow landing hard, a deep thump with a sharp crack.',
  },
  {
    id: 'qi-cast',
    seconds: 0.8,
    style: combatStyle,
    prompt:
      'A short rising whoosh of glowing energy gathering in the hands and released.',
    level: -2,
  },
  {
    id: 'qi-hit',
    seconds: 0.8,
    style: combatStyle,
    prompt:
      'A burst of mystical energy striking a target, a soft explosive whump with a shimmering edge.',
  },
  {
    id: 'block',
    seconds: 0.6,
    style: combatStyle,
    prompt:
      'A strike glancing off a shimmering energy shield, a muted ringing clang.',
  },
  {
    id: 'dodge',
    seconds: 0.5,
    style: combatStyle,
    prompt: 'A very quick, light whoosh of someone leaping aside.',
    level: -4,
  },
  {
    id: 'heal',
    seconds: 0.8,
    style: combatStyle,
    prompt:
      'A gentle, warm rising chime with a soft sparkle, brief and calm, like healing.',
    level: -3,
  },
  {
    id: 'status',
    seconds: 0.8,
    style: combatStyle,
    prompt: 'A short, dark, wavering hum as a curse takes hold.',
    level: -3,
  },
  {
    id: 'fall',
    seconds: 0.8,
    style: combatStyle,
    prompt:
      'A body slumping to the ground, a soft cloth rustle and one dull, heavy thud.',
  },
  {
    id: 'victory',
    seconds: 2,
    style: combatStyle,
    prompt:
      'Two quick taiko drum hits, then one bright ringing gong, short and triumphant.',
  },
  {
    id: 'defeat',
    seconds: 2,
    style: combatStyle,
    prompt: 'A single low, somber gong strike that fades slowly.',
    level: -2,
  },
];
