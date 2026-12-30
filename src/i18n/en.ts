/** English messages: the default locale and the reference for every other. */
export const en = {
  site: {
    name: "code6 arcade",
    tagline: "One-button games. A new one every Monday.",
    description: "One-button arcade games, a new one every Monday. Play with Space, a click or a tap.",
    source: "Source code",
    privacy: "Privacy",
    language: "Language",
  },
  home: {
    title: "One button. A new game every Monday.",
    intro:
      "Space, a click or a tap: that is the whole controller. Each game's leaderboard stays open for a week, then freezes; every game stays playable.",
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
    thisWeek: "This week",
    number: "Game {number}",
    closes: "Leaderboard closes on {date}.",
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
    action: "Press",
    replay: "Replay",
  },
  /** Per game, by slug: every registered game needs an entry in every language. */
  games: {
    flip: {
      tagline: "One press, and gravity switches sides.",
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
