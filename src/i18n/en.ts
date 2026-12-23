/** English messages: the default locale and the reference for every other. */
export const en = {
  site: {
    name: "code6 arcade",
    tagline: "A new one-button arcade game every week.",
    description: "A new one-button arcade game every week. Play with Space, a click or a tap.",
    source: "Source code",
    privacy: "Privacy",
  },
  home: {
    comingSoon: "The first game is on its way. Come back on Monday.",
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
    releasedOn: "Released {date}",
  },
  notFound: {
    title: "Nothing here",
    back: "Back to this week's game",
  },
  privacy: {
    title: "Privacy",
    body: [
      "No account, no name, no tracking cookie.",
      "Your best score and your sound setting are stored only on this device (localStorage).",
    ],
  },
} as const;

type Widen<T> = T extends string
  ? string
  : T extends readonly string[]
    ? readonly string[]
    : { readonly [K in keyof T]: Widen<T[K]> };

export type Messages = Widen<typeof en>;
