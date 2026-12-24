"use client";

import Link from "next/link";
import type { GameMeta } from "@/games/types";
import { format } from "@/i18n";
import { useI18n } from "@/i18n/client";
import styles from "@/app/page.module.css";

/** The concept in one sentence and a button to the game of the week. */
export function HomeScreen({ featured }: { featured: GameMeta | undefined }) {
  const { t } = useI18n();
  return (
    <section
      className={styles.hero}
      style={featured ? { ["--accent" as string]: featured.accent } : undefined}
    >
      <h1 className={styles.heroTitle}>{t.home.title}</h1>
      <p className={styles.heroIntro}>{t.home.intro}</p>
      {featured ? (
        <Link href={`/${featured.slug}`} className={styles.play} data-testid="play">
          {format(t.home.play, { title: featured.title })}
        </Link>
      ) : (
        <p className={styles.heroSoon}>{t.home.comingSoon}</p>
      )}
    </section>
  );
}
