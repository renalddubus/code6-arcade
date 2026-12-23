/** Simulation ticks per second. Every game runs at a fixed 60 Hz step. */
export const TICK_RATE = 60;

/** Something that happened during a tick, used by the client for sound and effects. */
export type GameEvent = string;

/**
 * The deterministic part of a game, shared by the browser and the server.
 *
 * Rules for implementations (enforced in part by ESLint, see eslint.config.mjs):
 * - `step` advances exactly one tick; no clock, no Math.random, no I/O.
 * - All randomness comes from the seed passed to `init`.
 * - State values are integers (use fixed point from ./fixed), so states
 *   replay identically in every JavaScript engine.
 */
export interface GameSim<S> {
  /** URL slug, also the key in the leaderboard. */
  readonly slug: string;
  /** Bump when rules change: stored sessions are replayed with the matching version. */
  readonly version: number;
  /** Hard cap on game length, in ticks. A game always ends at this tick. */
  readonly maxTicks: number;
  init(seed: number): S;
  /**
   * Advances the state by one tick, mutating it.
   * `pressed` is true when the button was pressed during this tick.
   */
  step(state: S, pressed: boolean, emit: (event: GameEvent) => void): void;
  isOver(state: S): boolean;
  score(state: S): number;
}

export type AnyGameSim = GameSim<unknown>;
