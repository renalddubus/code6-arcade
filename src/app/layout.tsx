import type { Metadata, Viewport } from "next";
import { defaultLocale, getMessages } from "@/i18n";
import "./globals.css";

const t = getMessages().site;

export const metadata: Metadata = {
  metadataBase: new URL(process.env.PUBLIC_URL ?? "https://arcade.code6.cloud"),
  title: { default: t.name, template: `%s · ${t.name}` },
  description: t.description,
  applicationName: t.name,
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // No pinch or double-tap zoom while playing: the whole page is a game controller.
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#0b0d17",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang={defaultLocale}>
      <body>{children}</body>
    </html>
  );
}
