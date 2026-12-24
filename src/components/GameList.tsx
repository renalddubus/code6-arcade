"use client";

import Link from "next/link";
import type { GameMeta } from "@/games/types";
import { format, formatDay, gameText } from "@/i18n";
import { useI18n } from "@/i18n/client";
import styles from "@/app/page.module.css";

export interface GameListProps {
  /** Section heading: all games (home) or the other games (game page). */
  heading: "allGames" | "moreGames";
  games: readonly GameMeta[];
  /** Issue number of each game, two digits ("01"), by slug. */
  issues: Readonly<Record<string, string>>;
  stats?: Readonly<Record<string, { best: number; gamesPlayed: number }>>;
}

export function GameList({ heading, games, issues, stats = {} }: GameListProps) {
  const { locale, t } = useI18n();
  if (games.length === 0) return null;
  return (
    <section className={styles.section}>
      <h2>{heading === "allGames" ? t.home.allGames : t.game.moreGames}</h2>
      <ol className={styles.games}>
        {games.map((game) => {
          const gameStats = stats[game.slug];
          return (
            <li key={game.slug}>
              <Link href={`/${game.slug}`}>
                <span className={styles.gameRowNumber}>
                  {format(t.game.number, { number: issues[game.slug] ?? "" })}
                </span>
                <strong>{game.title}</strong>
                <span>{gameText(t, game.slug).tagline}</span>
                <span className={styles.gameRowMeta}>
                  {format(t.game.releasedOn, { date: formatDay(game.releaseDate, locale) })}
                  {gameStats && (
                    <>
                      {" · "}
                      {format(t.game.stats, { best: gameStats.best, played: gameStats.gamesPlayed })}
                    </>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
