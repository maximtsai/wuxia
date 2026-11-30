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
const LOOP_FADE = 3;
const THEME_FADE = 1.2;
const DUCKED = 0.35;
const LEVEL = 0.7;

type Voice = {
  theme: Theme;
  sound: Phaser.Sound.WebAudioSound | Phaser.Sound.HTML5AudioSound;
  fade: number;
  rate: number;
};

export class Music {
  private volume: number;
  private tracks: Partial<Record<Theme, Track>> = {};
  private loaded = new Set<Theme>();
  private theme: Theme | null = null;
  private voices: Voice[] = [];
  private ducked = false;
  private destroyed = false;
  private onManifest: (
    key: string,
    type: string,
    data: Record<Theme, Track>,
  ) => void;
  private onAudioHandlers: [event: string, fn: () => void][] = [];
  private unlockHandlers: (() => void)[] = [];

  constructor(
    private scene: Phaser.Scene,
    volume: number,
  ) {
    this.volume = volume;
    const base = `${import.meta.env.BASE_URL}audio/`;
    const load = scene.load;
    this.onManifest = (
      _key: string,
      _type: string,
      data: Record<Theme, Track>,
    ) => {
      if (this.destroyed) return;
      this.tracks = data;
      for (const [theme, track] of Object.entries(data) as [Theme, Track][]) {
        const event = `filecomplete-audio-music-${theme}`;
        const onAudio = () => {
          if (this.destroyed) return;
          this.loaded.add(theme);
          if (this.theme === theme && !this.current()) this.start(theme);
        };
        this.onAudioHandlers.push([event, onAudio]);
        load.audio(`music-${theme}`, `${base}${track.file}`);
        load.once(event, onAudio);
      }
      if (!load.isLoading()) load.start();
    };
    load.json(MANIFEST, `${base}music.json`);
    load.once(`filecomplete-json-${MANIFEST}`, this.onManifest);
    if (!load.isLoading()) load.start();
    if (import.meta.env.DEV) (window as { music?: Music }).music = this;
  }

  get playing() {
    return this.voices.map((v) => ({
      theme: v.theme,
      at: Number(v.sound.seek.toFixed(1)),
      fade: Number(v.fade.toFixed(2)),
      volume: Number(v.sound.volume.toFixed(3)),
    }));
  }

  get ready() {
    return this.loaded.size > 0;
  }

  setVolume(volume: number) {
    this.volume = volume;
    this.apply();
  }

  duck(ducked: boolean) {
    if (this.ducked === ducked) return;
    this.ducked = ducked;
    this.apply();
  }

  play(theme: Theme) {
    if (this.destroyed || this.theme === theme) return;
    this.theme = theme;
    for (const voice of this.voices) voice.rate = -1 / THEME_FADE;
    this.start(theme, THEME_FADE);
  }

  update(deltaMs: number) {
    if (!this.voices.length) return;
    const dt = Math.min(deltaMs, 100) / 1000;
    let faded = false;
    let hasFinished = false;
    for (const voice of this.voices) {
      if (voice.rate !== 0) {
        voice.fade = Math.max(0, Math.min(1, voice.fade + voice.rate * dt));
        if (voice.rate > 0 && voice.fade >= 1) voice.rate = 0;
        if (voice.rate < 0 && voice.fade <= 0) hasFinished = true;
        faded = true;
      }
    }
    const current = this.current();
    const track = current && this.tracks[current.theme];
    if (current && track && current.sound.seek >= track.loopEnd - LOOP_FADE) {
      current.rate = -1 / LOOP_FADE;
      this.start(current.theme, LOOP_FADE);
      faded = true;
    }
    if (hasFinished) {
      for (let i = this.voices.length - 1; i >= 0; i--) {
        const v = this.voices[i];
        if (v.rate < 0 && v.fade <= 0) {
          v.sound.stop();
          v.sound.destroy();
          this.voices.splice(i, 1);
        }
      }
    }
    if (faded) this.apply();
  }

  destroy() {
    this.destroyed = true;
    this.scene.load.off(`filecomplete-json-${MANIFEST}`, this.onManifest);
    for (const [event, fn] of this.onAudioHandlers)
      this.scene.load.off(event, fn);
    this.onAudioHandlers.length = 0;
    for (const fn of this.unlockHandlers)
      this.scene.sound.off(Phaser.Sound.Events.UNLOCKED, fn);
    this.unlockHandlers.length = 0;
    for (const voice of this.voices) {
      voice.sound.stop();
      voice.sound.destroy();
    }
    this.voices.length = 0;
    if (import.meta.env.DEV && (window as { music?: Music }).music === this)
      delete (window as { music?: Music }).music;
  }

  private current() {
    return this.voices.find((v) => v.theme === this.theme && v.rate >= 0);
  }

  private start(theme: Theme, fadeSeconds = THEME_FADE) {
    if (!this.loaded.has(theme) || this.destroyed) return;
    const sound = this.scene.sound.add(`music-${theme}`, { volume: 0 }) as
      Phaser.Sound.WebAudioSound | Phaser.Sound.HTML5AudioSound;
    const voice: Voice = { theme, sound, fade: 0, rate: 1 / fadeSeconds };
    this.voices.push(voice);
    if (this.scene.sound.locked) {
      const onUnlock = () => {
        if (!this.destroyed && this.voices.includes(voice)) sound.play();
      };
      this.unlockHandlers.push(onUnlock);
      this.scene.sound.once(Phaser.Sound.Events.UNLOCKED, onUnlock);
    } else sound.play();
  }

  private apply() {
    const level = this.volume * LEVEL * (this.ducked ? DUCKED : 1);
    for (const voice of this.voices)
      voice.sound.setVolume(level * voice.fade * voice.fade);
  }
}
