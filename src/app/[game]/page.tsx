import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GameList } from "@/components/GameList";
import { GameShell } from "@/components/GameShell";
import { SiteFrame } from "@/components/SiteFrame";
import { findGame, games } from "@/games/registry";
import { featuredGame, releasedGames } from "@/games/schedule";
import { getMessages } from "@/i18n";
import { getStats } from "@/server/arcade";
import { arcade } from "@/server/app";
import { readConfig } from "@/server/config";
import styles from "../page.module.css";

// "This week" and the list of released games depend on today's date.
export const dynamic = "force-dynamic";

const t = getMessages().game;

type Params = Promise<{ game: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const game = findGame((await params).game);
  if (!game) return {};
  return { title: game.title, description: `${game.tagline} ${game.howTo}` };
}

export default async function GamePage({ params }: { params: Params }) {
  const game = findGame((await params).game);
  if (!game) notFound();

  const now = new Date();
  const isFeatured = featuredGame(games, now, process.env.FEATURED_GAME)?.slug === game.slug;
  const others = releasedGames(games, now).filter((other) => other.slug !== game.slug);
  const { db } = arcade();
  const otherStats = Object.fromEntries(others.map((other) => [other.slug, getStats(db, other.slug)]));

  return (
    <SiteFrame>
      <section style={{ ["--accent" as string]: game.accent }}>
        <h1 className={styles.title}>
          {game.title}
          {isFeatured && <span className={styles.badge}>{t.thisWeek}</span>}
        </h1>
        <p className={styles.tagline}>
          {game.tagline} {game.howTo}
        </p>
      </section>
      <GameShell
        slug={game.slug}
        title={game.title}
        turnstileSiteKey={readConfig().turnstileSiteKey}
        initialStats={getStats(db, game.slug)}
      />
      {others.length > 0 && (
        <section className={styles.section}>
          <h2>{t.moreGames}</h2>
          <GameList games={others} stats={otherStats} />
        </section>
      )}
    </SiteFrame>
  );
}
