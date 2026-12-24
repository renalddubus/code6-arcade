import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { POST as postRun } from "@/app/api/games/[game]/runs/route";
import { POST as postSession } from "@/app/api/games/[game]/sessions/route";
import { GET as getStatsRoute } from "@/app/api/games/[game]/stats/route";
import { flipSim } from "@/games/flip/sim";
import { resetArcade } from "@/server/app";
import { closeDb } from "@/server/db";
import { playScripted } from "../helpers/determinism";

// Cloudflare's official test secrets: "1x…" always passes, "2x…" always fails.
const PASS_SECRET = "1x0000000000000000000000000000000AA";
const FAIL_SECRET = "2x0000000000000000000000000000000AA";
/** While Flip's leaderboard is open (it closes on 2027-01-04). */
const NOW = new Date("2026-12-28T12:00:00Z");

let dataDir: string;

beforeAll(() => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "arcade-api-"));
  vi.stubEnv("DATA_DIR", dataDir);
  vi.stubEnv("TURNSTILE_SECRET_KEY", PASS_SECRET);
  // Offline stand-in for Cloudflare's siteverify, honouring the test secrets.
  vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
    const secret = new URLSearchParams(String(init.body)).get("secret");
    return Response.json({ success: secret === PASS_SECRET });
  });
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.setSystemTime(NOW);
});

afterAll(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  closeDb();
  resetArcade();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

const params = (game: string) => ({ params: Promise.resolve({ game }) });

function post(url: string, body?: unknown, ip = "192.0.2.10") {
  return new Request(`http://localhost${url}`, {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": ip },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function startSession(game = "flip") {
  const response = await postSession(post(`/api/games/${game}/sessions`), params(game));
  return { response, body: (await response.json()) as { token: string; seed: number; error?: string } };
}

describe("API", () => {
  it("plays a full game: session, submission, stats", async () => {
    const { response, body: session } = await startSession();
    expect(response.status).toBe(201);
    expect(response.headers.get("cache-control")).toBe("no-store");

    const played = playScripted(flipSim, session.seed, (tick) => tick % 41 === 7);
    vi.setSystemTime(Date.now() + Math.ceil((played.ticks * 1000) / 60));

    const run = await postRun(
      post("/api/games/flip/runs", { token: session.token, presses: played.presses, turnstile: "t" }),
      params("flip"),
    );
    expect(run.status).toBe(200);
    expect(await run.json()).toEqual({
      score: played.score,
      ticks: played.ticks,
      record: played.score > 0,
      best: played.score,
      gamesPlayed: 1,
    });

    const stats = await getStatsRoute(new Request("http://localhost/api/games/flip/stats"), params("flip"));
    expect(await stats.json()).toEqual({ best: played.score, gamesPlayed: 1 });
    expect(fs.existsSync(path.join(dataDir, "arcade.sqlite"))).toBe(true);
  });

  it("keeps a past game playable but unranked once its leaderboard is frozen", async () => {
    const { body } = await startSession();
    vi.setSystemTime(new Date("2027-01-04T00:00:30Z"));
    const run = await postRun(
      post("/api/games/flip/runs", { token: body.token, presses: [], turnstile: "t" }),
      params("flip"),
    );
    expect(run.status).toBe(410);
    expect(await run.json()).toMatchObject({ error: "leaderboard-closed" });
    expect((await startSession()).response.status).toBe(410);
  });

  it("answers 404 for unknown games", async () => {
    expect((await startSession("nope")).response.status).toBe(404);
    const stats = await getStatsRoute(new Request("http://localhost/api/games/nope/stats"), params("nope"));
    expect(stats.status).toBe(404);
  });

  it("rejects a reused token and an impossible duration", async () => {
    const { body: session } = await startSession();
    const played = playScripted(flipSim, session.seed, (tick) => tick % 41 === 7);
    const body = { token: session.token, presses: played.presses, turnstile: "t" };

    const tooFast = await postRun(post("/api/games/flip/runs", body), params("flip"));
    expect(tooFast.status).toBe(422);
    expect(await tooFast.json()).toEqual({ error: "too-fast" });

    // The token was burned by the first attempt.
    vi.setSystemTime(Date.now() + 10 * 60_000);
    const reused = await postRun(post("/api/games/flip/runs", body), params("flip"));
    expect(reused.status).toBe(403);
    expect(await reused.json()).toEqual({ error: "invalid-token" });
  });

  it("rejects invalid JSON and oversized bodies", async () => {
    const bad = new Request("http://localhost/api/games/flip/runs", { method: "POST", body: "{nope" });
    expect((await postRun(bad, params("flip"))).status).toBe(400);
    const huge = post("/api/games/flip/runs", { token: "x", presses: new Array(40_000).fill(1) });
    expect((await postRun(huge, params("flip"))).status).toBe(400);
  });

  it("rejects submissions when Turnstile fails", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", FAIL_SECRET);
    resetArcade();
    try {
      const { body: session } = await startSession();
      vi.setSystemTime(Date.now() + 60_000);
      const run = await postRun(
        post("/api/games/flip/runs", { token: session.token, presses: [], turnstile: "t" }),
        params("flip"),
      );
      expect(run.status).toBe(403);
      expect(await run.json()).toEqual({ error: "captcha-failed" });
    } finally {
      vi.stubEnv("TURNSTILE_SECRET_KEY", PASS_SECRET);
      resetArcade();
    }
  });

  it("refuses every submission in production without a secret (fail closed)", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    vi.stubEnv("NODE_ENV", "production");
    resetArcade();
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const { body: session } = await startSession();
      vi.setSystemTime(Date.now() + 60_000);
      const run = await postRun(
        post("/api/games/flip/runs", { token: session.token, presses: [], turnstile: "" }),
        params("flip"),
      );
      expect(run.status).toBe(403);
      expect(errors).toHaveBeenCalled();
    } finally {
      errors.mockRestore();
      vi.stubEnv("NODE_ENV", "test");
      vi.stubEnv("TURNSTILE_SECRET_KEY", PASS_SECRET);
      resetArcade();
    }
  });
});

describe("request size", () => {
  it("counts bytes, not characters", async () => {
    // 30k three-byte characters: under 64 KiB in UTF-16 code units, over it in bytes.
    const body = JSON.stringify({ token: "x", presses: [], turnstile: "€".repeat(30_000) });
    expect(body.length).toBeLessThan(64 * 1024);
    const request = new Request("http://localhost/api/games/flip/runs", { method: "POST", body });
    const response = await postRun(request, params("flip"));
    expect(response.status).toBe(400);
  });

  it("stops reading a streamed body without content-length once it is too large", async () => {
    let sent = 0;
    const chunk = new Uint8Array(16 * 1024).fill(0x20);
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        // Would stream 10 MiB if read to the end.
        if (sent >= 10 * 1024 * 1024) return controller.close();
        sent += chunk.byteLength;
        controller.enqueue(chunk);
      },
    });
    const request = new Request("http://localhost/api/games/flip/runs", {
      method: "POST",
      body,
      duplex: "half",
    } as RequestInit);
    expect(request.headers.get("content-length")).toBeNull();
    const response = await postRun(request, params("flip"));
    expect(response.status).toBe(400);
    expect(sent).toBeLessThan(256 * 1024);
  });
});
