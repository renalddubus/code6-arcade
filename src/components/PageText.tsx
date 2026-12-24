"use client";

import Link from "next/link";
import { useI18n } from "@/i18n/client";
import styles from "@/app/page.module.css";

export function NotFoundText() {
  const { t } = useI18n();
  return (
    <section className={styles.textPage}>
      <h1 className={styles.title}>{t.notFound.title}</h1>
      <p>
        <Link href="/">{t.notFound.back}</Link>
      </p>
    </section>
  );
}

export function PrivacyText() {
  const { t } = useI18n();
  return (
    <section className={styles.textPage}>
      <h1 className={styles.title}>{t.privacy.title}</h1>
      <div className={styles.prose}>
        {t.privacy.body.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </section>
  );
}
