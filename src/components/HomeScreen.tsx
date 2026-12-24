"use client";

import Link from "next/link";
import type { GameMeta } from "@/games/types";
import { format, formatDay } from "@/i18n";
import { useI18n } from "@/i18n/client";
import styles from "@/app/page.module.css";

export interface FeaturedGame {
  game: GameMeta;
  /** Issue number, two digits ("01"). */
  issue: string;
  /** First day the leaderboard is frozen. */
  closesOn: string;
  stats: { best: number; gamesPlayed: number };
}

/** The pitch and a button to the game of the week, next to its scoreboard. */
export function HomeScreen({ featured }: { featured: FeaturedGame | undefined }) {
  const { locale, t } = useI18n();
  return (
    <section
      className={styles.hero}
      style={featured ? { ["--accent" as string]: featured.game.accent } : undefined}
    >
      <div>
        <h1 className={styles.heroTitle}>{t.home.title}</h1>
        <p className={styles.heroIntro}>{t.home.intro}</p>
        {featured ? (
          <Link href={`/${featured.game.slug}`} className={styles.play} data-testid="play">
            {format(t.home.play, { title: featured.game.title })}
          </Link>
        ) : (
          <p className={styles.soon}>{t.home.comingSoon}</p>
        )}
      </div>
      {featured && (
        <aside className={styles.board} aria-labelledby="board-title">
          <h2 id="board-title" className={styles.boardTitle}>
            {t.game.thisWeek} · {format(t.game.number, { number: featured.issue })}
          </h2>
          <p className={styles.boardGame}>{featured.game.title}</p>
          <dl>
            <div>
              <dt>{t.game.worldBest}</dt>
              <dd>{featured.stats.best}</dd>
            </div>
            <div>
              <dt>{t.game.gamesPlayed}</dt>
              <dd>{featured.stats.gamesPlayed}</dd>
            </div>
          </dl>
          <p className={styles.note}>
            {format(t.game.closes, { date: formatDay(featured.closesOn, locale) })}
          </p>
        </aside>
      )}
    </section>
  );
}
