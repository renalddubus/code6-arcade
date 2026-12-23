# code6 arcade

**A new one-button arcade game every week.** Play in your browser, on a computer or a phone, with
a single button: <kbd>Space</kbd>, a click or a tap.

▶ **Play at [arcade.code6.cloud](https://arcade.code6.cloud)** — the home page always opens the
game of the week, and every past game stays playable.

[![Flip: a cyan square runs between pink blocks on a neon grid](docs/flip.png)](https://arcade.code6.cloud/flip)

## Games

| Released   | Game                                        | One button…                                                   |
| ---------- | ------------------------------------------- | ------------------------------------------------------------- |
| 2026-12-28 | [**Flip**](https://arcade.code6.cloud/flip) | flips gravity. Run on the floor or the ceiling, thread gates. |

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

The leaderboard has no names and no accounts: for each game, the best score in the world and the
number of games played.

## Make a game

A game is a folder in [`src/games/`](src/games):

| File        | Role                                                                 |
| ----------- | -------------------------------------------------------------------- |
| `meta.ts`   | Title, tagline, release date (a Monday).                             |
| `sim.ts`    | The rules: `init(seed)`, `step(state, pressed)`, `isOver`, `score`.  |
| `render.ts` | Draws a state on a canvas. Any browser API is fine here.             |
| `client.ts` | Bundles the simulation, the renderer and the sounds for the browser. |

Register it in `src/games/registry.ts` and `src/games/client-registry.ts`. The engine provides the
fixed-step loop, input (keyboard, mouse, touch), pause when the tab is hidden, sound with a mute
toggle, high-density canvas scaling, `prefers-reduced-motion`, and the personal best stored on the
device. ESLint rejects non-deterministic calls in simulation files, and
[`tests/helpers`](tests/helpers) provide determinism checks and a brute-force bot to prove a game
stays playable.

## Development

Requires Node 24.

```sh
npm ci
npm run dev      # http://localhost:3000
npm run check    # lint, format, types and unit tests
npm run e2e      # end-to-end tests (Playwright)
```

## Tech

Next.js 16 (standalone output) · React 19 · TypeScript · Canvas 2D · SQLite (`node:sqlite`) ·
Cloudflare Turnstile · Vitest · Playwright · Docker.

## License

[Apache 2.0](LICENSE)
