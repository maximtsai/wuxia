import Phaser from 'phaser';

/**
 * Looping music from public/audio/music.json (made with
 * `npm run audio:music`, see docs/tools.md). Tracks load in the background
 * after the scene starts, so the game never waits for them. Each loop and
 * each change of theme is a crossfade; a track never plays its own ending.
 */
export type Theme = 'temple' | 'combat';

interface Track {
  file: string;
  /** Seconds; the crossfade into the opening finishes here. */
  loopEnd: number;
}

const MANIFEST = 'music-manifest';
/** Seconds of crossfade at each loop and theme change. */
const LOOP_FADE = 3;
const THEME_FADE = 1.2;
/** Share of the volume left while the game is paused. */
const DUCKED = 0.35;
/** Music sits a little under the sound effects at equal settings. */
const LEVEL = 0.7;

type Voice = {
  theme: Theme;
  sound: Phaser.Sound.WebAudioSound | Phaser.Sound.HTML5AudioSound;
  /** 0–1 fade, multiplied by the volume. */
  fade: number;
  /** Fade change per second; negative fades out and stops at 0. */
  rate: number;
};

export class Music {
  /** 0–1, from the music preference. */
  private volume: number;
  private tracks: Partial<Record<Theme, Track>> = {};
  private loaded = new Set<Theme>();
  private theme: Theme | null = null;
  private voices: Voice[] = [];
  private ducked = false;
  private destroyed = false;

  constructor(
    private scene: Phaser.Scene,
    volume: number,
  ) {
    this.volume = volume;
    const base = `${import.meta.env.BASE_URL}audio/`;
    const load = scene.load;
    load.json(MANIFEST, `${base}music.json`);
    load.once(
      `filecomplete-json-${MANIFEST}`,
      (_key: string, _type: string, data: Record<Theme, Track>) => {
        this.tracks = data;
        for (const [theme, track] of Object.entries(data) as [Theme, Track][]) {
          load.audio(`music-${theme}`, `${base}${track.file}`);
          load.once(`filecomplete-audio-music-${theme}`, () => {
            this.loaded.add(theme);
            if (this.theme === theme && !this.current()) this.start(theme);
          });
        }
      },
    );
    load.start();
    // Dev builds expose the player for checking what plays.
    if (import.meta.env.DEV) (window as { music?: Music }).music = this;
  }

  /** What is playing, for dev checks: theme, seconds in and fade. */
  get playing() {
    return this.voices.map((v) => ({
      theme: v.theme,
      at: Number(v.sound.seek.toFixed(1)),
      fade: Number(v.fade.toFixed(2)),
      volume: Number(v.sound.volume.toFixed(3)),
    }));
  }

  /** True once any track has loaded, so the procedural ambience can rest. */
  get ready() {
    return this.loaded.size > 0;
  }

  setVolume(volume: number) {
    this.volume = volume;
    this.apply();
  }

  /** Lowers the music while paused. */
  duck(ducked: boolean) {
    this.ducked = ducked;
    this.apply();
  }

  /** Crossfades to the theme; the same theme keeps playing. */
  play(theme: Theme) {
    if (this.destroyed || this.theme === theme) return;
    this.theme = theme;
    for (const voice of this.voices) voice.rate = -1 / THEME_FADE;
    this.start(theme, THEME_FADE);
  }

  /** Call every frame. */
  update(deltaMs: number) {
    const dt = Math.min(deltaMs, 100) / 1000;
    for (const voice of this.voices) {
      voice.fade = Math.max(0, Math.min(1, voice.fade + voice.rate * dt));
      if (voice.rate > 0 && voice.fade >= 1) voice.rate = 0;
    }
    // A playing track nearing its loop point hands over to a fresh copy.
    const current = this.current();
    const track = current && this.tracks[current.theme];
    if (current && track && current.sound.seek >= track.loopEnd - LOOP_FADE) {
      current.rate = -1 / LOOP_FADE;
      this.start(current.theme, LOOP_FADE);
    }
    for (const voice of this.voices.filter((v) => v.rate < 0 && v.fade <= 0))
      this.stop(voice);
    this.apply();
  }

  destroy() {
    this.destroyed = true;
    for (const voice of [...this.voices]) this.stop(voice);
  }

  /** The voice fading in or holding for the current theme. */
  private current() {
    return this.voices.find((v) => v.theme === this.theme && v.rate >= 0);
  }

  private start(theme: Theme, fadeSeconds = THEME_FADE) {
    if (!this.loaded.has(theme) || this.destroyed) return;
    const sound = this.scene.sound.add(`music-${theme}`, { volume: 0 }) as
      Phaser.Sound.WebAudioSound | Phaser.Sound.HTML5AudioSound;
    const voice: Voice = { theme, sound, fade: 0, rate: 1 / fadeSeconds };
    this.voices.push(voice);
    // Before the first tap the browser holds audio back; start once it lets go.
    if (this.scene.sound.locked)
      this.scene.sound.once(Phaser.Sound.Events.UNLOCKED, () => {
        if (this.voices.includes(voice)) sound.play();
      });
    else sound.play();
  }

  private stop(voice: Voice) {
    voice.sound.stop();
    voice.sound.destroy();
    this.voices = this.voices.filter((v) => v !== voice);
  }

  private apply() {
    const level = this.volume * LEVEL * (this.ducked ? DUCKED : 1);
    for (const voice of this.voices)
      voice.sound.setVolume(level * voice.fade * voice.fade);
  }
}
