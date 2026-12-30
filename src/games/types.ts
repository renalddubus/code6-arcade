/** Public description of a game, safe to import anywhere. */
export interface GameMeta {
  /** URL slug: the game is served at /<slug>. Lowercase letters, digits and dashes. */
  slug: string;
  /** Proper name, not translated. The tagline and how-to live in the i18n catalogs (`games`). */
  title: string;
  /** Monday the game becomes the game of the week, as YYYY-MM-DD (UTC). */
  releaseDate: string;
  /**
   * First day (YYYY-MM-DD, UTC) the leaderboard is frozen. Defaults to one week
   * after `releaseDate`. The game stays playable afterwards, unranked.
   */
  closesOn?: string;
  /** Accent colour used by the page. */
  accent: string;
  /**
   * The game's own page theme: CSS variables set on its page only (see globals.css for the
   * names and their cabinet defaults). Without it, the page uses the site's cabinet look.
   */
  theme?: GameTheme;
  /**
   * Shows the controls bar under the screen: a big action button, Replay and Sound, so a
   * thumb never hides the game on a phone. Space, click and tap on the screen still work.
   */
  controls?: boolean;
}

/** CSS custom properties, such as `{ "--bg": "#17153b" }`, applied on a game's page. */
export type GameTheme = Readonly<Record<`--${string}`, string>>;
