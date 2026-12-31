import type { Messages } from "./en";

/** Spanish messages. */
export const es: Messages = {
  site: {
    name: "code6 arcade",
    tagline: "Juegos de un botón. Uno nuevo cada lunes.",
    description:
      "Juegos arcade de un botón, uno nuevo cada lunes. Juega con la barra espaciadora, un clic o un toque.",
    source: "Código fuente",
    privacy: "Privacidad",
    language: "Idioma",
  },
  home: {
    title: "Un botón. Un juego nuevo cada lunes.",
    intro:
      "La barra espaciadora, un clic o un toque: ese es todo el mando. La clasificación de cada juego está abierta una semana y luego se congela; todos los juegos siguen siendo jugables.",
    play: "Jugar a {title}",
    comingSoon: "El próximo juego está en camino. Vuelve pronto.",
    allGames: "Todos los juegos",
  },
  game: {
    pressToStart: "Pulsa Espacio, haz clic o toca la pantalla para jugar",
    loading: "Preparando…",
    loadFailed: "No se pudo cargar el juego. Comprueba tu conexión y recarga la página.",
    paused: "En pausa — pulsa para continuar",
    gameOver: "Fin de la partida",
    score: "Puntuación",
    best: "Récord",
    newBest: "¡Nuevo récord personal!",
    pressToRetry: "Pulsa para volver a jugar",
    mute: "Silenciar",
    unmute: "Activar el sonido",
    controls: "Un solo botón: Espacio, un clic o un toque.",
    moreGames: "Más juegos",
    thisWeek: "Esta semana",
    number: "Juego {number}",
    closes: "La clasificación cierra el {date}.",
    frozen: "Clasificación cerrada desde el {date}: puedes seguir jugando, sin clasificar.",
    closed: "Clasificación cerrada: esta puntuación no cuenta.",
    releasedOn: "Publicado el {date}",
    worldBest: "Récord mundial",
    gamesPlayed: "Partidas jugadas",
    yourBest: "Tu récord",
    checking: "Comprobando tu puntuación…",
    recorded: "Puntuación registrada.",
    worldRecord: "¡Nuevo récord mundial!",
    unranked: "Sin conexión: esta partida no cuenta para la clasificación.",
    rejected: "No se pudo registrar esta puntuación ({reason}).",
    stats: "Récord {best} · {played} partidas",
    action: "Pulsar",
    replay: "Otra vez",
  },
  games: {
    flip: {
      tagline: "Una pulsación y la gravedad cambia de lado.",
      howTo:
        "Pulsa para invertir la gravedad y colarte entre los bloques: un punto por barra, dos por una puerta.",
    },
  },
  notFound: {
    title: "Aquí no hay nada",
    back: "Volver al inicio",
  },
  privacy: {
    title: "Privacidad",
    body: [
      "Sin cuenta, sin nombre, sin cookies de seguimiento.",
      "Tu récord, tu ajuste de sonido y tu idioma se guardan solo en este dispositivo (localStorage).",
      "Al terminar una partida, el servidor la vuelve a jugar a partir de tus pulsaciones y registra la puntuación de forma anónima, sin vínculo contigo.",
      "Cloudflare Turnstile comprueba que juega una persona antes de registrar una puntuación. A esa comprobación se aplica la política de privacidad de Cloudflare.",
      "Tu dirección IP solo se usa en memoria, cifrada mediante hash, para limitar abusos, y nunca se guarda.",
    ],
  },
};
