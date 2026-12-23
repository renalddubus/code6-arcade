import os from "node:os";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const dataDir = path.join(os.tmpdir(), `arcade-e2e-${process.pid}`);
// Set E2E_BASE_URL to test an already running server (for example the Docker image).
const externalUrl = process.env.E2E_BASE_URL;

/** End-to-end tests against a production build: run `npm run build` first. */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: externalUrl ?? `http://localhost:${PORT}`,
    trace: "off",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testIgnore: /mobile\.spec\.ts/ },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /mobile\.spec\.ts/ },
  ],
  webServer: externalUrl
    ? undefined
    : {
        command: `npx next start -p ${PORT}`,
        url: `http://localhost:${PORT}/privacy`,
        reuseExistingServer: false,
        timeout: 60_000,
        env: {
          DATA_DIR: dataDir,
          FEATURED_GAME: "flip",
          // Cloudflare's official Turnstile test keys: always pass, invisibly.
          TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
          TURNSTILE_SECRET_KEY: "1x0000000000000000000000000000000AA",
          NEXT_TELEMETRY_DISABLED: "1",
        },
      },
});
