import type { Messages } from "./en";

/** German messages. */
export const de: Messages = {
  site: {
    name: "code6 arcade",
    tagline: "Ein-Knopf-Spiele. Jeden Montag ein neues.",
    description:
      "Ein-Knopf-Arcade-Spiele, jeden Montag ein neues. Gespielt wird mit der Leertaste, einem Klick oder einem Tippen.",
    source: "Quellcode",
    privacy: "Datenschutz",
    language: "Sprache",
  },
  home: {
    title: "Ein Knopf. Jeden Montag ein neues Spiel.",
    intro:
      "Leertaste, Klick oder Tippen: Das ist der ganze Controller. Die Bestenliste jedes Spiels ist eine Woche lang offen und wird dann eingefroren; alle Spiele bleiben spielbar.",
    play: "{title} spielen",
    comingSoon: "Das nächste Spiel ist unterwegs. Schau bald wieder vorbei.",
    allGames: "Alle Spiele",
  },
  game: {
    pressToStart: "Leertaste drücken, klicken oder tippen zum Spielen",
    loading: "Wird vorbereitet…",
    loadFailed: "Das Spiel konnte nicht geladen werden. Prüfe deine Verbindung und lade die Seite neu.",
    paused: "Pause — drücken zum Fortsetzen",
    gameOver: "Spiel vorbei",
    score: "Punkte",
    best: "Bestwert",
    newBest: "Neuer persönlicher Rekord!",
    pressToRetry: "Drücken für eine neue Runde",
    mute: "Ton aus",
    unmute: "Ton an",
    controls: "Ein Knopf: Leertaste, Klick oder Tippen.",
    moreGames: "Weitere Spiele",
    thisWeek: "Diese Woche",
    number: "Spiel {number}",
    closes: "Die Bestenliste schließt am {date}.",
    frozen: "Rangliste seit dem {date} eingefroren: Du kannst weiterspielen, ohne Wertung.",
    closed: "Rangliste eingefroren: Dieses Ergebnis wird nicht gewertet.",
    releasedOn: "Erschienen am {date}",
    worldBest: "Weltrekord",
    gamesPlayed: "Gespielte Runden",
    yourBest: "Dein Rekord",
    checking: "Dein Ergebnis wird geprüft…",
    recorded: "Ergebnis gespeichert.",
    worldRecord: "Neuer Weltrekord!",
    unranked: "Offline: Diese Runde wird nicht gewertet.",
    rejected: "Dieses Ergebnis konnte nicht gespeichert werden ({reason}).",
    stats: "Rekord {best} · {played} Runden",
    action: "Drücken",
    replay: "Nochmal",
  },
  games: {
    flip: {
      tagline: "Ein Druck, und die Schwerkraft wechselt die Seite.",
      howTo:
        "Drücke, um die Schwerkraft umzukehren, und schlüpf zwischen den Blöcken hindurch: ein Punkt pro Balken, zwei für ein Tor.",
    },
  },
  notFound: {
    title: "Hier ist nichts",
    back: "Zur Startseite",
  },
  privacy: {
    title: "Datenschutz",
    body: [
      "Kein Konto, kein Name, keine Tracking-Cookies.",
      "Dein Rekord, deine Toneinstellung und deine Sprache werden nur auf diesem Gerät gespeichert (localStorage).",
      "Am Ende einer Runde spielt der Server sie anhand deiner Tastendrücke nach und speichert das Ergebnis anonym, ohne Bezug zu dir.",
      "Cloudflare Turnstile prüft, ob ein Mensch spielt, bevor ein Ergebnis gespeichert wird. Für diese Prüfung gilt die Datenschutzerklärung von Cloudflare.",
      "Deine IP-Adresse wird nur im Arbeitsspeicher und gehasht verwendet, um Missbrauch zu begrenzen, und nie gespeichert.",
    ],
  },
};
