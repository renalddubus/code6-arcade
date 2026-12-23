/**
 * The list of games. Adding a game means creating src/games/<slug>/ with
 * meta.ts, sim.ts and client.ts, then adding one line in each list below
 * and in client-registry.ts.
 */
import type { AnyGameSim } from "@/engine/sim";
import type { GameMeta } from "./types";

export const games: readonly GameMeta[] = [];

/** Simulations, used by the server to replay games. */
export const sims: Readonly<Record<string, AnyGameSim>> = {};

export function findGame(slug: string): GameMeta | undefined {
  return games.find((game) => game.slug === slug);
}
