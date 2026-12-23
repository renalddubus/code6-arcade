const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export type TurnstileVerifier = (token: string) => Promise<boolean>;

/**
 * Checks a Turnstile token with Cloudflare. The client IP is not sent:
 * Cloudflare does not need it to validate the token.
 */
export function cloudflareVerifier(secret: string, fetchImpl: typeof fetch = fetch): TurnstileVerifier {
  return async (token) => {
    if (!token || token.length > 2048) return false;
    try {
      const response = await fetchImpl(VERIFY_URL, {
        method: "POST",
        body: new URLSearchParams({ secret, response: token }),
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) return false;
      const result = (await response.json()) as { success?: unknown };
      return result.success === true;
    } catch {
      return false;
    }
  };
}

/** Accepts everything: only used in development when no secret is configured. */
export const skipVerifier: TurnstileVerifier = async () => true;
