import { createHash, randomBytes, randomInt } from "node:crypto";
import { replay, TICK_RATE, type AnyGameSim } from "@/engine/sim";
import { LIMITS } from "./config";
import type { Database } from "./db";
import type { RateLimiter } from "./rate-limit";
import type { TurnstileVerifier } from "./turnstile";

export interface ArcadeDeps {
  db: Database;
  sims: Readonly<Record<string, AnyGameSim>>;
  now: () => number;
  /** True while the game's leaderboard is open (see isCurrent in @/games/schedule). */
  isRanked: (game: string, now: number) => boolean;
  verifyTurnstile: TurnstileVerifier;
  sessionLimiter: RateLimiter;
  runLimiter: RateLimiter;
}

export type ArcadeError =
  | "unknown-game"
  | "rate-limited"
  | "leaderboard-closed"
  | "bad-request"
  | "captcha-failed"
  | "invalid-token"
  | "outdated-version"
  | "invalid-presses"
  | "presses-after-end"
  | "too-fast";

const STATUS: Record<ArcadeError, number> = {
  "unknown-game": 404,
  "rate-limited": 429,
  "leaderboard-closed": 410,
  "bad-request": 400,
  "captcha-failed": 403,
  "invalid-token": 403,
  "outdated-version": 409,
  "invalid-presses": 422,
  "presses-after-end": 422,
  "too-fast": 422,
};

export type Failure = { ok: false; status: number; error: ArcadeError };

function fail(error: ArcadeError): Failure {
  return { ok: false, status: STATUS[error], error };
}

export interface GameStats {
  best: number;
  gamesPlayed: number;
}

export interface NewSession {
  ok: true;
  token: string;
  seed: number;
  expiresAt: number;
}

export interface RunResult extends GameStats {
  ok: true;
  score: number;
  ticks: number;
  /** True when this run set a new world best. */
  record: boolean;
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Starts a game: returns a one-time token and the seed to play with. */
export function createSession(deps: ArcadeDeps, game: string, ip: string): NewSession | Failure {
  const sim = deps.sims[game];
  if (!sim) return fail("unknown-game");
  const now = deps.now();
  if (!deps.isRanked(game, now)) return fail("leaderboard-closed");
  if (!deps.sessionLimiter.hit(ip, now)) return fail("rate-limited");

  const token = randomBytes(24).toString("base64url");
  const seed = randomInt(1, 0xffffffff);
  deps.db
    .prepare("INSERT INTO sessions (token_hash, game, version, seed, created_at) VALUES (?, ?, ?, ?, ?)")
    .run(hashToken(token), game, sim.version, seed, now);
  // Housekeeping: old sessions are useless once expired.
  deps.db.prepare("DELETE FROM sessions WHERE created_at < ?").run(now - LIMITS.sessionRetentionMs);

  return { ok: true, token, seed, expiresAt: now + LIMITS.sessionTtlMs };
}

interface RunBody {
  token: string;
  presses: unknown;
  turnstile: string;
}

function parseRunBody(body: unknown): RunBody | null {
  if (!body || typeof body !== "object") return null;
  const { token, presses, turnstile } = body as Record<string, unknown>;
  if (typeof token !== "string" || token.length === 0 || token.length > 128) return null;
  if (!Array.isArray(presses)) return null;
  return { token, presses, turnstile: typeof turnstile === "string" ? turnstile : "" };
}

/**
 * Validates a finished game and records it. The score is recomputed by
 * replaying the presses; anything the browser claims about the score is ignored.
 */
export async function submitRun(
  deps: ArcadeDeps,
  game: string,
  ip: string,
  body: unknown,
): Promise<RunResult | Failure> {
  const sim = deps.sims[game];
  if (!sim) return fail("unknown-game");
  // Frozen leaderboard: a game finished after closing time is not recorded.
  if (!deps.isRanked(game, deps.now())) return fail("leaderboard-closed");
  if (!deps.runLimiter.hit(ip, deps.now())) return fail("rate-limited");
  const input = parseRunBody(body);
  if (!input) return fail("bad-request");
  if (!(await deps.verifyTurnstile(input.turnstile))) return fail("captcha-failed");

  const now = deps.now();
  const tokenHash = hashToken(input.token);
  const session = deps.db
    .prepare("SELECT game, version, seed, created_at FROM sessions WHERE token_hash = ? AND used_at IS NULL")
    .get(tokenHash) as { game: string; version: number; seed: number; created_at: number } | undefined;
  if (!session || session.game !== game || now - session.created_at > LIMITS.sessionTtlMs) {
    return fail("invalid-token");
  }
  // Burn the token before the replay, atomically: a second submission loses the race.
  const burned = deps.db
    .prepare("UPDATE sessions SET used_at = ? WHERE token_hash = ? AND used_at IS NULL")
    .run(now, tokenHash);
  if (burned.changes !== 1) return fail("invalid-token");
  if (session.version !== sim.version) return fail("outdated-version");

  const result = replay(sim, session.seed, input.presses);
  if (!result.ok) return fail(result.reason);

  // A game cannot be played faster than real time.
  const minimumMs = Math.floor((result.ticks * 1000) / TICK_RATE);
  if (now - session.created_at + LIMITS.durationToleranceMs < minimumMs) return fail("too-fast");

  return record(deps.db, game, sim.version, result.score, result.ticks, now);
}

function record(
  db: Database,
  game: string,
  version: number,
  score: number,
  ticks: number,
  now: number,
): RunResult {
  db.exec("BEGIN IMMEDIATE");
  try {
    const previous = getStats(db, game);
    db.prepare("INSERT INTO runs (game, version, score, ticks, created_at) VALUES (?, ?, ?, ?, ?)").run(
      game,
      version,
      score,
      ticks,
      now,
    );
    db.prepare(
      `INSERT INTO game_stats (game, best_score, best_at, games_played) VALUES (?, ?, ?, 1)
       ON CONFLICT (game) DO UPDATE SET
         games_played = games_played + 1,
         best_at = CASE WHEN excluded.best_score > best_score THEN excluded.best_at ELSE best_at END,
         best_score = max(best_score, excluded.best_score)`,
    ).run(game, score, now);
    db.exec("COMMIT");
    const stats = getStats(db, game);
    return { ok: true, score, ticks, record: score > previous.best, ...stats };
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function getStats(db: Database, game: string): GameStats {
  const row = db.prepare("SELECT best_score, games_played FROM game_stats WHERE game = ?").get(game) as
    { best_score: number; games_played: number } | undefined;
  return { best: row?.best_score ?? 0, gamesPlayed: row?.games_played ?? 0 };
}
