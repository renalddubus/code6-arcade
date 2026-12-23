import { submitRun } from "@/server/arcade";
import { arcade } from "@/server/app";
import { json, readJson, requestIp } from "@/server/http";

export const runtime = "nodejs";

/** Submits a finished game: { token, presses, turnstile }. The server replays it. */
export async function POST(request: Request, { params }: { params: Promise<{ game: string }> }) {
  const { game } = await params;
  const result = await submitRun(arcade(), game, requestIp(request), await readJson(request));
  if (!result.ok) return json({ error: result.error }, result.status);
  const { score, ticks, record, best, gamesPlayed } = result;
  return json({ score, ticks, record, best, gamesPlayed });
}
