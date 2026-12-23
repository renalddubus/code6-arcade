import Link from "next/link";
import type { GameMeta } from "@/games/types";
import { format, getMessages } from "@/i18n";
import styles from "@/app/page.module.css";

const t = getMessages().game;

export interface GameListProps {
  games: readonly GameMeta[];
  stats?: Readonly<Record<string, { best: number; gamesPlayed: number }>>;
}

export function GameList({ games, stats = {} }: GameListProps) {
  return (
    <ul className={styles.games}>
      {games.map((game) => (
        <li key={game.slug}>
          <Link href={`/${game.slug}`}>
            <strong>{game.title}</strong>
            <span>{game.tagline}</span>
            <br />
            <small>{format(t.releasedOn, { date: game.releaseDate })}</small>
            {stats[game.slug] && (
              <>
                <br />
                <small>
                  {format(t.stats, { best: stats[game.slug]!.best, played: stats[game.slug]!.gamesPlayed })}
                </small>
              </>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
