import type { Metadata } from "next";
import { SiteFrame } from "@/components/SiteFrame";
import { getMessages } from "@/i18n";
import styles from "../page.module.css";

const t = getMessages().privacy;

export const metadata: Metadata = { title: t.title };

export default function Privacy() {
  return (
    <SiteFrame>
      <h1 className={styles.title}>{t.title}</h1>
      <div className={styles.prose}>
        {t.body.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </SiteFrame>
  );
}
