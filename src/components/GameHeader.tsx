"use client";

import type { GameMeta } from "@/games/types";
import { format, formatDay, gameText } from "@/i18n";
import { useI18n } from "@/i18n/client";
import styles from "@/app/page.module.css";

export interface GameHeaderProps {
  game: GameMeta;
  isFeatured: boolean;
  /** Day the leaderboard was frozen, if it is. */
  frozenSince: string | null;
}

export function GameHeader({ game, isFeatured, frozenSince }: GameHeaderProps) {
  const { locale, t } = useI18n();
  const text = gameText(t, game.slug);
  return (
    <section style={{ ["--accent" as string]: game.accent }}>
      <h1 className={styles.title}>
        {game.title}
        {isFeatured && <span className={styles.badge}>{t.game.thisWeek}</span>}
      </h1>
      <p className={styles.tagline}>
        {text.tagline} {text.howTo}
      </p>
      {frozenSince && (
        <p className={styles.tagline} data-testid="frozen">
          {format(t.game.frozen, { date: formatDay(frozenSince, locale) })}
        </p>
      )}
    </section>
  );
}
