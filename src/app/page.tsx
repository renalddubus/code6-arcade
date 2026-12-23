import { redirect } from "next/navigation";
import { GameList } from "@/components/GameList";
import { SiteFrame } from "@/components/SiteFrame";
import { games } from "@/games/registry";
import { featuredGame, releasedGames } from "@/games/schedule";
import { getMessages } from "@/i18n";
import { getStats } from "@/server/arcade";
import { arcade } from "@/server/app";
import styles from "./page.module.css";

// The game of the week depends on today's date.
export const dynamic = "force-dynamic";

const t = getMessages().home;

export default function Home() {
  const now = new Date();
  const featured = featuredGame(games, now, process.env.FEATURED_GAME);
  if (featured) redirect(`/${featured.slug}`);

  const released = releasedGames(games, now);
  return (
    <SiteFrame>
      <div className={styles.comingSoon}>
        <p>{t.comingSoon}</p>
      </div>
      {released.length > 0 && (
        <section className={styles.section}>
          <h2>{t.allGames}</h2>
          <GameList
            games={released}
            stats={Object.fromEntries(released.map((game) => [game.slug, getStats(arcade().db, game.slug)]))}
          />
        </section>
      )}
    </SiteFrame>
  );
}
