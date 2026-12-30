import type { GameEvent, GameSim } from "../sim/types";
import type { SoundName } from "./audio";
import type { Bests, RecordTicks } from "./records";

export type Phase = "loading" | "error" | "ready" | "playing" | "paused" | "over";

export interface RenderFrame {
  /** Simulation ticks elapsed in the current game. */
  tick: number;
  phase: Phase;
  /** True when the player asked the system for reduced motion. */
  reducedMotion: boolean;
  /** Milliseconds since the runner started, for purely cosmetic animation. */
  time: number;
  /** CSS font family of the page, for text drawn on the canvas. */
  fontFamily: string;
  /** Bests known when the current game started (optional: games may ignore them). */
  bests?: Bests;
  /** Ticks at which the current game beat the personal and world bests. */
  records?: RecordTicks;
  /** Localised strings the game draws on its canvas (from `games.<slug>.labels`). */
  labels?: Readonly<Record<string, string>>;
}

/** Draws a simulation state. Runs in the browser only, so it may use any API. */
export interface GameRenderer<S> {
  /** Logical world size in pixels; the canvas is scaled to fit. */
  readonly width: number;
  readonly height: number;
  draw(ctx: CanvasRenderingContext2D, state: S, frame: RenderFrame): void;
}

/** Everything the browser needs to play a game. */
export interface ClientGame<S> {
  sim: GameSim<S>;
  renderer: GameRenderer<S>;
  /**
   * Sound played for each simulation event, and for the runner's own events
   * "record:personal" and "record:world" (a best beaten during the game).
   */
  sounds?: Partial<Record<GameEvent, SoundName>>;
}

export interface GameResult {
  seed: number;
  /** Ticks at which the button was pressed. */
  presses: number[];
  ticks: number;
  /** Score computed locally, for display. The server recomputes it. */
  score: number;
  /** Wall-clock milliseconds spent in the game, pauses excluded. */
  playedMs: number;
}
