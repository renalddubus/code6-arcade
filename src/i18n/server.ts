// Server only: reads the request headers.
import { headers } from "next/headers";
import { negotiateLocale, type Locale } from "./index";

/**
 * The locale for server rendering, from the browser's Accept-Language header.
 * A language chosen in the picker is stored on the device and applied in the browser.
 */
export async function requestLocale(): Promise<Locale> {
  return negotiateLocale((await headers()).get("accept-language"));
}
