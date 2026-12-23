import { createSession } from "@/server/arcade";
import { arcade } from "@/server/app";
import { json, requestIp } from "@/server/http";

export const runtime = "nodejs";

/** Starts a game: returns a one-time token and a seed. */
export async function POST(request: Request, { params }: { params: Promise<{ game: string }> }) {
  const { game } = await params;
  const result = createSession(arcade(), game, requestIp(request));
  if (!result.ok) return json({ error: result.error }, result.status);
  return json({ token: result.token, seed: result.seed, expiresAt: result.expiresAt }, 201);
}
