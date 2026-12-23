import { findGame } from "@/games/registry";
import { getStats } from "@/server/arcade";
import { arcade } from "@/server/app";
import { json } from "@/server/http";

export const runtime = "nodejs";

/** World best and number of games played. */
export async function GET(_request: Request, { params }: { params: Promise<{ game: string }> }) {
  const { game } = await params;
  if (!findGame(game)) return json({ error: "unknown-game" }, 404);
  return json(getStats(arcade().db, game));
}
