# code6 arcade

## Goal

A new one-button arcade game every week, playable on desktop and mobile, served at
https://arcade.code6.cloud. `/` is a short home screen with a Play button to the game of the week; every game keeps
its own page (`/flip`, …) and stays playable. A game's leaderboard is open from its `releaseDate`
to its `closesOn` (one week by default), then frozen. The repository is also a public showcase: keep the README polished.

## Stack

- Next.js 16 (App Router, `output: "standalone"`), React 19, TypeScript (strict).
- Games are drawn on a `<canvas>`; no game framework.
- SQLite through Node's built-in `node:sqlite` (no native dependency), stored in a Docker volume.
- Cloudflare Turnstile against bots. Docker image published to ghcr.io by GitHub Actions.
- Node 24. Tests: Vitest (unit), Playwright (end to end). ESLint (flat config) and Prettier.

## Commands

| Task       | Command                                      |
| ---------- | -------------------------------------------- |
| Install    | `npm ci`                                     |
| Dev server | `npm run dev` (http://localhost:3000)        |
| All checks | `npm run check` (lint, format, types, tests) |
| Unit tests | `npm test`                                   |
| End to end | `npm run e2e` (needs Playwright browsers)    |
| Format     | `npm run format`                             |
| Build      | `npm run build`                              |
| Docker     | `docker build -t code6-arcade .`             |

Node is not installed on the kami VM: run commands in a container, for example
`docker run --rm -it -v "$PWD":/app -w /app -u "$(id -u):$(id -g)" -e HOME=/tmp node:24-alpine npm test`,
and `mcr.microsoft.com/playwright:v1.66.1-noble` for end-to-end tests.

## Layout

- `src/engine/sim/` — deterministic code shared by browser and server: seeded RNG, fixed point,
  `GameSim` interface, `replay()`.
- `src/engine/runtime/` — browser only: fixed-step loop, one-button input, sound, canvas fit, runner.
- `src/games/<slug>/` — one folder per game: `meta.ts`, `sim.ts`, `render.ts`, `client.ts`.
- `src/games/registry.ts` and `client-registry.ts` — the list of games.
- `src/app/` — pages and API routes (`api/games/[game]/sessions|runs|stats`).
  Site icons use Next.js file conventions: `icon.svg` is the source; `favicon.ico` (16, 32 and
  48 px) and `apple-icon.png` (180 px, opaque) are rendered from it, e.g. with `rsvg-convert` and
  ImageMagick in a throwaway container. Regenerate both when the SVG changes.
- `src/server/` — server only: SQLite (`db.ts`, `migrations.ts`), replay and leaderboard
  (`arcade.ts`), Turnstile, rate limiting, config.
- `src/lib/` — browser clients for the API and Turnstile.
- `src/components/` — React components; `src/i18n/` — UI messages.
- `Dockerfile`, `deploy/compose.yaml` — image and example deployment (host port 10000; the
  project's port block is 10000-10009, 10009 is for previews on the kami VM).
- `docs/deployment.md` — operations: versions, weekly release, backups. The README stays short and
  non-technical; no screenshot of a single game (the game of the week changes).
- `tests/` — Vitest tests and helpers (`determinism.ts`, `bot.ts`); `e2e/` — Playwright.

## Conventions

- **Determinism is the anti-cheat.** The browser never sends a score: it sends the server-issued
  seed and the ticks at which the button was pressed; the server replays the game with the same
  `sim.ts`. Therefore, in `src/engine/sim/` and `src/games/*/sim.ts`:
  - fixed 60 Hz step; one `step()` call is one tick;
  - integers only (fixed point from `@/engine/sim/fixed`); no `Math.random`, `Date`,
    `Math.sin/cos/pow/exp/…` (ESLint enforces this list);
  - all randomness from the seeded generator stored in the state.
- Changing a game's rules after release breaks the replay of games in progress: bump
  `sim.version` and update the golden test on purpose.
- Every game has tests: integer state, same presses → same score, golden reference game, and a
  bot (`tests/helpers/bot.ts`) proving the game stays playable.
- Adding a game: create `src/games/<slug>/`, add it to both registries with a Monday
  `releaseDate`. Rendering may use any browser API; only the simulation is restricted.
- UI text lives in `src/i18n/` (`en.ts` is the reference; `fr.ts`, `es.ts`, `de.ts` share its
  shape, checked by `tests/i18n.test.ts`); do not hard-code strings in components. Game taglines and
  how-tos are under `games.<slug>` in every catalog. The server renders in the `Accept-Language`
  locale (`requestLocale()`); text is rendered by client components with `useI18n()`, so a language
  picked on the device (localStorage, no cookie) applies without a reload.
- Visual style: an arcade cabinet. Black screen, yellow marquee header, pink for the call to action
  and danger, each game's `accent` (cyan for Flip) for its title and player. Flat colours, square
  corners, hard offset shadows; no gradient, glow, rounded card or emoji. Fonts are self-hosted
  with `next/font/local` (`src/app/fonts.ts`, OFL files in `src/app/fonts/`): Silkscreen for
  titles, labels and numbers (regular weight for digits: its bold zero is hard to read),
  JetBrains Mono for running text. Dark only. Game renderers get the page font in
  `frame.fontFamily` and should draw with whole pixels.
- Accessibility and comfort: Space, click and tap; pause when the tab is hidden; mute toggle;
  respect `prefers-reduced-motion` (no squash, trails or flashes).
- Code, commits, PRs and docs in English. Branches `feat/…`, `fix/…`, `chore/…`; never commit on
  `main`; kannushi merges.
- No secrets in the repository: configuration goes in `.env` (see `.env.example`), filled in by
  kannushi. Tests use Cloudflare's official Turnstile test keys.
- Database changes: append a migration to `src/server/migrations.ts`; never edit a released one.
- No player data: no names, no stored IPs, no fingerprint. "Games played" counts runs validated by
  the replay, not sessions.
- `E2E_BASE_URL=http://host:port npm run e2e` runs the end-to-end tests against a running server,
  such as the Docker image.
- End-to-end tests run against a production build (`npm run build && npm run e2e`); wait for the
  "Press Space" prompt before pressing: the game module loads asynchronously.
