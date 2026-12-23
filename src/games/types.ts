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
  /** Accent colour used by the page. */
  accent: string;
}
