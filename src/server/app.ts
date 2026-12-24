import { findGame, sims } from "@/games/registry";
import { isCurrent } from "@/games/schedule";
import type { ArcadeDeps } from "./arcade";
import { LIMITS, readConfig } from "./config";
import { getDb } from "./db";
import { RateLimiter } from "./rate-limit";
import { cloudflareVerifier, skipVerifier, type TurnstileVerifier } from "./turnstile";

function turnstileVerifier(): TurnstileVerifier {
  const config = readConfig();
  if (config.turnstileSecretKey) return cloudflareVerifier(config.turnstileSecretKey);
  if (config.production) {
    // Fail closed: without a secret, no score is recorded in production.
    console.error("TURNSTILE_SECRET_KEY is not set: every score submission will be refused.");
    return async () => false;
  }
  console.warn("TURNSTILE_SECRET_KEY is not set: Turnstile is skipped (development only).");
  return skipVerifier;
}

let deps: ArcadeDeps | null = null;

/** Application-wide dependencies for the API routes. */
export function arcade(): ArcadeDeps {
  deps ??= {
    db: getDb(),
    sims,
    now: () => Date.now(),
    isRanked: (game, now) => {
      const meta = findGame(game);
      return meta !== undefined && isCurrent(meta, new Date(now), process.env.FEATURED_GAME);
    },
    verifyTurnstile: turnstileVerifier(),
    sessionLimiter: new RateLimiter(LIMITS.sessionsPerWindow, LIMITS.rateWindowMs),
    runLimiter: new RateLimiter(LIMITS.runsPerWindow, LIMITS.rateWindowMs),
  };
  return deps;
}

/** For tests: forget the dependencies so the next call rebuilds them. */
export function resetArcade(): void {
  deps = null;
}
