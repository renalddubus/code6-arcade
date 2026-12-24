import { GameList } from "@/components/GameList";
import { HomeScreen } from "@/components/HomeScreen";
import { SiteFrame } from "@/components/SiteFrame";
import { games } from "@/games/registry";
import { featuredGame, releasedGames } from "@/games/schedule";
import { getStats } from "@/server/arcade";
import { arcade } from "@/server/app";

// The game of the week depends on today's date.
export const dynamic = "force-dynamic";

export default function Home() {
  const now = new Date();
  const featured = featuredGame(games, now, process.env.FEATURED_GAME);
  const released = releasedGames(games, now);
  const { db } = arcade();

  return (
    <SiteFrame>
      <HomeScreen featured={featured} />
      <GameList
        heading="allGames"
        games={released}
        stats={Object.fromEntries(released.map((game) => [game.slug, getStats(db, game.slug)]))}
      />
    </SiteFrame>
  );
}
