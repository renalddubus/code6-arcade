import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GameHeader } from "@/components/GameHeader";
import { GameList } from "@/components/GameList";
import { GameShell } from "@/components/GameShell";
import { SiteFrame } from "@/components/SiteFrame";
import { findGame, games } from "@/games/registry";
import { closingDay, featuredGame, isCurrent, issueLabel, releasedGames, utcDay } from "@/games/schedule";
import { gameText, getMessages } from "@/i18n";
import { requestLocale } from "@/i18n/server";
import { getStats } from "@/server/arcade";
import { arcade } from "@/server/app";
import { readConfig } from "@/server/config";
import styles from "../page.module.css";

// "This week" and the list of released games depend on today's date.
export const dynamic = "force-dynamic";

type Params = Promise<{ game: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const game = findGame((await params).game);
  if (!game) return {};
  const text = gameText(getMessages(await requestLocale()), game.slug);
  return { title: game.title, description: `${text.tagline} ${text.howTo}` };
}

export default async function GamePage({ params }: { params: Params }) {
  const game = findGame((await params).game);
  if (!game) notFound();

  const now = new Date();
  const override = process.env.FEATURED_GAME;
  const isFeatured = featuredGame(games, now, override)?.slug === game.slug;
  const ranked = isCurrent(game, now, override);
  const released = game.releaseDate <= utcDay(now);
  const others = releasedGames(games, now).filter((other) => other.slug !== game.slug);
  const { db } = arcade();
  const otherStats = Object.fromEntries(others.map((other) => [other.slug, getStats(db, other.slug)]));
  const otherIssues = Object.fromEntries(others.map((other) => [other.slug, issueLabel(games, other)]));

  return (
    <SiteFrame theme={game.theme}>
      <GameHeader
        game={game}
        issue={issueLabel(games, game)}
        isFeatured={isFeatured}
        closesOn={closingDay(game)}
        frozenSince={!ranked && released ? closingDay(game) : null}
      />
      <div className={styles.stage} style={{ ["--accent" as string]: game.accent }}>
        <GameShell
          slug={game.slug}
          title={game.title}
          turnstileSiteKey={readConfig().turnstileSiteKey}
          initialStats={getStats(db, game.slug)}
          ranked={ranked}
          controls={game.controls ?? false}
        />
      </div>
      <GameList heading="moreGames" games={others} issues={otherIssues} stats={otherStats} />
    </SiteFrame>
  );
}
