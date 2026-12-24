import type { GameMeta } from "./types";

/** Length of a game's run as the current game when `closesOn` is not set. */
const DEFAULT_RUN_DAYS = 7;

/** Today's date as YYYY-MM-DD in UTC. */
export function utcDay(now: Date): string {
  return now.toISOString().slice(0, 10);
}

/** Adds days to a YYYY-MM-DD date. */
function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return utcDay(date);
}

/** First day (UTC) the game's leaderboard is frozen: `closesOn`, or one week after release. */
export function closingDay(game: GameMeta): string {
  return game.closesOn ?? addDays(game.releaseDate, DEFAULT_RUN_DAYS);
}

/** Released games, newest first. */
export function releasedGames(games: readonly GameMeta[], now: Date): GameMeta[] {
  const today = utcDay(now);
  return games
    .filter((game) => game.releaseDate <= today)
    .sort((a, b) => (a.releaseDate < b.releaseDate ? 1 : a.releaseDate > b.releaseDate ? -1 : 0));
}

/**
 * True while the game is a current game: released and before its closing day,
 * or named by `override` (the FEATURED_GAME environment variable).
 * Only current games record scores; past games stay playable with a frozen leaderboard.
 */
export function isCurrent(game: GameMeta, now: Date, override?: string | undefined): boolean {
  if (override === game.slug) return true;
  const today = utcDay(now);
  return game.releaseDate <= today && today < closingDay(game);
}

/**
 * The game of the week: `override` (the FEATURED_GAME environment variable)
 * if it names a known game, else the most recent current game, if any.
 */
export function featuredGame(
  games: readonly GameMeta[],
  now: Date,
  override?: string | undefined,
): GameMeta | undefined {
  const forced = override ? games.find((game) => game.slug === override) : undefined;
  return forced ?? releasedGames(games, now).find((game) => isCurrent(game, now));
}

/** Issue number of a game: 1 for the first game released, 2 for the next, and so on. */
export function gameNumber(games: readonly GameMeta[], game: GameMeta): number {
  return games.filter((other) => other.releaseDate < game.releaseDate).length + 1;
}

/** Issue number written with two digits at least ("01"), as printed on the site. */
export function issueLabel(games: readonly GameMeta[], game: GameMeta): string {
  return String(gameNumber(games, game)).padStart(2, "0");
}
