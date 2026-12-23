import Link from "next/link";
import type { ReactNode } from "react";
import { getMessages } from "@/i18n";
import { appVersion, versionLabel } from "@/lib/version";
import styles from "@/app/page.module.css";

const t = getMessages().site;

export const SOURCE_URL = "https://github.com/renalddubus/code6-arcade";

export function SiteFrame({ children }: { children: ReactNode }) {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link href="/" className={styles.brand}>
          code6 <span>arcade</span>
        </Link>
        <span className={styles.tagline}>{t.tagline}</span>
      </header>
      {children}
      <footer className={styles.footer}>
        <a href={SOURCE_URL}>{t.source}</a>
        <Link href="/privacy">{t.privacy}</Link>
        <span>Apache-2.0</span>
        <span data-testid="version">{versionLabel(appVersion())}</span>
      </footer>
    </main>
  );
}
