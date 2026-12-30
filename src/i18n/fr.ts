import type { Messages } from "./en";

/** French messages. */
export const fr: Messages = {
  site: {
    name: "code6 arcade",
    tagline: "Des jeux à un bouton. Un nouveau chaque lundi.",
    description:
      "Des jeux d'arcade à un bouton, un nouveau chaque lundi. Jouez avec Espace, un clic ou une touche sur l'écran.",
    source: "Code source",
    privacy: "Confidentialité",
    language: "Langue",
  },
  home: {
    title: "Un bouton. Un nouveau jeu chaque lundi.",
    intro:
      "Espace, un clic ou une touche sur l'écran : c'est toute la manette. Le classement de chaque jeu reste ouvert une semaine, puis il est figé ; tous les jeux restent jouables.",
    play: "Jouer à {title}",
    comingSoon: "Le prochain jeu arrive. Revenez bientôt.",
    allGames: "Tous les jeux",
  },
  game: {
    pressToStart: "Appuyez sur Espace, cliquez ou touchez l'écran pour jouer",
    loading: "Préparation…",
    loadFailed: "Le jeu n'a pas pu être chargé. Vérifiez votre connexion et rechargez la page.",
    paused: "Pause — appuyez pour reprendre",
    gameOver: "Partie terminée",
    score: "Score",
    best: "Record",
    newBest: "Nouveau record personnel !",
    pressToRetry: "Appuyez pour rejouer",
    mute: "Couper le son",
    unmute: "Activer le son",
    controls: "Un seul bouton : Espace, un clic ou une touche sur l'écran.",
    moreGames: "Autres jeux",
    thisWeek: "Cette semaine",
    number: "Jeu {number}",
    closes: "Le classement ferme le {date}.",
    frozen: "Classement figé depuis le {date} : vous pouvez encore jouer, hors classement.",
    closed: "Classement figé : ce score n'est pas classé.",
    releasedOn: "Sorti le {date}",
    worldBest: "Record du monde",
    gamesPlayed: "Parties jouées",
    yourBest: "Votre record",
    checking: "Vérification de votre score…",
    recorded: "Score enregistré.",
    worldRecord: "Nouveau record du monde !",
    unranked: "Hors ligne : cette partie n'est pas classée.",
    rejected: "Ce score n'a pas pu être enregistré ({reason}).",
    stats: "Record {best} · {played} parties",
    action: "Appuyer",
    replay: "Rejouer",
  },
  games: {
    flip: {
      tagline: "Un appui, et la gravité change de côté.",
      howTo:
        "Appuyez pour inverser la gravité et vous faufiler entre les blocs : un point par barre, deux pour une porte.",
    },
  },
  notFound: {
    title: "Rien ici",
    back: "Retour à l'accueil",
  },
  privacy: {
    title: "Confidentialité",
    body: [
      "Pas de compte, pas de nom, pas de cookie de suivi.",
      "Votre record, votre réglage du son et votre langue sont enregistrés uniquement sur cet appareil (localStorage).",
      "À la fin d'une partie, le serveur la rejoue à partir de vos appuis et enregistre le score de façon anonyme, sans lien avec vous.",
      "Cloudflare Turnstile vérifie qu'un humain joue avant d'enregistrer un score. La politique de confidentialité de Cloudflare s'applique à cette vérification.",
      "Votre adresse IP sert uniquement, en mémoire et sous forme hachée, à limiter les abus ; elle n'est jamais enregistrée.",
    ],
  },
};
