import path from "node:path";

/** Server configuration, read from the environment (see .env.example). */
export interface ServerConfig {
  dataDir: string;
  turnstileSiteKey: string | undefined;
  turnstileSecretKey: string | undefined;
  /** Header holding the client IP set by the reverse proxy (Cloudflare: cf-connecting-ip). */
  clientIpHeader: string;
  production: boolean;
}

export function readConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  return {
    dataDir: path.resolve(env.DATA_DIR || "./data"),
    turnstileSiteKey: env.TURNSTILE_SITE_KEY || undefined,
    turnstileSecretKey: env.TURNSTILE_SECRET_KEY || undefined,
    clientIpHeader: (env.CLIENT_IP_HEADER || "cf-connecting-ip").toLowerCase(),
    production: env.NODE_ENV === "production",
  };
}

/** Limits applied to every game. */
export const LIMITS = {
  /** A session must be submitted within this delay. */
  sessionTtlMs: 30 * 60 * 1000,
  /** Sessions are deleted after this delay, used or not. */
  sessionRetentionMs: 24 * 60 * 60 * 1000,
  /**
   * Wall-clock tolerance when checking that a game lasted at least as long
   * as its ticks: covers network latency and clock jitter.
   */
  durationToleranceMs: 2000,
  /** Requests per IP and per window. */
  sessionsPerWindow: 60,
  runsPerWindow: 40,
  rateWindowMs: 10 * 60 * 1000,
  /** Largest accepted request body, in bytes. */
  maxBodyBytes: 64 * 1024,
} as const;
