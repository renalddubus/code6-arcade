import type { GameSim } from "./types";

export type ReplayResult =
  { ok: true; score: number; ticks: number } | { ok: false; reason: ReplayRejection };

export type ReplayRejection = "invalid-presses" | "presses-after-end";

const noop = () => {};

/**
 * Checks that `presses` is a strictly increasing list of tick indexes
 * within the game's maximum length.
 */
export function isValidPressList(presses: unknown, maxTicks: number): presses is number[] {
  if (!Array.isArray(presses) || presses.length > maxTicks) return false;
  let previous = -1;
  for (const tick of presses) {
    if (!Number.isSafeInteger(tick) || tick <= previous || tick >= maxTicks) return false;
    previous = tick;
  }
  return true;
}

/**
 * Replays a game from its seed and the ticks at which the button was pressed.
 * This is the single source of truth for scores: the server never trusts a
 * score sent by the browser.
 */
export function replay<S>(sim: GameSim<S>, seed: number, presses: unknown): ReplayResult {
  if (!isValidPressList(presses, sim.maxTicks)) return { ok: false, reason: "invalid-presses" };

  const state = sim.init(seed);
  let next = 0;
  let tick = 0;
  while (tick < sim.maxTicks && !sim.isOver(state)) {
    const pressed = presses[next] === tick;
    if (pressed) next++;
    sim.step(state, pressed, noop);
    tick++;
  }

  if (next < presses.length) return { ok: false, reason: "presses-after-end" };
  return { ok: true, score: sim.score(state), ticks: tick };
}
