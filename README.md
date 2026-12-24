# code6 arcade

**A new one-button arcade game every week.** Play in your browser, on a computer or a phone, with
a single button: <kbd>Space</kbd>, a click or a tap.

▶ **Play at [arcade.code6.cloud](https://arcade.code6.cloud)** — the home page takes you to the
game of the week in one click, and every past game stays playable.

## Games

| Released   | Game                                        | One button…                                       |
| ---------- | ------------------------------------------- | ------------------------------------------------- |
| 2026-12-21 | [**Flip**](https://arcade.code6.cloud/flip) | flips gravity. One point per bar, two for a gate. |

## How it works

- **One button**, and a new game every Monday.
- **No cheating on the score**: the browser only sends the moments you pressed; the server replays
  the game itself to compute the score.
- **An anonymous leaderboard**, with no accounts and no names, frozen at the end of the game's run.
  Past games stay playable.
- **In English, French, Spanish and German**, following your browser or the language you pick.

## Make a game

A game is a folder in [`src/games/`](src/games): its rules, its drawing and its sounds. The
conventions (determinism, tests, release date) are in [`CLAUDE.md`](CLAUDE.md).

## Development

Requires Node 24.

```sh
npm ci
cp .env.example .env           # Turnstile test keys included
npm run dev                    # http://localhost:3000
npm run check                  # lint, format, types and unit tests
npm run build && npm run e2e   # end-to-end tests (Playwright, Chromium)
```

Configuration is described in [`.env.example`](.env.example).

## Deployment

Every push to `main` publishes a Docker image to
[`ghcr.io/renalddubus/code6-arcade`](https://github.com/renalddubus/code6-arcade/pkgs/container/code6-arcade).
[`deploy/compose.yaml`](deploy/compose.yaml) is a ready-to-use example (host port **10000**,
behind Cloudflare):

```sh
cp deploy/compose.yaml compose.yaml
cp .env.example .env        # set the real Turnstile keys
docker compose pull && docker compose up -d
```

Versions, weekly releases and backups: [`docs/deployment.md`](docs/deployment.md).

## Tech

Next.js 16 · React 19 · TypeScript · Canvas 2D · SQLite (`node:sqlite`) · Cloudflare Turnstile ·
Vitest · Playwright · Docker.

## License

[Apache 2.0](LICENSE)
