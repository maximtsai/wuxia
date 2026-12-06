// @ts-check
/**
 * English, the game's source language: every piece of player-facing text that
 * has moved out of the code, by id. Code asks for text with `t('id', values)`
 * (src/text/index.ts) and never writes English itself; another language is a
 * file like this one with the same ids (see docs/localization.md).
 *
 * `{name}` is filled from the values passed to `t`. An entry that depends on a
 * count is an object of plural forms (`one`, `other`, and whatever else the
 * language needs: `zero`, `two`, `few`, `many`), picked by `{count}`.
 * Gold amounts are written with `gold.amount`, so the coin icon finds them in
 * any language.
 *
 * Not everything is here yet: names and descriptions in the content files,
 * dialogue, menus, shops and combat still carry their English in place.
 */

/** @typedef {string | { zero?: string, one?: string, two?: string, few?: string, many?: string, other: string }} Entry */

export const en = /** @satisfies {Record<string, Entry>} */ ({
  // The language as its speakers name it, for the settings list.
  'language.name': 'English',

  // Gold: an amount in words, and the word alone (the coin icon's label).
  'gold.amount': '{n} gold',
  'gold.word': 'gold',

  // The player HUD.
  'hud.amount': '{name} {now} / {max}',
  'hud.life': 'Life',
  'hud.life.effect': 'Damage lowers Life. At zero Life, you lose the fight.',
  'hud.qi': 'Qi',
  'hud.qi.effect': 'Techniques use Qi. Basic attacks restore {qi} Qi.',
  'hud.energy': 'Energy',
  'hud.energy.effect': 'Used for fighting and training. Recovers with food.',
  'hud.level': '{name} · Level {level}',
  'hud.levelShort': 'Lv {level}',
  'hud.exp': 'EXP',
  'hud.highestLevel': 'Highest level.',
  'hud.toNextLevel': '{xp} EXP to level {level}.',
  'hud.skillsDue': {
    one: '{count} Skill Point to spend',
    other: '{count} Skill Points to spend',
  },
  'hud.openCharacter': 'Open Character. {name}, level {level}',
  'hud.openSkills': 'Open Skill tree. {name}, level {level}',
  'hud.room': 'Room: {name}',

  // Refusals: what would make a refused press work, in a few words. Gold says
  // what is left to earn; the price itself is already on the thing.
  'refuse.gold': 'Needs {gold} more',
  'refuse.energy': 'Needs {energy} Energy',

  // What a gift is called as it is handed over.
  'gift.received': 'Received',

  // Named over the player as a shield-breaking move smashes their shield.
  'combat.shieldBreak': 'Shield break',

  // A boss stage: its tag on the gate card, and the banner as it opens.
  'boss.label': 'Boss',

  // The ☰ menu and pausing.
  'menu.options': 'Options',
  'menu.optionsKey': 'Options (O)',
  'menu.menu': 'Menu',
  'menu.map': 'Map',
  'menu.journal': 'Journal',
  'menu.character': 'Character',
  'menu.equipment': 'Equipment',
  'menu.skills': 'Skill tree',
  'menu.settings': 'Settings',
  'menu.pause': 'Pause',
  'menu.paused': 'Paused',
  'menu.resume': 'Resume',

  'journal.tea': 'Tea gives you extra Life and Qi in your next gate fight.',

  // What each room object offers on its card and prompt.
  'action.rest': 'Full recovery ({gold})',
  'action.rest.free': 'Full recovery (free)',
  'action.rest.note': 'Restores Life and Qi. {gold}; free if you have less.',
  'action.dialogue': 'Talk',
  'action.shop': 'Browse potions',
  'action.food': 'Browse food',
  'action.encounters': 'Enter trials',
  'action.encounters.training': 'Train',
  'action.vendor': 'Browse equipment',
  'action.library': 'Visit archives',
  'action.fieldNotes': 'Read field notes',
  'action.save': 'Save progress',
  'action.delivery': 'Accept delivery · {gold}',
  'action.delivery.held': 'Parcel already held',
  'action.climb': 'Climb',
  // The way up, and the locked doors, until the Human Gateway is done.
  'action.climb.sealed': 'Complete Human Gateway',
  'action.close': 'Close',
  'action.pressE': 'Press E to interact with {name}',

  // The first-time walking hint.
  'walk.hint':
    'Walk with W A S D, the arrow keys, or by clicking or tapping the floor.',
  'walk.or': 'or',
  'walk.toWalk': 'to walk',

  // Saving.
  'save.inBattle': 'Return to the room before saving.',
  'save.auto': 'Autosaved.',
  'save.manual': 'Progress saved on this browser.',
  'save.failed': 'Could not save. Existing data was left untouched.',
  'save.jumpLink': 'Saving is off while a jump link is in use.',

  // The settings dialog.
  'settings.title': 'Settings',
  'settings.close': 'Close settings',
  'settings.music': 'Music',
  'settings.soundEffects': 'Sound effects',
  'settings.fastCombat': 'Fast combat',
  'settings.screenShake': 'Screen shake',
  'settings.outline': 'Character outline',
  'settings.vibration': 'Vibration',
  'settings.uiSize': 'Interface size',
  'settings.uiSize.small': 'Small',
  'settings.uiSize.normal': 'Normal',
  'settings.uiSize.large': 'Large',
  'settings.fullscreen': 'Full screen',
  'settings.language': 'Language',
});
