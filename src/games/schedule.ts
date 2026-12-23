import type { GameMeta } from "./types";

/** Today's date as YYYY-MM-DD in UTC. */
export function utcDay(now: Date): string {
  return now.toISOString().slice(0, 10);
}

/** Released games, newest first. */
export function releasedGames(games: readonly GameMeta[], now: Date): GameMeta[] {
  const today = utcDay(now);
  return games
    .filter((game) => game.releaseDate <= today)
    .sort((a, b) => (a.releaseDate < b.releaseDate ? 1 : a.releaseDate > b.releaseDate ? -1 : 0));
}

/**
 * The game of the week: the most recent released game, unless `override`
 * (the FEATURED_GAME environment variable) names a known game.
 */
export function featuredGame(
  games: readonly GameMeta[],
  now: Date,
  override?: string | undefined,
): GameMeta | undefined {
  const forced = override ? games.find((game) => game.slug === override) : undefined;
  return forced ?? releasedGames(games, now)[0];
}
