import type { ReactNode } from "react";
import { appVersion, versionLabel } from "@/lib/version";
import { SiteChrome } from "./SiteChrome";

export const SOURCE_URL = "https://github.com/renalddubus/code6-arcade";

/** Page frame: header, footer and language picker around the page content. */
export function SiteFrame({ children }: { children: ReactNode }) {
  return (
    <SiteChrome version={versionLabel(appVersion())} sourceUrl={SOURCE_URL}>
      {children}
    </SiteChrome>
  );
}
