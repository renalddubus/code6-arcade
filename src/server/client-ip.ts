/**
 * Client IP as seen by the reverse proxy. The app must only be reachable
 * through that proxy (Cloudflare), otherwise the header can be forged.
 */
export function clientIp(headers: Headers, header: string): string {
  const direct = headers.get(header)?.trim();
  if (direct) return direct;
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "unknown";
}
