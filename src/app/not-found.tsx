import Link from "next/link";
import { SiteFrame } from "@/components/SiteFrame";
import { getMessages } from "@/i18n";
import styles from "./page.module.css";

const t = getMessages().notFound;

export default function NotFound() {
  return (
    <SiteFrame>
      <h1 className={styles.title}>{t.title}</h1>
      <p>
        <Link href="/">{t.back}</Link>
      </p>
    </SiteFrame>
  );
}
