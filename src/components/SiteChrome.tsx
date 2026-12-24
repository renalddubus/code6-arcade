"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useI18n } from "@/i18n/client";
import styles from "@/app/page.module.css";
import { LanguagePicker } from "./LanguagePicker";

export function SiteChrome({
  version,
  sourceUrl,
  children,
}: {
  version: string;
  sourceUrl: string;
  children: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link href="/" className={styles.brand}>
          {t.site.name}
        </Link>
        <p className={styles.tagline}>{t.site.tagline}</p>
        <LanguagePicker />
      </header>
      <main className={styles.main}>{children}</main>
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <a href={sourceUrl}>{t.site.source}</a>
          <Link href="/privacy">{t.site.privacy}</Link>
          <span>Apache-2.0</span>
          <span data-testid="version">{version}</span>
        </div>
      </footer>
    </div>
  );
}
