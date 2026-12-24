import { beforeEach, describe, expect, it } from "vitest";
import { replay, type AnyGameSim } from "@/engine/sim";
import { flipSim } from "@/games/flip/sim";
import { createSession, getStats, hashToken, submitRun, type ArcadeDeps } from "@/server/arcade";
import { LIMITS } from "@/server/config";
import { migrate, openDatabase } from "@/server/db";
import { RateLimiter } from "@/server/rate-limit";
import { counterGame } from "../helpers/counter-game";
import { playScripted } from "../helpers/determinism";

const IP = "203.0.113.7";

let clock: number;
let captchaOk: boolean;
let ranked: boolean;
let deps: ArcadeDeps;

beforeEach(() => {
  clock = 1_800_000_000_000;
  captchaOk = true;
  ranked = true;
  deps = {
    db: openDatabase(":memory:"),
    sims: { flip: flipSim as AnyGameSim, counter: counterGame as AnyGameSim },
    now: () => clock,
    isRanked: () => ranked,
    verifyTurnstile: async (token) => captchaOk && token === "ok",
    sessionLimiter: new RateLimiter(LIMITS.sessionsPerWindow, LIMITS.rateWindowMs),
    runLimiter: new RateLimiter(LIMITS.runsPerWindow, LIMITS.rateWindowMs),
  };
});

/** Starts a session and plays it honestly with a scripted pattern. */
function playHonestly(pressEvery = 41) {
  const session = createSession(deps, "flip", IP);
  if (!session.ok) throw new Error(session.error);
  const played = playScripted(flipSim, session.seed, (tick) => tick % pressEvery === 7);
  return { session, played };
}

function waitFor(ticks: number) {
  clock += Math.ceil((ticks * 1000) / 60);
}

describe("sessions", () => {
  it("issues a token and a seed, and stores only the token hash", () => {
    const session = createSession(deps, "flip", IP);
    expect(session.ok).toBe(true);
    if (!session.ok) return;
    expect(session.token).toMatch(/^[\w-]{32}$/);
    expect(Number.isInteger(session.seed) && session.seed > 0).toBe(true);
    const rows = deps.db.prepare("SELECT * FROM sessions").all();
    expect(rows).toHaveLength(1);
    expect(rows[0]!.token_hash).toBe(hashToken(session.token));
    expect(JSON.stringify(rows)).not.toContain(session.token);
  });

  it("refuses unknown games", () => {
    expect(createSession(deps, "nope", IP)).toMatchObject({ ok: false, status: 404 });
  });

  it("limits sessions per IP without storing the IP", () => {
    for (let i = 0; i < LIMITS.sessionsPerWindow; i++) expect(createSession(deps, "flip", IP).ok).toBe(true);
    expect(createSession(deps, "flip", IP)).toMatchObject({ ok: false, error: "rate-limited", status: 429 });
    expect(createSession(deps, "flip", "198.51.100.1").ok).toBe(true);
    clock += LIMITS.rateWindowMs;
    expect(createSession(deps, "flip", IP).ok).toBe(true);
    const dump = JSON.stringify(deps.db.prepare("SELECT * FROM sessions").all());
    expect(dump).not.toContain(IP);
  });

  it("deletes old sessions", () => {
    createSession(deps, "flip", IP);
    clock += LIMITS.sessionRetentionMs + 1;
    createSession(deps, "flip", IP);
    expect(deps.db.prepare("SELECT count(*) AS n FROM sessions").get()!.n).toBe(1);
  });
});

describe("runs", () => {
  it("accepts an honest game and computes the score itself", async () => {
    const { session, played } = playHonestly();
    waitFor(played.ticks);
    const result = await submitRun(deps, "flip", IP, {
      token: session.token,
      presses: played.presses,
      turnstile: "ok",
    });
    expect(result).toMatchObject({ ok: true, score: played.score, ticks: played.ticks, gamesPlayed: 1 });
    expect(getStats(deps.db, "flip")).toEqual({ best: played.score, gamesPlayed: 1 });
  });

  it("ignores a score claimed by the browser", async () => {
    const { session, played } = playHonestly();
    waitFor(played.ticks);
    const result = await submitRun(deps, "flip", IP, {
      token: session.token,
      presses: played.presses,
      turnstile: "ok",
      score: 999_999,
    });
    expect(result).toMatchObject({ ok: true, score: played.score });
    expect(getStats(deps.db, "flip").best).toBe(played.score);
  });

  it("refuses a fake score: presses from another world do not score there", async () => {
    // A cheater records a great game on a seed of their choice...
    const fake = playScripted(flipSim, 12345, (tick) => tick % 41 === 7);
    const session = createSession(deps, "flip", IP);
    if (!session.ok) throw new Error();
    // ...and submits its presses for the seed the server issued.
    waitFor(flipSim.maxTicks);
    const result = await submitRun(deps, "flip", IP, {
      token: session.token,
      presses: fake.presses,
      turnstile: "ok",
    });
    const truth = replay(flipSim, session.seed, fake.presses);
    if (result.ok) {
      expect(truth.ok && result.score).toBe(truth.ok ? truth.score : -1);
    } else {
      expect(result.error).toBe("presses-after-end");
    }
  });

  it("refuses a reused token", async () => {
    const { session, played } = playHonestly();
    waitFor(played.ticks);
    const body = { token: session.token, presses: played.presses, turnstile: "ok" };
    expect((await submitRun(deps, "flip", IP, body)).ok).toBe(true);
    expect(await submitRun(deps, "flip", IP, body)).toMatchObject({ ok: false, error: "invalid-token" });
    expect(getStats(deps.db, "flip").gamesPlayed).toBe(1);
  });

  it("refuses concurrent submissions of the same token", async () => {
    const { session, played } = playHonestly();
    waitFor(played.ticks);
    const body = { token: session.token, presses: played.presses, turnstile: "ok" };
    const results = await Promise.all([submitRun(deps, "flip", IP, body), submitRun(deps, "flip", IP, body)]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
  });

  it("refuses a game played faster than real time", async () => {
    const { session, played } = playHonestly();
    expect(played.ticks).toBeGreaterThan(4 * 60);
    clock += Math.floor((played.ticks * 1000) / 60) - LIMITS.durationToleranceMs - 500;
    const result = await submitRun(deps, "flip", IP, {
      token: session.token,
      presses: played.presses,
      turnstile: "ok",
    });
    expect(result).toMatchObject({ ok: false, error: "too-fast", status: 422 });
  });

  it("refuses expired and unknown tokens", async () => {
    const { session, played } = playHonestly();
    clock += LIMITS.sessionTtlMs + 1;
    const body = { token: session.token, presses: played.presses, turnstile: "ok" };
    expect(await submitRun(deps, "flip", IP, body)).toMatchObject({ error: "invalid-token" });
    expect(await submitRun(deps, "flip", IP, { ...body, token: "made-up" })).toMatchObject({
      error: "invalid-token",
    });
  });

  it("refuses a token issued for another game", async () => {
    const session = createSession(deps, "counter", IP);
    if (!session.ok) throw new Error();
    clock += 60_000;
    const result = await submitRun(deps, "flip", IP, { token: session.token, presses: [], turnstile: "ok" });
    expect(result).toMatchObject({ error: "invalid-token" });
  });

  it("refuses malformed bodies and presses", async () => {
    const { session } = playHonestly();
    clock += 60_000;
    for (const body of [null, "x", {}, { token: session.token }, { token: 1, presses: [] }]) {
      expect(await submitRun(deps, "flip", IP, body)).toMatchObject({ error: "bad-request", status: 400 });
    }
    expect(
      await submitRun(deps, "flip", IP, { token: session.token, presses: [5, 3], turnstile: "ok" }),
    ).toMatchObject({ error: "invalid-presses", status: 422 });
  });

  it("refuses presses after the end of the game", async () => {
    const session = createSession(deps, "flip", IP);
    if (!session.ok) throw new Error();
    clock += 60_000;
    const result = await submitRun(deps, "flip", IP, {
      token: session.token,
      presses: [flipSim.maxTicks - 1],
      turnstile: "ok",
    });
    expect(result).toMatchObject({ error: "presses-after-end" });
  });

  it("refuses a failed Turnstile check without burning the token", async () => {
    const { session, played } = playHonestly();
    waitFor(played.ticks);
    const body = { token: session.token, presses: played.presses, turnstile: "ok" };
    captchaOk = false;
    expect(await submitRun(deps, "flip", IP, body)).toMatchObject({ error: "captcha-failed", status: 403 });
    captchaOk = true;
    expect((await submitRun(deps, "flip", IP, body)).ok).toBe(true);
  });

  it("refuses sessions created for an older version of the rules", async () => {
    const { session, played } = playHonestly();
    waitFor(played.ticks);
    deps.sims = { ...deps.sims, flip: { ...flipSim, version: flipSim.version + 1 } as AnyGameSim };
    const result = await submitRun(deps, "flip", IP, {
      token: session.token,
      presses: played.presses,
      turnstile: "ok",
    });
    expect(result).toMatchObject({ error: "outdated-version", status: 409 });
  });

  it("keeps the best score and counts every validated game", async () => {
    const scores: number[] = [];
    for (const every of [41, 29, 53]) {
      const { session, played } = playHonestly(every);
      waitFor(played.ticks);
      const result = await submitRun(deps, "flip", IP, {
        token: session.token,
        presses: played.presses,
        turnstile: "ok",
      });
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.record).toBe(played.score > Math.max(0, ...scores));
      scores.push(played.score);
    }
    // A session that is never submitted does not count.
    createSession(deps, "flip", IP);
    expect(getStats(deps.db, "flip")).toEqual({ best: Math.max(...scores), gamesPlayed: 3 });
    expect(getStats(deps.db, "counter")).toEqual({ best: 0, gamesPlayed: 0 });
  });

  it("records nothing once the leaderboard is frozen", async () => {
    const { session, played } = playHonestly();
    waitFor(played.ticks);
    ranked = false;
    const result = await submitRun(deps, "flip", IP, {
      token: session.token,
      presses: played.presses,
      turnstile: "ok",
    });
    expect(result).toMatchObject({ error: "leaderboard-closed", status: 410 });
    expect(createSession(deps, "flip", IP)).toMatchObject({ error: "leaderboard-closed", status: 410 });
    expect(getStats(deps.db, "flip")).toEqual({ best: 0, gamesPlayed: 0 });
  });

  it("limits submissions per IP", async () => {
    for (let i = 0; i < LIMITS.runsPerWindow; i++) await submitRun(deps, "flip", IP, null);
    expect(await submitRun(deps, "flip", IP, null)).toMatchObject({ error: "rate-limited", status: 429 });
  });
});

describe("migrations", () => {
  it("are applied once", () => {
    expect(migrate(deps.db)).toEqual([]);
    expect(
      deps.db
        .prepare("SELECT id FROM schema_migrations")
        .all()
        .map((r) => r.id),
    ).toEqual([1]);
  });

  it("roll back a failing migration", () => {
    const bad = [{ id: 99, name: "bad", sql: "CREATE TABLE ok_table (x INTEGER); NOT SQL;" }];
    expect(() => migrate(deps.db, bad)).toThrow();
    const tables = deps.db.prepare("SELECT name FROM sqlite_master WHERE name = 'ok_table'").all();
    expect(tables).toHaveLength(0);
  });
});
