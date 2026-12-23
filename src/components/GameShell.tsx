"use client";

import { useEffect, useRef, useState } from "react";
import { GameRunner, readStorage, writeStorage, type GameResult, type Phase } from "@/engine/runtime";
import { clientGames } from "@/games/client-registry";
import { getMessages } from "@/i18n";
import styles from "./GameShell.module.css";

const t = getMessages().game;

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
}

export function GameShell({ slug, title }: GameShellProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const runnerRef = useRef<GameRunner<unknown> | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [result, setResult] = useState<GameResult | null>(null);
  const [best, setBest] = useState<number | null>(null);
  const [newBest, setNewBest] = useState(false);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const surface = surfaceRef.current;
    const load = clientGames[slug];
    if (!canvas || !surface || !load) return;

    let cancelled = false;
    load().then(
      (game) => {
        if (cancelled) return;
        const stored = Number(readStorage(bestKey(slug)));
        if (Number.isSafeInteger(stored) && stored > 0) setBest(stored);
        const runner = new GameRunner({
          canvas,
          surface,
          game,
          newSeed: async () => randomSeed(),
          onPhase: (next) => {
            setPhase(next);
            if (next === "playing") setNewBest(false);
          },
          onGameOver: (finished) => {
            setResult(finished);
            const previous = Number(readStorage(bestKey(slug))) || 0;
            if (finished.score > previous) {
              writeStorage(bestKey(slug), String(finished.score));
              setBest(finished.score);
              setNewBest(previous > 0);
            }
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
    };
  }, [slug]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    runnerRef.current?.setMuted(next);
  };

  return (
    <div className={styles.shell} data-phase={phase}>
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
              <p className={styles.prompt}>{t.pressToRetry}</p>
            </div>
          )}
        </div>
      </div>
      <div className={styles.toolbar}>
        <span className={styles.best}>
          {t.best} <strong data-testid="best-score">{best ?? "—"}</strong>
        </span>
        <button
          type="button"
          className={styles.mute}
          onClick={toggleMute}
          aria-pressed={muted}
          aria-label={muted ? t.unmute : t.mute}
          title={muted ? t.unmute : t.mute}
        >
          {muted ? "🔇" : "🔊"}
        </button>
      </div>
    </div>
  );
}
