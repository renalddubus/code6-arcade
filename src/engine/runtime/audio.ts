import { readStorage, writeStorage } from "./storage";

export type SoundName =
  "blip" | "point" | "hit" | "start" | "launch" | "bonus" | "warn" | "record" | "fanfare" | "lost";

const MUTED_KEY = "code6:muted";

interface Tone {
  type: OscillatorType;
  from: number;
  to: number;
  duration: number;
  volume: number;
  /** Start time in seconds after the sound is played, for notes of an arpeggio. */
  at?: number;
}

/** A note of an arpeggio: same timbre, rising or falling pitch, one after the other. */
function arpeggio(type: OscillatorType, notes: number[], step: number, volume: number): Tone[] {
  return notes.map((frequency, index) => ({
    type,
    from: frequency,
    to: frequency * 1.01,
    duration: step * 0.9,
    volume,
    at: index * step,
  }));
}

// Every sound stays short and quiet (volume <= 0.09); mute silences them all.
const TONES: Record<SoundName, readonly Tone[]> = {
  blip: [{ type: "square", from: 520, to: 780, duration: 0.07, volume: 0.06 }],
  point: [{ type: "triangle", from: 880, to: 1320, duration: 0.09, volume: 0.08 }],
  hit: [{ type: "sawtooth", from: 220, to: 55, duration: 0.35, volume: 0.09 }],
  start: [{ type: "triangle", from: 440, to: 880, duration: 0.12, volume: 0.07 }],
  launch: [{ type: "square", from: 180, to: 720, duration: 0.11, volume: 0.05 }],
  bonus: arpeggio("triangle", [988, 1319], 0.07, 0.07),
  warn: [{ type: "sine", from: 150, to: 140, duration: 0.05, volume: 0.04 }],
  record: arpeggio("triangle", [784, 988, 1319], 0.08, 0.07),
  fanfare: arpeggio("square", [523, 659, 784, 1047], 0.09, 0.05),
  lost: [{ type: "sine", from: 660, to: 110, duration: 0.6, volume: 0.07 }],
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
    const ctx = this.context;
    for (const tone of TONES[name]) {
      const now = ctx.currentTime + (tone.at ?? 0);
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
  }

  close(): void {
    void this.context?.close();
    this.context = null;
  }
}
