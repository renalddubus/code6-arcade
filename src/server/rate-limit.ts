import { createHmac, randomBytes } from "node:crypto";

/**
 * Fixed-window rate limiter kept in memory. Keys are HMAC'd with a random
 * per-process secret, so raw IP addresses are never stored, not even in memory,
 * and cannot be recovered after a restart.
 */
export class RateLimiter {
  private readonly secret = randomBytes(32);
  private readonly windows = new Map<string, { start: number; count: number }>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}

  /** Records a hit and returns false when the key is over its limit. */
  hit(key: string, now: number): boolean {
    const id = createHmac("sha256", this.secret).update(key).digest("base64url");
    const current = this.windows.get(id);
    if (!current || now - current.start >= this.windowMs) {
      this.windows.set(id, { start: now, count: 1 });
      this.prune(now);
      return true;
    }
    current.count++;
    return current.count <= this.limit;
  }

  private prune(now: number): void {
    if (this.windows.size < 10_000) return;
    for (const [id, window] of this.windows) {
      if (now - window.start >= this.windowMs) this.windows.delete(id);
    }
  }
}
