import { LIMITS, readConfig } from "./config";
import { clientIp } from "./client-ip";

export function requestIp(request: Request): string {
  return clientIp(request.headers, readConfig().clientIpHeader);
}

/**
 * Parses a JSON body, refusing anything larger than LIMITS.maxBodyBytes.
 * The body is read chunk by chunk and dropped as soon as it grows too large,
 * so a request without (or with a false) content-length cannot fill memory.
 */
export async function readJson(request: Request): Promise<unknown> {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > LIMITS.maxBodyBytes) return null;
  const text = await readText(request, LIMITS.maxBodyBytes);
  if (text === null) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** The body as UTF-8 text, or null when it exceeds `maxBytes`. */
async function readText(request: Request, maxBytes: number): Promise<string | null> {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
