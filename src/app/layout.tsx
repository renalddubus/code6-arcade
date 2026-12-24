import type { Metadata, Viewport } from "next";
import { getMessages } from "@/i18n";
import { I18nProvider } from "@/i18n/client";
import { requestLocale } from "@/i18n/server";
import { jetbrainsMono, silkscreen } from "./fonts";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = getMessages(await requestLocale()).site;
  return {
    metadataBase: new URL(process.env.PUBLIC_URL ?? "https://arcade.code6.cloud"),
    title: { default: t.name, template: `%s · ${t.name}` },
    description: t.description,
    applicationName: t.name,
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Pages stay zoomable; double-tap zoom is suppressed only on the game surface (touch-action).
  viewportFit: "cover",
  themeColor: "#000000",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // The server renders in the browser's language; a language chosen on the device is applied by I18nProvider.
  const locale = await requestLocale();
  return (
    <html lang={locale} className={`${silkscreen.variable} ${jetbrainsMono.variable}`}>
      <body>
        <I18nProvider initial={locale}>{children}</I18nProvider>
      </body>
    </html>
  );
}
