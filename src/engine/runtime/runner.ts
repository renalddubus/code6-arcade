import type { GameEvent } from "../sim/types";
import { SoundBoard } from "./audio";
import { fitCanvas } from "./canvas";
import { bindOneButton } from "./input";
import { FixedStepLoop } from "./loop";
import { recordCrossings, type Bests, type RecordTicks } from "./records";
import type { ClientGame, GameResult, Phase } from "./types";

/** Presses right after a game over are ignored, so a late flip does not restart at once. */
const RESTART_DELAY_MS = 700;

export interface RunnerOptions<S> {
  canvas: HTMLCanvasElement;
  /** Element that receives clicks and touches; usually the canvas wrapper. */
  surface: HTMLElement;
  game: ClientGame<S>;
  /** Provides the seed of a new game (from the server, in production). */
  newSeed: () => Promise<number>;
  onPhase?: (phase: Phase) => void;
  onGameOver?: (result: GameResult) => void;
  /** Bests to beat, read when each game starts; without it no record is detected. */
  bests?: () => Bests;
  /** Localised strings for the canvas. */
  labels?: Readonly<Record<string, string>>;
}

/**
 * Runs one game in the browser: fixed-step loop, one-button input, press
 * recording for the server replay, pause when the tab is hidden, sound.
 */
export class GameRunner<S> {
  readonly sound = new SoundBoard();
  private readonly loop: FixedStepLoop;
  private readonly unbind: () => void;
  private readonly motionQuery: MediaQueryList | null;
  private readonly fontFamily: string;
  private readonly resizeObserver: ResizeObserver | null;
  private readonly createdAt = performance.now();

  private phaseValue: Phase = "ready";
  private state: S;
  private seed = 0;
  private tick = 0;
  private presses: number[] = [];
  private pendingPress = false;
  private overAt = 0;
  private playedMs = 0;
  private resumedAt = 0;
  private starting = false;
  private destroyed = false;
  private bests: Bests = { personal: null, world: 0 };
  private records: RecordTicks = { personal: null, world: null };
  private labels: Readonly<Record<string, string>> | undefined;

  constructor(private readonly options: RunnerOptions<S>) {
    // Attract mode: show a game in its initial state behind the title.
    this.state = options.game.sim.init(1);
    this.labels = options.labels;
    this.loop = new FixedStepLoop(this.onTick, this.onRender);
    this.unbind = bindOneButton(options.surface, this.press);
    this.motionQuery = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)") ?? null;
    this.fontFamily = getComputedStyle(options.canvas).fontFamily || "sans-serif";
    // Text on the canvas uses the page's web font: draw again once it is loaded,
    // even while the loop is idle (title screen, game over).
    void document.fonts?.ready.then(this.onFontsReady);
    this.resizeObserver =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => this.renderNow());
    this.resizeObserver?.observe(options.canvas);
    document.addEventListener("visibilitychange", this.onVisibility);
    this.renderNow();
  }

  get phase(): Phase {
    return this.phaseValue;
  }

  /** The single button. Public so the shell and tests can trigger it. */
  press = (): void => {
    if (this.destroyed) return;
    this.sound.unlock();
    switch (this.phaseValue) {
      case "ready":
        void this.start();
        break;
      case "playing":
        this.pendingPress = true;
        break;
      case "paused":
        this.resume();
        break;
      case "over":
        if (performance.now() - this.overAt >= RESTART_DELAY_MS) void this.start();
        break;
      case "loading":
      case "error":
        break;
    }
  };

  /** Updates the canvas strings, for example after a language change. */
  setLabels(labels: Readonly<Record<string, string>> | undefined): void {
    this.labels = labels;
    if (!this.loop.isRunning) this.renderNow();
  }

  setMuted(muted: boolean): void {
    this.sound.setMuted(muted);
    if (!muted) this.sound.unlock();
  }

  destroy(): void {
    this.destroyed = true;
    this.loop.stop();
    this.unbind();
    this.resizeObserver?.disconnect();
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.sound.close();
  }

  private async start(): Promise<void> {
    if (this.starting) return;
    this.starting = true;
    this.setPhase("loading");
    try {
      this.seed = await this.options.newSeed();
    } catch {
      this.starting = false;
      if (!this.destroyed) this.setPhase("ready");
      return;
    }
    this.starting = false;
    if (this.destroyed) return;
    this.state = this.options.game.sim.init(this.seed);
    this.bests = this.options.bests?.() ?? { personal: null, world: 0 };
    this.records = { personal: null, world: null };
    this.tick = 0;
    this.presses = [];
    this.pendingPress = false;
    this.playedMs = 0;
    // The tab may have been hidden while the seed was loading: wait for the player.
    if (document.visibilityState === "hidden") {
      this.setPhase("paused");
      return;
    }
    this.resumedAt = performance.now();
    this.sound.play("start");
    this.setPhase("playing");
    this.loop.start();
  }

  private resume(): void {
    this.resumedAt = performance.now();
    this.pendingPress = false;
    this.setPhase("playing");
    this.loop.start();
  }

  private onVisibility = () => {
    if (document.visibilityState === "hidden" && this.phaseValue === "playing") {
      this.playedMs += performance.now() - this.resumedAt;
      this.loop.stop();
      this.setPhase("paused");
      this.renderNow();
    }
  };

  private emit = (event: GameEvent) => {
    const sound = this.options.game.sounds?.[event];
    if (sound) this.sound.play(sound);
  };

  private onTick = (): boolean => {
    if (this.phaseValue !== "playing") return false;
    const { sim } = this.options.game;
    const pressed = this.pendingPress;
    this.pendingPress = false;
    if (pressed) this.presses.push(this.tick);
    const previousScore = sim.score(this.state);
    sim.step(this.state, pressed, this.emit);
    this.detectRecords(previousScore, sim.score(this.state));
    this.tick++;

    if (sim.isOver(this.state) || this.tick >= sim.maxTicks) {
      this.playedMs += performance.now() - this.resumedAt;
      this.overAt = performance.now();
      this.setPhase("over");
      this.loop.stop();
      this.options.onGameOver?.({
        seed: this.seed,
        presses: this.presses.slice(),
        ticks: this.tick,
        score: sim.score(this.state),
        playedMs: Math.round(this.playedMs),
      });
      return false;
    }
    return true;
  };

  /** Records are not sim events: only the runner knows the bests. Each fires once per game. */
  private detectRecords(previousScore: number, score: number): void {
    if (score === previousScore || !this.options.bests) return;
    const crossed = recordCrossings(previousScore, score, this.bests);
    if (crossed.world && this.records.world === null) {
      this.records = { ...this.records, world: this.tick };
      this.emit("record:world");
    }
    if (crossed.personal && this.records.personal === null) {
      this.records = { ...this.records, personal: this.tick };
      // The world record's fanfare covers a personal best beaten on the same tick.
      if (this.records.world !== this.tick) this.emit("record:personal");
    }
  }

  private onRender = (now: number) => {
    const { canvas, game } = this.options;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { renderer } = game;
    const fit = fitCanvas(canvas, renderer.width, renderer.height);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(fit.scale, 0, 0, fit.scale, fit.offsetX, fit.offsetY);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, renderer.width, renderer.height);
    ctx.clip();
    renderer.draw(ctx, this.state, {
      tick: this.tick,
      phase: this.phaseValue,
      reducedMotion: this.motionQuery?.matches ?? false,
      time: now - this.createdAt,
      fontFamily: this.fontFamily,
      bests: this.bests,
      records: this.records,
      labels: this.labels,
    });
    ctx.restore();
  };

  private onFontsReady = (): void => {
    if (!this.destroyed && !this.loop.isRunning) this.renderNow();
  };

  private renderNow(): void {
    this.onRender(performance.now());
  }

  private setPhase(phase: Phase): void {
    this.phaseValue = phase;
    this.options.onPhase?.(phase);
    if (!this.loop.isRunning) this.renderNow();
  }
}
