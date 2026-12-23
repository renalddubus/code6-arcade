import { appVersion } from "@/lib/version";
import { getDb } from "@/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Liveness and database check, used by the Docker health check. Also reports the app version. */
export function GET() {
  try {
    getDb().prepare("SELECT 1").get();
    return Response.json({ ok: true, version: appVersion() }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json(
      { ok: false, version: appVersion() },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
