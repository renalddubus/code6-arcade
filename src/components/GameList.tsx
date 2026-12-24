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
  stats?: Readonly<Record<string, { best: number; gamesPlayed: number }>>;
}

export function GameList({ heading, games, stats = {} }: GameListProps) {
  const { locale, t } = useI18n();
  if (games.length === 0) return null;
  return (
    <section className={styles.section}>
      <h2>{heading === "allGames" ? t.home.allGames : t.game.moreGames}</h2>
      <ul className={styles.games}>
        {games.map((game) => (
          <li key={game.slug}>
            <Link href={`/${game.slug}`}>
              <strong>{game.title}</strong>
              <span>{gameText(t, game.slug).tagline}</span>
              <br />
              <small>{format(t.game.releasedOn, { date: formatDay(game.releaseDate, locale) })}</small>
              {stats[game.slug] && (
                <>
                  <br />
                  <small>
                    {format(t.game.stats, {
                      best: stats[game.slug]!.best,
                      played: stats[game.slug]!.gamesPlayed,
                    })}
                  </small>
                </>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
