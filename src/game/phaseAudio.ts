import type { Preferences } from '../platform/preferences';

type Phase = 'quiet' | 'peace' | 'combat';

/** Quiet procedural ambience and wood-like cues; no remote audio or autoplay. */
export class PhaseAudio {
  private context: AudioContext | null = null;
  private noise: AudioBuffer | null = null;
  private phase: Phase = 'quiet';
  private ambient: {
    source: AudioBufferSourceNode;
    filter: BiquadFilterNode;
    gain: GainNode;
  } | null = null;
  private voices = new Map<AudioScheduledSourceNode, AudioNode[]>();
  private pulse: number | undefined;
  private disposed = false;
  /** Set once recorded music plays; the noise bed and pulses then rest. */
  private rested = false;

  constructor(private preferences: Preferences) {}

  get enabled() {
    return this.preferences.music > 0 || this.preferences.soundEffects > 0;
  }

  /** Call from an actual pointer/key gesture. Unsupported audio stays silent. */
  unlock() {
    if (this.disposed || !this.enabled || typeof AudioContext === 'undefined')
      return;
    try {
      this.context ??= new AudioContext();
      void this.context
        .resume()
        .then(() => this.startAmbient())
        .catch(() => {});
    } catch {
      /* Audio is optional; gameplay must remain available. */
    }
  }

  setPreferences(preferences: Preferences) {
    this.preferences = preferences;
    this.stopAll();
    this.startAmbient();
  }

  /** Hands the background over to recorded music (see music.ts). */
  rest() {
    if (this.rested) return;
    this.rested = true;
    this.stopAll();
  }

  setPhase(phase: Phase) {
    if (this.phase === phase || this.disposed) return;
    this.phase = phase;
    this.stopAll();
    this.startAmbient();
  }

  private noiseBuffer() {
    const ctx = this.context!;
    if (!this.noise) {
      this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    return this.noise;
  }

  private startAmbient() {
    const ctx = this.context;
    if (
      !ctx ||
      ctx.state !== 'running' ||
      this.phase === 'quiet' ||
      this.ambient ||
      this.disposed ||
      this.rested ||
      this.preferences.music === 0
    )
      return;
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    source.buffer = this.noiseBuffer();
    source.loop = true;
    filter.type = 'lowpass';
    filter.frequency.value = this.phase === 'peace' ? 650 : 170;
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(
      this.preferences.music * 0.012,
      ctx.currentTime + 0.4,
    );
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
    this.ambient = { source, filter, gain };
    const combat = this.phase === 'combat';
    this.pulse = window.setInterval(
      () => {
        this.tone(
          combat ? 70 : 420,
          combat ? 0.12 : 0.055,
          this.preferences.music * (combat ? 0.024 : 0.006),
        );
      },
      combat ? 1500 : 6500,
    );
  }

  private track(source: AudioScheduledSourceNode, nodes: AudioNode[]) {
    this.voices.set(source, nodes);
    source.onended = () => {
      source.disconnect();
      nodes.forEach((n) => n.disconnect());
      this.voices.delete(source);
    };
  }

  private tone(frequency: number, duration: number, volume: number, delay = 0) {
    const ctx = this.context;
    if (
      !ctx ||
      ctx.state !== 'running' ||
      volume <= 0 ||
      this.phase === 'quiet' ||
      this.disposed
    )
      return;
    const source = ctx.createOscillator(),
      gain = ctx.createGain(),
      at = ctx.currentTime + delay;
    source.type = 'triangle';
    source.frequency.setValueAtTime(frequency, at);
    source.frequency.exponentialRampToValueAtTime(
      frequency * 0.7,
      at + duration,
    );
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    source.connect(gain).connect(ctx.destination);
    this.track(source, [gain]);
    source.start(at);
    source.stop(at + duration + 0.02);
  }

  /** A sound-effect voice can start: audio is unlocked and effects are on. */
  private effects() {
    const ctx = this.context;
    return ctx &&
      ctx.state === 'running' &&
      !this.disposed &&
      this.preferences.soundEffects > 0
      ? ctx
      : null;
  }

  /** A thin rising breath, then a much shorter, descending rush at launch. */
  speedStrike(cue: 'speed-rise' | 'speed-cut', seconds: number) {
    const ctx = this.effects();
    if (!ctx || seconds <= 0) return;
    const rising = cue === 'speed-rise';
    const source = ctx.createBufferSource();
    const band = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const at = ctx.currentTime;
    const peak = this.preferences.soundEffects * (rising ? 0.13 : 0.48);
    source.buffer = this.noiseBuffer();
    band.type = 'bandpass';
    band.Q.value = rising ? 5 : 0.9;
    band.frequency.setValueAtTime(rising ? 260 : 5400, at);
    band.frequency.exponentialRampToValueAtTime(
      rising ? 1800 : 320,
      at + seconds,
    );
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(
      peak,
      at + seconds * (rising ? 0.87 : 0.09),
    );
    gain.gain.linearRampToValueAtTime(0, at + seconds);
    source.connect(band).connect(gain).connect(ctx.destination);
    this.track(source, [band, gain]);
    source.start(at, Math.random());
    source.stop(at + seconds);
  }

  /**
   * A brush drawn across paper for `seconds`: hissing noise that swells with
   * the sweep and turns thin and scratchy as the bristles dry. `weight`
   * (about 0.5 to 1) is how broad the stroke is.
   */
  brush(seconds: number, weight = 1) {
    const ctx = this.effects();
    if (!ctx) return;
    const source = ctx.createBufferSource(),
      band = ctx.createBiquadFilter(),
      gain = ctx.createGain(),
      at = ctx.currentTime,
      peak = this.preferences.soundEffects * 0.07 * weight;
    source.buffer = this.noiseBuffer();
    band.type = 'bandpass';
    band.Q.value = 0.8;
    band.frequency.setValueAtTime(520 + 260 * (1 - weight), at);
    band.frequency.exponentialRampToValueAtTime(3200, at + seconds);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(peak, at + seconds * 0.4);
    gain.gain.linearRampToValueAtTime(peak * 0.45, at + seconds * 0.8);
    gain.gain.linearRampToValueAtTime(0.0001, at + seconds + 0.12);
    source.connect(band).connect(gain).connect(ctx.destination);
    this.track(source, [band, gain]);
    source.start(at, Math.random());
    source.stop(at + seconds + 0.15);
  }

  /** A seal pressed onto paper: a soft, low knock with a papery tick. */
  stamp() {
    const ctx = this.effects();
    if (!ctx) return;
    const at = ctx.currentTime,
      volume = this.preferences.soundEffects * 0.16,
      knock = ctx.createOscillator(),
      body = ctx.createGain(),
      tick = ctx.createBufferSource(),
      muffle = ctx.createBiquadFilter(),
      paper = ctx.createGain();
    knock.frequency.setValueAtTime(170, at);
    knock.frequency.exponentialRampToValueAtTime(62, at + 0.14);
    body.gain.setValueAtTime(volume, at);
    body.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
    knock.connect(body).connect(ctx.destination);
    this.track(knock, [body]);
    knock.start(at);
    knock.stop(at + 0.22);
    tick.buffer = this.noiseBuffer();
    muffle.type = 'lowpass';
    muffle.frequency.value = 1100;
    paper.gain.setValueAtTime(volume * 0.5, at);
    paper.gain.exponentialRampToValueAtTime(0.0001, at + 0.06);
    tick.connect(muffle).connect(paper).connect(ctx.destination);
    this.track(tick, [muffle, paper]);
    tick.start(at, Math.random());
    tick.stop(at + 0.08);
  }

  returnCue(victory: boolean) {
    if (this.phase !== 'peace') return;
    const volume = this.preferences.soundEffects * 0.035;
    this.tone(victory ? 392 : 294, 0.13, volume);
    this.tone(victory ? 523 : 392, 0.17, volume * 0.7, 0.13);
  }

  private stopAll() {
    window.clearInterval(this.pulse);
    this.pulse = undefined;
    if (this.ambient) {
      this.ambient.source.stop();
      this.ambient.source.disconnect();
      this.ambient.filter.disconnect();
      this.ambient.gain.disconnect();
      this.ambient = null;
    }
    for (const [source, nodes] of this.voices) {
      source.onended = null;
      source.stop();
      source.disconnect();
      nodes.forEach((n) => n.disconnect());
    }
    this.voices.clear();
  }

  destroy() {
    this.disposed = true;
    this.stopAll();
    void this.context?.close().catch(() => {});
    this.context = null;
    this.noise = null;
  }
}
