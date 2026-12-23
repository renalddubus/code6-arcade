import { LIMITS, readConfig } from "./config";
import { clientIp } from "./client-ip";

export function requestIp(request: Request): string {
  return clientIp(request.headers, readConfig().clientIpHeader);
}

/** Parses a JSON body, refusing anything larger than LIMITS.maxBodyBytes. */
export async function readJson(request: Request): Promise<unknown> {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > LIMITS.maxBodyBytes) return null;
  const text = await request.text();
  if (Buffer.byteLength(text, "utf8") > LIMITS.maxBodyBytes) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
