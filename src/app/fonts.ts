import localFont from "next/font/local";

/*
 * Self-hosted fonts, both under the SIL Open Font License (see fonts/*-OFL.txt),
 * subset to Latin for en, fr, es and de.
 */

/** Silkscreen: the pixel display face, for titles, labels and numbers. */
export const silkscreen = localFont({
  src: [
    { path: "./fonts/Silkscreen-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Silkscreen-Bold.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
  variable: "--font-pixel",
});

/** JetBrains Mono (variable weight): running text. */
export const jetbrainsMono = localFont({
  src: "./fonts/JetBrainsMono.woff2",
  weight: "100 800",
  style: "normal",
  display: "swap",
  variable: "--font-mono",
});
