import Phaser from 'phaser';

/**
 * Recorded sound effects from public/audio (made with scripts/audio, see
 * docs/tools.md). public/audio/sounds.json lists each sound's files; a sound
 * with several files plays one at random. Unknown or unloaded sounds are
 * silently skipped, so gameplay never depends on audio.
 */
export type SoundName =
  | 'ui-click'
  | 'ui-open-popup'
  | 'ui-open-menu'
  | 'ui-close'
  | 'ui-denied'
  | 'coins'
  | 'level-up'
  | 'skill-learn'
  | 'save'
  | 'step-wood'
  | 'door-slide'
  | 'potion-drink'
  | 'refill'
  | 'eat'
  | 'restore'
  | 'recover'
  | 'portal'
  // Combat
  | 'swing'
  | 'qi-cast'
  | 'hit'
  | 'hit-heavy'
  | 'qi-hit'
  | 'block'
  | MaterialBlockSound
  | 'dodge'
  | 'status'
  | 'heal'
  | 'fall'
  | 'victory'
  | 'defeat';

export type MaterialBlockSound = 'block-wood' | 'block-iron' | 'block-stone';

const MATERIAL_BLOCKS: Partial<Record<SoundName, string[]>> = {
  'block-wood': ['block-wood.wav'],
  'block-iron': ['block-iron.wav'],
  'block-stone': ['block-stone.wav'],
};

/** Played instead when a sound has no files of its own (yet). */
const FALLBACK: Partial<Record<SoundName, SoundName>> = {
  hit: 'hit-heavy',
  'hit-heavy': 'hit',
  'block-wood': 'block',
  'block-iron': 'block',
  'block-stone': 'block',
};

const MANIFEST = 'sfx-manifest';
const base = () => `${import.meta.env.BASE_URL}audio/`;

/** Queue the manifest, then every file it names, in a scene's preload. */
export function preloadSfx(scene: Phaser.Scene) {
  scene.load.json(MANIFEST, `${base()}sounds.json`);
  scene.load.once(
    `filecomplete-json-${MANIFEST}`,
    (_key: string, _type: string, data: Record<string, string[]>) => {
      for (const file of [
        ...Object.values(data),
        ...Object.values(MATERIAL_BLOCKS),
      ].flat())
        scene.load.audio(`sfx-${file}`, `${base()}${file}`);
    },
  );
}

export class Sfx {
  /** 0–1, from the sound-effects preference. */
  volume: number;
  private last = new Map<SoundName, number>();
  constructor(
    private scene: Phaser.Scene,
    volume: number,
  ) {
    this.volume = volume;
  }

  /**
   * Plays one of the sound's files. `volume` scales the preference;
   * `detune` (cents) varies repeated sounds such as footsteps. The same
   * sound is not restarted within 40 ms, so one action never doubles up.
   */
  play(name: SoundName, options: { volume?: number; detune?: number } = {}) {
    const level = this.volume * (options.volume ?? 1);
    if (level <= 0) return;
    const now = this.scene.time.now;
    if (now - (this.last.get(name) ?? -Infinity) < 40) return;
    const manifest = this.scene.cache.json.get(MANIFEST) as
      Record<string, string[]> | undefined;
    const fallback = FALLBACK[name];
    const material = MATERIAL_BLOCKS[name];
    const files = material?.some((file) =>
      this.scene.cache.audio.exists(`sfx-${file}`),
    )
      ? material
      : manifest?.[name]?.length
        ? manifest[name]
        : fallback && manifest?.[fallback];
    if (!files?.length) return;
    const key = `sfx-${files[Math.floor(Math.random() * files.length)]}`;
    if (!this.scene.cache.audio.exists(key)) return;
    this.last.set(name, now);
    // Dev builds keep a log, so sound cues can be checked without listening.
    if (import.meta.env.DEV)
      ((window as { sfxLog?: string[] }).sfxLog ??= []).push(name);
    try {
      this.scene.sound.play(key, {
        volume: level,
        detune: options.detune ?? 0,
      });
    } catch {
      /* Audio is optional. */
    }
  }
}
