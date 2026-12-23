import { expect } from "vitest";
import type { GameSim } from "@/engine/sim";

/** Fails if any number in `value` is not a safe integer (floats may replay differently). */
export function expectIntegerState(value: unknown, path = "state"): void {
  if (typeof value === "number") {
    expect(Number.isSafeInteger(value), `${path} = ${value} is not a safe integer`).toBe(true);
  } else if (Array.isArray(value)) {
    value.forEach((item, index) => expectIntegerState(item, `${path}[${index}]`));
  } else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) expectIntegerState(item, `${path}.${key}`);
  }
}

/** Plays a game with a press every `period` ticks and returns a trace of states. */
export function playScripted<S>(sim: GameSim<S>, seed: number, pressAt: (tick: number) => boolean) {
  const state = sim.init(seed);
  const presses: number[] = [];
  const events: string[] = [];
  let tick = 0;
  while (tick < sim.maxTicks && !sim.isOver(state)) {
    const pressed = pressAt(tick);
    if (pressed) presses.push(tick);
    sim.step(state, pressed, (event) => events.push(`${tick}:${event}`));
    expectIntegerState(state);
    tick++;
  }
  return { state, presses, events, ticks: tick, score: sim.score(state) };
}
