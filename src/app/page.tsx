import Link from "next/link";
import { GameList } from "@/components/GameList";
import { SiteFrame } from "@/components/SiteFrame";
import { games } from "@/games/registry";
import { featuredGame, releasedGames } from "@/games/schedule";
import { format, getMessages } from "@/i18n";
import { getStats } from "@/server/arcade";
import { arcade } from "@/server/app";
import styles from "./page.module.css";

// The game of the week depends on today's date.
export const dynamic = "force-dynamic";

const t = getMessages().home;

export default function Home() {
  const now = new Date();
  const featured = featuredGame(games, now, process.env.FEATURED_GAME);
  const released = releasedGames(games, now);
  const { db } = arcade();

  return (
    <SiteFrame>
      <section
        className={styles.hero}
        style={featured ? { ["--accent" as string]: featured.accent } : undefined}
      >
        <h1 className={styles.heroTitle}>{t.title}</h1>
        <p className={styles.heroIntro}>{t.intro}</p>
        {featured ? (
          <Link href={`/${featured.slug}`} className={styles.play} data-testid="play">
            {format(t.play, { title: featured.title })}
          </Link>
        ) : (
          <p className={styles.heroSoon}>{t.comingSoon}</p>
        )}
      </section>
      {released.length > 0 && (
        <section className={styles.section}>
          <h2>{t.allGames}</h2>
          <GameList
            games={released}
            stats={Object.fromEntries(released.map((game) => [game.slug, getStats(db, game.slug)]))}
          />
        </section>
      )}
    </SiteFrame>
  );
}
