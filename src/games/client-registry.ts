import type { ClientGame } from "@/engine/runtime";

/** Browser modules of each game, loaded only on the game's page. */
export const clientGames: Readonly<Record<string, () => Promise<ClientGame<unknown>>>> = {};
