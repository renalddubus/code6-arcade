"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { GameRunner, readStorage, writeStorage, type GameResult, type Phase } from "@/engine/runtime";
import { clientGames } from "@/games/client-registry";
import { format, gameText } from "@/i18n";
import { useI18n } from "@/i18n/client";
import { mergeStats, SessionPool, submitRun, type Session, type Stats } from "@/lib/arcade-client";
import { TurnstileWidget } from "@/lib/turnstile";
import styles from "./GameShell.module.css";

type Submission =
  | { status: "idle" | "checking" | "unranked" | "closed" }
  | { status: "recorded"; record: boolean }
  | { status: "rejected"; reason: string };

function bestKey(slug: string): string {
  return `code6:best:${slug}`;
}

function randomSeed(): number {
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  return buffer[0] ?? 1;
}

export interface GameShellProps {
  slug: string;
  title: string;
  /** Public Turnstile site key; without it, scores are sent without a Turnstile token. */
  turnstileSiteKey?: string | undefined;
  initialStats: Stats;
  /** False once the leaderboard is frozen: games are played locally and not submitted. */
  ranked: boolean;
  /** Shows the controls bar (action, replay, sound) outside the screen. */
  controls?: boolean;
}

export function GameShell({
  slug,
  title,
  turnstileSiteKey,
  initialStats,
  ranked,
  controls = false,
}: GameShellProps) {
  const messages = useI18n().t;
  const t = messages.game;
  const text = gameText(messages, slug);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const turnstileRef = useRef<HTMLDivElement>(null);
  const runnerRef = useRef<GameRunner<unknown> | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [result, setResult] = useState<GameResult | null>(null);
  const [submission, setSubmission] = useState<Submission>({ status: "idle" });
  const [stats, setStats] = useState<Stats>(initialStats);
  const [best, setBest] = useState<number | null>(null);
  const [newBest, setNewBest] = useState(false);
  const [muted, setMuted] = useState(false);
  // Read by the runner when a game starts, to detect records during the game.
  const bestRef = useRef<number | null>(null);
  const worldRef = useRef(initialStats.best);
  const labelsRef = useRef(text.labels);
  useEffect(() => {
    bestRef.current = best;
  }, [best]);
  useEffect(() => {
    worldRef.current = stats.best;
  }, [stats.best]);
  useEffect(() => {
    labelsRef.current = text.labels;
    runnerRef.current?.setLabels(text.labels);
  }, [text.labels]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const surface = surfaceRef.current;
    const load = clientGames[slug];
    if (!canvas || !surface || !load) return;

    let cancelled = false;
    const pool = ranked ? new SessionPool(slug) : null;
    const widget =
      ranked && turnstileSiteKey && turnstileRef.current
        ? new TurnstileWidget(turnstileRef.current, turnstileSiteKey)
        : null;
    let session: Session | null = null;
    // Increases with every game, so a late answer never overwrites a newer game's status.
    let generation = 0;

    const submit = async (finished: GameResult, played: Session | null) => {
      const mine = generation;
      const current = () => !cancelled && mine === generation;
      if (!ranked) {
        setSubmission({ status: "closed" });
        return;
      }
      if (!played) {
        setSubmission({ status: "unranked" });
        return;
      }
      setSubmission({ status: "checking" });
      let turnstile = "";
      if (widget) {
        try {
          turnstile = await widget.token();
        } catch {
          if (current()) setSubmission({ status: "rejected", reason: "captcha" });
          return;
        }
      }
      const response = await submitRun(slug, { token: played.token, presses: finished.presses, turnstile });
      if (cancelled) return;
      // A late answer from an earlier game never moves the world stats backwards.
      if (response.ok) setStats((previous) => mergeStats(previous, response));
      if (!current()) return;
      if (response.ok) {
        setSubmission({ status: "recorded", record: response.record });
      } else if (response.error === "leaderboard-closed") {
        setSubmission({ status: "closed" });
      } else {
        setSubmission({ status: "rejected", reason: response.error });
      }
    };

    pool?.prefetch();
    load().then(
      (game) => {
        if (cancelled) return;
        const stored = Number(readStorage(bestKey(slug)));
        if (Number.isSafeInteger(stored) && stored > 0) {
          setBest(stored);
          bestRef.current = stored;
        }

        const runner = new GameRunner({
          canvas,
          surface,
          game,
          bests: () => ({ personal: bestRef.current, world: worldRef.current }),
          labels: labelsRef.current,
          newSeed: async () => {
            session = pool ? await pool.take() : null;
            return session?.seed ?? randomSeed();
          },
          onPhase: (next) => {
            setPhase(next);
            if (next === "loading") generation++;
            if (next === "playing") {
              setNewBest(false);
              setSubmission({ status: "idle" });
            }
          },
          onGameOver: (finished) => {
            setResult(finished);
            const previous = Number(readStorage(bestKey(slug))) || 0;
            if (finished.score > previous) {
              writeStorage(bestKey(slug), String(finished.score));
              setBest(finished.score);
              setNewBest(previous > 0);
            }
            const played = session;
            session = null;
            pool?.prefetch();
            void submit(finished, played);
          },
        });
        runnerRef.current = runner;
        setMuted(runner.sound.muted);
        setPhase(runner.phase);
      },
      () => {
        // The game's code could not be downloaded (network error, new deployment).
        if (!cancelled) setPhase("error");
      },
    );

    return () => {
      cancelled = true;
      runnerRef.current?.destroy();
      runnerRef.current = null;
      widget?.destroy();
    };
  }, [slug, turnstileSiteKey, ranked]);

  // On a phone held sideways, the page heading fills the screen: bring the game and its
  // controls into view, as they fit the screen height together.
  useEffect(() => {
    if (controls && globalThis.matchMedia?.("(orientation: landscape) and (max-height: 520px)").matches) {
      shellRef.current?.scrollIntoView({ block: "start" });
    }
  }, [controls]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    runnerRef.current?.setMuted(next);
  };

  // The action button fires on pointerdown, like a tap on the screen: no click delay.
  const onActionPointer = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    runnerRef.current?.press();
  };
  // The page-wide Space handler ignores buttons: the action button presses once per key press
  // itself, and has no click handler, so Space or Enter never counts twice.
  const onActionKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (!event.repeat) runnerRef.current?.press();
  };

  const statsList = (
    <dl className={styles.stats}>
      <div>
        <dt>{t.worldBest}</dt>
        <dd data-testid="world-best">{stats.best}</dd>
      </div>
      <div>
        <dt>{t.gamesPlayed}</dt>
        <dd data-testid="games-played">{stats.gamesPlayed}</dd>
      </div>
      <div>
        <dt>{t.yourBest}</dt>
        <dd data-testid="best-score">{best ?? "—"}</dd>
      </div>
    </dl>
  );
  const muteButton = (
    <button type="button" className={styles.mute} onClick={toggleMute} aria-pressed={muted}>
      {muted ? t.unmute : t.mute}
    </button>
  );

  return (
    <div ref={shellRef} className={styles.shell} data-phase={phase} data-controls={controls ? "" : undefined}>
      <div className={styles.bezel}>
        <div
          ref={surfaceRef}
          className={styles.surface}
          role="application"
          aria-label={`${title}. ${t.controls}`}
          data-testid="game-surface"
        >
          <canvas ref={canvasRef} className={styles.canvas} />
          <div className={styles.overlay} aria-live="polite">
            {phase === "loading" && <p className={styles.prompt}>{t.loading}</p>}
            {phase === "error" && (
              <p className={styles.error} role="alert">
                {t.loadFailed}
              </p>
            )}
            {phase === "ready" && <p className={styles.prompt}>{t.pressToStart}</p>}
            {phase === "paused" && <p className={styles.prompt}>{t.paused}</p>}
            {phase === "over" && result && (
              <div className={styles.card}>
                <p className={styles.over}>{t.gameOver}</p>
                <p className={styles.score}>
                  {t.score} <strong data-testid="final-score">{result.score}</strong>
                </p>
                {newBest && <p className={styles.newBest}>{t.newBest}</p>}
                <p className={styles.status} data-testid="submission" data-status={submission.status}>
                  {submission.status === "checking" && t.checking}
                  {submission.status === "unranked" && t.unranked}
                  {submission.status === "closed" && t.closed}
                  {submission.status === "recorded" && (submission.record ? t.worldRecord : t.recorded)}
                  {submission.status === "rejected" && format(t.rejected, { reason: submission.reason })}
                </p>
                <p className={styles.prompt}>{t.pressToRetry}</p>
              </div>
            )}
          </div>
        </div>
      </div>
      {controls ? (
        <div className={styles.controls}>
          <div className={styles.buttons}>
            <button
              type="button"
              className={styles.action}
              onPointerDown={onActionPointer}
              onKeyDown={onActionKey}
              disabled={phase === "loading" || phase === "error"}
              data-testid="action"
            >
              {text.action ?? t.action}
            </button>
            <div className={styles.secondary}>
              {phase === "over" && (
                <button
                  type="button"
                  className={styles.replay}
                  onClick={() => runnerRef.current?.press()}
                  data-testid="replay"
                >
                  {t.replay}
                </button>
              )}
              {muteButton}
            </div>
          </div>
          {statsList}
        </div>
      ) : (
        <div className={styles.toolbar}>
          {statsList}
          {muteButton}
        </div>
      )}
      <div ref={turnstileRef} className={styles.turnstile} />
    </div>
  );
}
