/** Browser side of the arcade API. */

export interface Session {
  token: string;
  seed: number;
  expiresAt: number;
}

export interface Stats {
  best: number;
  gamesPlayed: number;
}

export type RunResponse =
  | { ok: true; score: number; record: boolean; best: number; gamesPlayed: number }
  | { ok: false; error: string };

/** World stats only grow: keep the larger values, whatever order answers arrive in. */
export function mergeStats(previous: Stats, next: Stats): Stats {
  return {
    best: Math.max(previous.best, next.best),
    gamesPlayed: Math.max(previous.gamesPlayed, next.gamesPlayed),
  };
}

async function createSession(game: string): Promise<Session | null> {
  try {
    const response = await fetch(`/api/games/${game}/sessions`, { method: "POST" });
    if (!response.ok) return null;
    return (await response.json()) as Session;
  } catch {
    return null;
  }
}

/** Keeps one session ready so a new game starts without waiting for the network. */
export class SessionPool {
  private next: Promise<Session | null> | null = null;

  constructor(private readonly game: string) {}

  prefetch(): void {
    this.next ??= createSession(this.game);
  }

  /** A fresh session, or null when the server is unreachable (the game is then unranked). */
  async take(): Promise<Session | null> {
    this.prefetch();
    let session = await this.next;
    this.next = null;
    // Too close to expiry for a long game: get a new one.
    if (session && session.expiresAt - Date.now() < 5 * 60_000) session = await createSession(this.game);
    return session;
  }
}

export async function submitRun(
  game: string,
  body: { token: string; presses: number[]; turnstile: string },
): Promise<RunResponse> {
  try {
    const response = await fetch(`/api/games/${game}/runs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await response.json()) as Record<string, unknown>;
    if (!response.ok) return { ok: false, error: String(data.error ?? response.status) };
    return { ok: true, ...(data as Omit<Extract<RunResponse, { ok: true }>, "ok">) };
  } catch {
    return { ok: false, error: "network" };
  }
}
