/** Public description of a game, safe to import anywhere. */
export interface GameMeta {
  /** URL slug: the game is served at /<slug>. Lowercase letters, digits and dashes. */
  slug: string;
  title: string;
  /** One sentence shown under the title. */
  tagline: string;
  /** How to play, in one sentence. */
  howTo: string;
  /** Monday the game becomes the game of the week, as YYYY-MM-DD (UTC). */
  releaseDate: string;
  /**
   * First day (YYYY-MM-DD, UTC) the leaderboard is frozen. Defaults to one week
   * after `releaseDate`. The game stays playable afterwards, unranked.
   */
  closesOn?: string;
  /** Accent colour used by the page. */
  accent: string;
}
