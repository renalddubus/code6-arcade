/** Minimal client for Cloudflare Turnstile, loaded only when a site key is configured. */

interface TurnstileOptions {
  sitekey: string;
  execution: "render" | "execute";
  appearance: "always" | "execute" | "interaction-only";
  callback: (token: string) => void;
  "error-callback": () => void;
  "expired-callback": () => void;
}

interface TurnstileApi {
  render(container: HTMLElement, options: TurnstileOptions): string;
  execute(widgetId: string): void;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let scriptPromise: Promise<TurnstileApi> | null = null;

function loadScript(): Promise<TurnstileApi> {
  scriptPromise ??= new Promise<TurnstileApi>((resolve, reject) => {
    if (window.turnstile) return resolve(window.turnstile);
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile")));
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("turnstile script failed to load"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/**
 * An invisible widget: Cloudflare shows a challenge only if it has doubts.
 * `token()` asks for a fresh single-use token.
 */
export class TurnstileWidget {
  private widgetId: string | null = null;
  private used = false;
  private pending: { resolve: (token: string) => void; reject: (error: Error) => void } | null = null;

  constructor(
    private readonly container: HTMLElement,
    private readonly siteKey: string,
  ) {
    // Load early so the first submission is quick.
    void loadScript().catch(() => {});
  }

  /** A newer request cancels the pending one, so callbacks never cross. */
  async token(): Promise<string> {
    const api = await loadScript();
    this.pending?.reject(new Error("turnstile superseded"));
    return new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => settle(null, new Error("turnstile timeout")), 60_000);
      const settle = (token: string | null, error?: Error) => {
        clearTimeout(timer);
        this.pending = null;
        if (token) resolve(token);
        else reject(error ?? new Error("turnstile failed"));
      };
      this.pending = { resolve: (token) => settle(token), reject: (error) => settle(null, error) };

      if (this.widgetId === null) {
        this.widgetId = api.render(this.container, {
          sitekey: this.siteKey,
          execution: "execute",
          appearance: "interaction-only",
          callback: (token) => this.pending?.resolve(token),
          "error-callback": () => this.pending?.reject(new Error("turnstile error")),
          "expired-callback": () => this.pending?.reject(new Error("turnstile expired")),
        });
      } else if (this.used) {
        api.reset(this.widgetId);
      }
      this.used = true;
      api.execute(this.widgetId);
    });
  }

  destroy(): void {
    if (this.widgetId !== null) window.turnstile?.remove(this.widgetId);
    this.widgetId = null;
    this.pending = null;
  }
}
