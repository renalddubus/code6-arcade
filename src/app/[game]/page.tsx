import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GameHeader } from "@/components/GameHeader";
import { GameList } from "@/components/GameList";
import { GameShell } from "@/components/GameShell";
import { SiteFrame } from "@/components/SiteFrame";
import { findGame, games } from "@/games/registry";
import { closingDay, featuredGame, isCurrent, releasedGames, utcDay } from "@/games/schedule";
import { gameText, getMessages } from "@/i18n";
import { requestLocale } from "@/i18n/server";
import { getStats } from "@/server/arcade";
import { arcade } from "@/server/app";
import { readConfig } from "@/server/config";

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

  return (
    <SiteFrame>
      <GameHeader
        game={game}
        isFeatured={isFeatured}
        frozenSince={!ranked && released ? closingDay(game) : null}
      />
      <GameShell
        slug={game.slug}
        title={game.title}
        turnstileSiteKey={readConfig().turnstileSiteKey}
        initialStats={getStats(db, game.slug)}
        ranked={ranked}
      />
      <GameList heading="moreGames" games={others} stats={otherStats} />
    </SiteFrame>
  );
}
