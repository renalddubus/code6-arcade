import Link from "next/link";
import type { GameMeta } from "@/games/types";
import { format, getMessages } from "@/i18n";
import styles from "@/app/page.module.css";

const t = getMessages().game;

export function GameList({ games }: { games: readonly GameMeta[] }) {
  return (
    <ul className={styles.games}>
      {games.map((game) => (
        <li key={game.slug}>
          <Link href={`/${game.slug}`}>
            <strong>{game.title}</strong>
            <span>{game.tagline}</span>
            <br />
            <small>{format(t.releasedOn, { date: game.releaseDate })}</small>
          </Link>
        </li>
      ))}
    </ul>
  );
}
