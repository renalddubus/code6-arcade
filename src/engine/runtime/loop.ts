import { TICK_RATE } from "../sim/types";

export const TICK_MS = 1000 / TICK_RATE;
/** Upper bound on catch-up ticks per frame, so a slow device slows down instead of freezing. */
const MAX_TICKS_PER_FRAME = 5;

/**
 * Fixed-step loop: `tick` runs exactly 60 times per simulated second whatever
 * the display refresh rate, `render` runs once per animation frame.
 */
export class FixedStepLoop {
  private frame = 0;
  private last = 0;
  private accumulator = 0;
  private running = false;

  constructor(
    private readonly tick: () => boolean,
    private readonly render: (now: number) => void,
  ) {}

  get isRunning(): boolean {
    return this.running;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.accumulator = 0;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.onFrame);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.frame);
  }

  private onFrame = (now: number) => {
    if (!this.running) return;
    this.accumulator += Math.max(0, now - this.last);
    this.last = now;

    let steps = 0;
    while (this.accumulator >= TICK_MS && steps < MAX_TICKS_PER_FRAME) {
      this.accumulator -= TICK_MS;
      steps++;
      // `tick` returns false to stop ticking (game over, pause).
      if (!this.tick()) {
        this.accumulator = 0;
        break;
      }
    }
    if (steps === MAX_TICKS_PER_FRAME) this.accumulator = 0;

    this.render(now);
    if (this.running) this.frame = requestAnimationFrame(this.onFrame);
  };
}
