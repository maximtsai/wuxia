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
