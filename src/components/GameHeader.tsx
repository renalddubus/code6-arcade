"use client";

import type { GameMeta } from "@/games/types";
import { format, formatDay, gameText } from "@/i18n";
import { useI18n } from "@/i18n/client";
import styles from "@/app/page.module.css";

export interface GameHeaderProps {
  game: GameMeta;
  /** Issue number, two digits ("01"). */
  issue: string;
  isFeatured: boolean;
  /** First day the leaderboard is frozen. */
  closesOn: string;
  /** Day the leaderboard was frozen, if it is. */
  frozenSince: string | null;
}

export function GameHeader({ game, issue, isFeatured, closesOn, frozenSince }: GameHeaderProps) {
  const { locale, t } = useI18n();
  const text = gameText(t, game.slug);
  return (
    <section className={styles.gameHead} style={{ ["--accent" as string]: game.accent }}>
      <p className={styles.kicker}>{format(t.game.number, { number: issue })}</p>
      <div className={styles.titleRow}>
        <h1 className={styles.title}>{game.title}</h1>
        {isFeatured && <span className={styles.tag}>{t.game.thisWeek}</span>}
      </div>
      <p className={styles.howTo}>
        {text.tagline} {text.howTo}
      </p>
      {frozenSince ? (
        <p className={styles.note} data-testid="frozen">
          {format(t.game.frozen, { date: formatDay(frozenSince, locale) })}
        </p>
      ) : (
        <p className={styles.note}>{format(t.game.closes, { date: formatDay(closesOn, locale) })}</p>
      )}
    </section>
  );
}
