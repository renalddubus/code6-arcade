import { GameList } from "@/components/GameList";
import { HomeScreen } from "@/components/HomeScreen";
import { SiteFrame } from "@/components/SiteFrame";
import { games } from "@/games/registry";
import { closingDay, featuredGame, issueLabel, releasedGames } from "@/games/schedule";
import { getStats } from "@/server/arcade";
import { arcade } from "@/server/app";

// The game of the week depends on today's date.
export const dynamic = "force-dynamic";

export default function Home() {
  const now = new Date();
  const featured = featuredGame(games, now, process.env.FEATURED_GAME);
  const released = releasedGames(games, now);
  const { db } = arcade();

  const stats = Object.fromEntries(released.map((game) => [game.slug, getStats(db, game.slug)]));
  const issues = Object.fromEntries(released.map((game) => [game.slug, issueLabel(games, game)]));

  return (
    <SiteFrame>
      <HomeScreen
        featured={
          featured && {
            game: featured,
            issue: issueLabel(games, featured),
            closesOn: closingDay(featured),
            stats: stats[featured.slug] ?? getStats(db, featured.slug),
          }
        }
      />
      <GameList heading="allGames" games={released} issues={issues} stats={stats} />
    </SiteFrame>
  );
}
