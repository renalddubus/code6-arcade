/** English messages: the default locale and the reference for every other. */
export const en = {
  site: {
    name: "code6 arcade",
    tagline: "A new one-button arcade game every week.",
    description: "A new one-button arcade game every week. Play with Space, a click or a tap.",
    source: "Source code",
    privacy: "Privacy",
    language: "Language",
  },
  home: {
    title: "One button. A new game every week.",
    intro:
      "Every Monday, a new arcade game you play with a single button: Space, a click or a tap. Beat the world best before the next one arrives.",
    play: "Play {title}",
    comingSoon: "The next game is on its way. Come back soon.",
    allGames: "All games",
  },
  game: {
    pressToStart: "Press Space, click or tap to play",
    loading: "Getting ready…",
    loadFailed: "The game could not be loaded. Check your connection and reload the page.",
    paused: "Paused — press to resume",
    gameOver: "Game over",
    score: "Score",
    best: "Best",
    newBest: "New personal best!",
    pressToRetry: "Press to play again",
    mute: "Mute sound",
    unmute: "Turn sound on",
    controls: "One button: Space, a click or a tap.",
    moreGames: "More games",
    thisWeek: "Now playing",
    frozen: "Leaderboard frozen since {date}: you can still play, unranked.",
    closed: "Leaderboard frozen: this score is not ranked.",
    releasedOn: "Released {date}",
    worldBest: "World best",
    gamesPlayed: "Games played",
    yourBest: "Your best",
    checking: "Checking your score…",
    recorded: "Score recorded.",
    worldRecord: "New world record!",
    unranked: "Offline: this game is not ranked.",
    rejected: "This score could not be recorded ({reason}).",
    stats: "{best} best · {played} games",
  },
  /** Per game, by slug: every registered game needs an entry in every language. */
  games: {
    flip: {
      tagline: "Gravity is a suggestion.",
      howTo: "Press to flip gravity and slip between the blocks: one point per bar, two for a gate.",
    },
  },
  notFound: {
    title: "Nothing here",
    back: "Back to the home page",
  },
  privacy: {
    title: "Privacy",
    body: [
      "No account, no name, no tracking cookie.",
      "Your best score, your sound setting and your language are stored only on this device (localStorage).",
      "When a game ends, the server replays it from your button presses and records the score anonymously, with no link to you.",
      "Cloudflare Turnstile checks that a human is playing before a score is recorded. Cloudflare's privacy policy applies to that check.",
      "Your IP address is used only in memory to limit abuse, in hashed form, and is never stored.",
    ],
  },
} as const;

type Widen<T> = T extends string
  ? string
  : T extends readonly string[]
    ? readonly string[]
    : { readonly [K in keyof T]: Widen<T[K]> };

export type Messages = Widen<typeof en>;
