import type { GameSim } from "@/engine/sim";
import { randomInt } from "@/engine/sim";

/**
 * Minimal test game: a countdown that each press extends by a random amount.
 * The score is the number of presses; the game ends when the countdown hits 0.
 */
export interface CounterState {
  rng: number;
  left: number;
  presses: number;
}

export const counterGame: GameSim<CounterState> = {
  slug: "counter",
  version: 1,
  maxTicks: 1000,
  init: (seed) => ({ rng: seed >>> 0, left: 30, presses: 0 }),
  step(state, pressed, emit) {
    if (pressed) {
      state.presses++;
      state.left += randomInt(state, 1, 10);
      emit("press");
    }
    state.left--;
  },
  isOver: (state) => state.left <= 0,
  score: (state) => state.presses,
};
