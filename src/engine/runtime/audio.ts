import { readStorage, writeStorage } from "./storage";

export type SoundName = "blip" | "point" | "hit" | "start";

const MUTED_KEY = "code6:muted";

interface Tone {
  type: OscillatorType;
  from: number;
  to: number;
  duration: number;
  volume: number;
}

const TONES: Record<SoundName, Tone> = {
  blip: { type: "square", from: 520, to: 780, duration: 0.07, volume: 0.06 },
  point: { type: "triangle", from: 880, to: 1320, duration: 0.09, volume: 0.08 },
  hit: { type: "sawtooth", from: 220, to: 55, duration: 0.35, volume: 0.09 },
  start: { type: "triangle", from: 440, to: 880, duration: 0.12, volume: 0.07 },
};

/**
 * Tiny synthesiser for arcade sound effects: no audio files to load.
 * The audio context is created on the first press, as browsers require a
 * user gesture before playing sound.
 */
export class SoundBoard {
  private context: AudioContext | null = null;
  private mutedValue: boolean;

  constructor() {
    this.mutedValue = readStorage(MUTED_KEY) === "1";
  }

  get muted(): boolean {
    return this.mutedValue;
  }

  setMuted(muted: boolean): void {
    this.mutedValue = muted;
    writeStorage(MUTED_KEY, muted ? "1" : "0");
  }

  /** Call from a user gesture so later sounds are allowed to play. */
  unlock(): void {
    if (this.mutedValue) return;
    const Ctor = globalThis.AudioContext;
    if (!Ctor) return;
    this.context ??= new Ctor();
    if (this.context.state === "suspended") void this.context.resume();
  }

  play(name: SoundName): void {
    if (this.mutedValue || !this.context || this.context.state !== "running") return;
    const tone = TONES[name];
    const ctx = this.context;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = tone.type;
    osc.frequency.setValueAtTime(tone.from, now);
    osc.frequency.exponentialRampToValueAtTime(tone.to, now + tone.duration);
    gain.gain.setValueAtTime(tone.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + tone.duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + tone.duration);
  }

  close(): void {
    void this.context?.close();
    this.context = null;
  }
}
