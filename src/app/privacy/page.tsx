import type { Metadata } from "next";
import { PrivacyText } from "@/components/PageText";
import { SiteFrame } from "@/components/SiteFrame";
import { getMessages } from "@/i18n";
import { requestLocale } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: getMessages(await requestLocale()).privacy.title };
}

export default function Privacy() {
  return (
    <SiteFrame>
      <PrivacyText />
    </SiteFrame>
  );
}
