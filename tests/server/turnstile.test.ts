import { describe, expect, it } from "vitest";
import { clientIp } from "@/server/client-ip";
import { RateLimiter } from "@/server/rate-limit";
import { cloudflareVerifier } from "@/server/turnstile";

const reply = (body: unknown, status = 200) =>
  (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

describe("turnstile", () => {
  it("accepts only a successful verification", async () => {
    expect(await cloudflareVerifier("s", reply({ success: true }))("token")).toBe(true);
    expect(await cloudflareVerifier("s", reply({ success: false }))("token")).toBe(false);
    expect(await cloudflareVerifier("s", reply({ success: true }, 500))("token")).toBe(false);
    const broken = (async () => {
      throw new Error("network");
    }) as unknown as typeof fetch;
    expect(await cloudflareVerifier("s", broken)("token")).toBe(false);
  });

  it("does not call Cloudflare without a token", async () => {
    let called = false;
    const spy = (async () => {
      called = true;
      return new Response("{}");
    }) as unknown as typeof fetch;
    expect(await cloudflareVerifier("s", spy)("")).toBe(false);
    expect(called).toBe(false);
  });

  it("sends the secret and the token, not the IP", async () => {
    let sent = "";
    const spy = (async (_url: string, init: RequestInit) => {
      sent = String(init.body);
      return new Response(JSON.stringify({ success: true }));
    }) as unknown as typeof fetch;
    await cloudflareVerifier("secret", spy)("tok");
    expect(new URLSearchParams(sent).get("secret")).toBe("secret");
    expect(new URLSearchParams(sent).get("response")).toBe("tok");
    expect(new URLSearchParams(sent).has("remoteip")).toBe(false);
  });
});

describe("client ip and rate limit", () => {
  it("prefers the proxy header", () => {
    const headers = new Headers({ "cf-connecting-ip": "1.1.1.1", "x-forwarded-for": "2.2.2.2, 3.3.3.3" });
    expect(clientIp(headers, "cf-connecting-ip")).toBe("1.1.1.1");
    expect(clientIp(new Headers({ "x-forwarded-for": "2.2.2.2, 3.3.3.3" }), "cf-connecting-ip")).toBe(
      "2.2.2.2",
    );
    expect(clientIp(new Headers(), "cf-connecting-ip")).toBe("unknown");
  });

  it("counts per key and per window", () => {
    const limiter = new RateLimiter(2, 1000);
    expect([limiter.hit("a", 0), limiter.hit("a", 1), limiter.hit("a", 2)]).toEqual([true, true, false]);
    expect(limiter.hit("b", 2)).toBe(true);
    expect(limiter.hit("a", 1000)).toBe(true);
  });
});
