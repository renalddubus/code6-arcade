# code6 arcade

**A new one-button arcade game every week.** Play in your browser, on a computer or a phone, with
a single button: <kbd>Space</kbd>, a click or a tap.

▶ **Play at [arcade.code6.cloud](https://arcade.code6.cloud)** — the home page takes you to
the game of the week in one click, and every past game stays playable.

[![Flip: a cyan square runs between pink blocks on a neon grid](docs/flip.png)](https://arcade.code6.cloud/flip)

## Games

| Released   | Game                                        | One button…                                                   |
| ---------- | ------------------------------------------- | ------------------------------------------------------------- |
| 2026-12-21 | [**Flip**](https://arcade.code6.cloud/flip) | flips gravity. Run on the floor or the ceiling, thread gates. |

## How it works

Each game is a tiny deterministic simulation running at a fixed 60 ticks per second:

- **One button.** The only input is "pressed during this tick", so a whole game is described by a
  seed and a short list of tick numbers.
- **Deterministic.** Simulations use integers and fixed-point maths only, and draw their randomness
  from a home-made seeded generator ([mulberry32](src/engine/sim/rng.ts)). No `Math.random`, no
  clock, no `Math.sin`: the same seed and presses give the same score in every JavaScript engine.
- **Replayed by the server.** The browser never sends a score. It sends the seed it received and
  the ticks at which you pressed; the server replays the game with the very same code and computes
  the score itself. Cheating means playing well.

```
browser                                server
   │── start a game ───────────────────▶│  one-time token + seed
   │   play at 60 Hz, record presses    │
   │── seed + presses (+ Turnstile) ───▶│  replay → score → leaderboard
```

The site speaks English, French, Spanish and German. Pages are rendered in the browser's
language (`Accept-Language`); a language picked in the header is stored on the device only
(`localStorage`), never in a cookie.

The leaderboard has no names and no accounts: for each game, the best score in the world and the
number of games played. A game counts only once the server has replayed it. Each leaderboard is
open while its game is the current one (one week by default, `closesOn` in `meta.ts` to change
it); after that the game stays playable but its leaderboard is frozen.

Before accepting a game, the server checks that:

- the token is one it issued, for this game, not expired and **never used before** (it is burned
  atomically, before the replay);
- the presses are a strictly increasing list of ticks, none after the game ended;
- the game **did not last less wall-clock time than its ticks** (no speed hacks);
- a [Cloudflare Turnstile](https://www.cloudflare.com/products/turnstile/) check passed;
- the IP is under its rate limit. IPs are only kept in memory, hashed with a per-process secret,
  and never stored.

A bot that really plays remains possible: that risk is accepted for one-button mini-games.

### API

| Endpoint                         | Body                            | Returns                                       |
| -------------------------------- | ------------------------------- | --------------------------------------------- |
| `POST /api/games/:game/sessions` | none                            | `{ token, seed, expiresAt }`                  |
| `POST /api/games/:game/runs`     | `{ token, presses, turnstile }` | `{ score, ticks, record, best, gamesPlayed }` |
| `GET /api/games/:game/stats`     | none                            | `{ best, gamesPlayed }`                       |

## Make a game

A game is a folder in [`src/games/`](src/games):

| File        | Role                                                                 |
| ----------- | -------------------------------------------------------------------- |
| `meta.ts`   | Title, release date (a Monday), accent colour.                       |
| `sim.ts`    | The rules: `init(seed)`, `step(state, pressed)`, `isOver`, `score`.  |
| `render.ts` | Draws a state on a canvas. Any browser API is fine here.             |
| `client.ts` | Bundles the simulation, the renderer and the sounds for the browser. |

Register it in `src/games/registry.ts` and `src/games/client-registry.ts`, and give it a tagline and
a how-to in every language (`games` in [`src/i18n/`](src/i18n)). The engine provides the
fixed-step loop, input (keyboard, mouse, touch), pause when the tab is hidden, sound with a mute
toggle, high-density canvas scaling, `prefers-reduced-motion`, and the personal best stored on the
device. ESLint rejects non-deterministic calls in simulation files, and
[`tests/helpers`](tests/helpers) provide determinism checks and a brute-force bot to prove a game
stays playable.

## Development

Requires Node 24.

```sh
npm ci
cp .env.example .env           # Turnstile test keys included
npm run dev                    # http://localhost:3000
npm run check                  # lint, format, types and unit tests
npm run build && npm run e2e   # end-to-end tests (Playwright, Chromium)
```

### Configuration

| Variable               | Default            | Purpose                                                    |
| ---------------------- | ------------------ | ---------------------------------------------------------- |
| `DATA_DIR`             | `./data`           | Folder of the SQLite database (`arcade.sqlite`).           |
| `TURNSTILE_SITE_KEY`   | none               | Public Turnstile key, sent to the browser at runtime.      |
| `TURNSTILE_SECRET_KEY` | none               | Secret key. Missing in production: every score is refused. |
| `CLIENT_IP_HEADER`     | `cf-connecting-ip` | Header with the client IP set by the reverse proxy.        |
| `FEATURED_GAME`        | none               | Forces the current game (a slug): featured and ranked.     |
| `PUBLIC_URL`           | site URL           | Base URL for metadata.                                     |

Migrations live in [`src/server/migrations.ts`](src/server/migrations.ts) and run at start-up.

## Deployment

Every push to `main` publishes a Docker image to
[`ghcr.io/renalddubus/code6-arcade`](https://github.com/renalddubus/code6-arcade/pkgs/container/code6-arcade)
(`latest`, short SHA, and `X.Y.Z` for `vX.Y.Z` tags), plus a build version `MAJOR.MINOR.N`:
`MAJOR.MINOR` comes from `package.json` and `N` is the number of commits on `main`, so every merge
publishes a new version. The version is shown in the site footer and returned by `/api/health`.
The image runs the Next.js standalone server as an unprivileged user, keeps SQLite in the `/data`
volume, and reports its health on `/api/health`.

[`deploy/compose.yaml`](deploy/compose.yaml) is a ready-to-use example: the container listens on
3000 and is published on host port **10000**, behind Cloudflare.

```sh
cp deploy/compose.yaml compose.yaml
cp .env.example .env        # set the real Turnstile keys
docker compose pull && docker compose up -d
```

A new game ships every Monday: merge, wait for the image, then `docker compose pull && docker
compose up -d`. The game's `releaseDate` makes it the game of the week from that day, with no
configuration change. Expose the port to Cloudflare only: the app reads the client IP from
`cf-connecting-ip` for rate limiting.

To back up the scores, do not copy `arcade.sqlite` alone: the database runs in WAL mode and recent
writes may still sit in `arcade.sqlite-wal`. Use SQLite's online backup, built into Node:

```sh
docker compose exec arcade node -e "const s = require('node:sqlite'); \
  s.backup(new s.DatabaseSync('/data/arcade.sqlite'), '/data/backup.sqlite')"
docker compose cp arcade:/data/backup.sqlite ./arcade-$(date +%F).sqlite
```

## Tech

Next.js 16 (standalone output) · React 19 · TypeScript · Canvas 2D · SQLite (`node:sqlite`) ·
Cloudflare Turnstile · Vitest · Playwright · Docker.

## License

[Apache 2.0](LICENSE)
