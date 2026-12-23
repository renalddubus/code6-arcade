import type { GameSim } from "@/engine/sim";

/**
 * Brute-force player used to check that a game stays playable: at each
 * decision it presses only if pressing, followed by some simple plan,
 * survives longer than not pressing.
 */
export function botPlay<S>(sim: GameSim<S>, seed: number, maxTicks: number, decisionEvery = 2) {
  const noop = () => {};
  const survives = (from: S, firstPress: boolean, horizon: number): number => {
    let best = 0;
    // Plans: press now (or not), then optionally press once more after `delay` ticks.
    for (let delay = -1; delay <= horizon; delay += delay < 0 ? 5 : 4) {
      const state = structuredClone(from);
      let t = 0;
      for (; t < horizon && !sim.isOver(state); t++) {
        sim.step(state, (t === 0 && firstPress) || t === delay, noop);
      }
      best = Math.max(best, t);
      if (best === horizon) break;
    }
    return best;
  };

  const state = sim.init(seed);
  const presses: number[] = [];
  let tick = 0;
  while (tick < maxTicks && !sim.isOver(state)) {
    let pressed = false;
    if (tick % decisionEvery === 0) {
      const idle = survives(state, false, 70);
      if (idle < 70) pressed = survives(state, true, 70) > idle;
    }
    if (pressed) presses.push(tick);
    sim.step(state, pressed, noop);
    tick++;
  }
  return { state, presses, ticks: tick, score: sim.score(state) };
}
