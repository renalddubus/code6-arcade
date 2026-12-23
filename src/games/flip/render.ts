import { toPixels } from "@/engine/sim";
import type { GameRenderer } from "@/engine/runtime";
import {
  FLIP_OBSTACLE_WIDTH,
  PLAYER_SIZE,
  PLAYER_X,
  RAIL,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type FlipState,
} from "./sim";

const COLORS = {
  sky: "#070914",
  grid: "rgba(77, 243, 255, 0.07)",
  rail: "#4df3ff",
  block: "#ff3d7f",
  blockEdge: "#ffb3cd",
  player: "#4df3ff",
  playerCore: "#e9fdff",
  text: "#eef0ff",
  hurt: "rgba(255, 61, 127, 0.22)",
};

const GRID = 32;

function drawBackground(ctx: CanvasRenderingContext2D, state: FlipState): void {
  ctx.fillStyle = COLORS.sky;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  const offset = toPixels(state.distance / 2) % GRID;
  ctx.beginPath();
  for (let x = -offset; x < WORLD_WIDTH; x += GRID) {
    ctx.moveTo(Math.round(x) + 0.5, 0);
    ctx.lineTo(Math.round(x) + 0.5, WORLD_HEIGHT);
  }
  for (let y = RAIL + GRID; y < WORLD_HEIGHT - RAIL; y += GRID) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(WORLD_WIDTH, y + 0.5);
  }
  ctx.stroke();
}

function drawRails(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = "#0e1230";
  ctx.fillRect(0, 0, WORLD_WIDTH, RAIL);
  ctx.fillRect(0, WORLD_HEIGHT - RAIL, WORLD_WIDTH, RAIL);
  ctx.fillStyle = COLORS.rail;
  ctx.fillRect(0, RAIL - 2, WORLD_WIDTH, 2);
  ctx.fillRect(0, WORLD_HEIGHT - RAIL, WORLD_WIDTH, 2);
}

function drawObstacles(ctx: CanvasRenderingContext2D, state: FlipState): void {
  const width = toPixels(FLIP_OBSTACLE_WIDTH);
  ctx.shadowColor = COLORS.block;
  ctx.shadowBlur = 10;
  for (const obstacle of state.obstacles) {
    const x = toPixels(obstacle.x);
    if (obstacle.top > 0) {
      const h = toPixels(obstacle.top);
      ctx.fillStyle = COLORS.block;
      ctx.fillRect(x, 0, width, h);
      ctx.fillStyle = COLORS.blockEdge;
      ctx.fillRect(x, h - 3, width, 3);
    }
    if (obstacle.bottom > 0) {
      const h = toPixels(obstacle.bottom);
      ctx.fillStyle = COLORS.block;
      ctx.fillRect(x, WORLD_HEIGHT - h, width, h);
      ctx.fillStyle = COLORS.blockEdge;
      ctx.fillRect(x, WORLD_HEIGHT - h, width, 3);
    }
  }
  ctx.shadowBlur = 0;
}

function drawPlayer(ctx: CanvasRenderingContext2D, state: FlipState, reducedMotion: boolean): void {
  const y = toPixels(state.y);
  // Short squash right after a flip; skipped when motion should be reduced.
  const sinceFlip = state.tick - state.lastFlip;
  const squash = !reducedMotion && sinceFlip >= 0 && sinceFlip < 8 ? (8 - sinceFlip) / 16 : 0;
  const w = PLAYER_SIZE * (1 + squash);
  const h = PLAYER_SIZE * (1 - squash / 2);
  const cx = PLAYER_X + PLAYER_SIZE / 2;
  const cy = y + PLAYER_SIZE / 2;

  if (!reducedMotion) {
    ctx.fillStyle = "rgba(77, 243, 255, 0.18)";
    for (let i = 1; i <= 4; i++) ctx.fillRect(cx - w / 2 - i * 7, cy - h / 2 + i, w - i * 2, h - i * 2);
  }
  ctx.shadowColor = COLORS.player;
  ctx.shadowBlur = 14;
  ctx.fillStyle = COLORS.player;
  ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.playerCore;
  // The "eye" shows which way gravity pulls.
  const eyeY = state.gravity === 1 ? cy + h / 2 - 6 : cy - h / 2 + 2;
  ctx.fillRect(cx + w / 2 - 6, eyeY, 4, 4);
}

function drawScore(ctx: CanvasRenderingContext2D, state: FlipState): void {
  ctx.fillStyle = COLORS.text;
  ctx.font = "bold 22px ui-monospace, Menlo, Consolas, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText(String(state.score), WORLD_WIDTH / 2, RAIL + 8);
}

export const flipRenderer: GameRenderer<FlipState> = {
  width: WORLD_WIDTH,
  height: WORLD_HEIGHT,
  draw(ctx, state, frame) {
    drawBackground(ctx, state);
    drawObstacles(ctx, state);
    drawRails(ctx);
    drawPlayer(ctx, state, frame.reducedMotion);
    if (frame.phase === "playing" || frame.phase === "over" || frame.phase === "paused")
      drawScore(ctx, state);
    if (state.dead) {
      ctx.fillStyle = COLORS.hurt;
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    }
  },
};
