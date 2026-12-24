import { toPixels } from "@/engine/sim";
import type { GameRenderer, RenderFrame } from "@/engine/runtime";
import {
  FLIP_OBSTACLE_WIDTH,
  PLAYER_SIZE,
  PLAYER_X,
  RAIL,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type FlipState,
} from "./sim";

/** Cabinet palette: flat colours on black, no glow. Cyan is the player, pink the danger. */
const COLORS = {
  sky: "#000000",
  dots: "#262626",
  block: "#ff3d7f",
  edge: "#ffd400",
  rail: "#ffd400",
  player: "#4df3ff",
  eye: "#000000",
  text: "#f4f4f4",
  hurt: "rgba(255, 61, 127, 0.25)",
};

const GRID = 24;

function drawBackground(ctx: CanvasRenderingContext2D, state: FlipState): void {
  ctx.fillStyle = COLORS.sky;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  // A dot grid scrolling at half speed gives a sense of motion.
  ctx.fillStyle = COLORS.dots;
  const offset = toPixels(state.distance / 2) % GRID;
  for (let x = GRID / 2 - offset; x < WORLD_WIDTH; x += GRID) {
    for (let y = RAIL + GRID / 2; y < WORLD_HEIGHT - RAIL; y += GRID) {
      ctx.fillRect(Math.round(x), y, 2, 2);
    }
  }
}

function drawObstacles(ctx: CanvasRenderingContext2D, state: FlipState): void {
  const width = toPixels(FLIP_OBSTACLE_WIDTH);
  for (const obstacle of state.obstacles) {
    const x = Math.round(toPixels(obstacle.x));
    if (obstacle.top > 0) {
      const h = Math.round(toPixels(obstacle.top));
      ctx.fillStyle = COLORS.block;
      ctx.fillRect(x, 0, width, h);
      ctx.fillStyle = COLORS.edge;
      ctx.fillRect(x, h - 3, width, 3);
    }
    if (obstacle.bottom > 0) {
      const h = Math.round(toPixels(obstacle.bottom));
      ctx.fillStyle = COLORS.block;
      ctx.fillRect(x, WORLD_HEIGHT - h, width, h);
      ctx.fillStyle = COLORS.edge;
      ctx.fillRect(x, WORLD_HEIGHT - h, width, 3);
    }
  }
}

function drawRails(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = COLORS.sky;
  ctx.fillRect(0, 0, WORLD_WIDTH, RAIL);
  ctx.fillRect(0, WORLD_HEIGHT - RAIL, WORLD_WIDTH, RAIL);
  ctx.fillStyle = COLORS.rail;
  ctx.fillRect(0, RAIL - 2, WORLD_WIDTH, 2);
  ctx.fillRect(0, WORLD_HEIGHT - RAIL, WORLD_WIDTH, 2);
}

function drawPlayer(ctx: CanvasRenderingContext2D, state: FlipState, frame: RenderFrame): void {
  const y = toPixels(state.y);
  // Short squash right after a flip, in whole pixels; skipped when motion should be reduced.
  const sinceFlip = state.tick - state.lastFlip;
  const squash = !frame.reducedMotion && sinceFlip >= 0 && sinceFlip < 8 ? (8 - sinceFlip) / 16 : 0;
  const w = Math.round(PLAYER_SIZE * (1 + squash));
  const h = Math.round(PLAYER_SIZE * (1 - squash / 2));
  const left = Math.round(PLAYER_X + (PLAYER_SIZE - w) / 2);
  const top = Math.round(y + (PLAYER_SIZE - h) / 2);
  ctx.fillStyle = COLORS.player;
  ctx.fillRect(left, top, w, h);
  // The "eye" shows which way gravity pulls.
  ctx.fillStyle = COLORS.eye;
  ctx.fillRect(left + w - 5, state.gravity === 1 ? top + h - 5 : top + 2, 3, 3);
}

function drawScore(ctx: CanvasRenderingContext2D, state: FlipState, frame: RenderFrame): void {
  ctx.fillStyle = COLORS.text;
  ctx.font = `400 20px ${frame.fontFamily}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText(String(state.score).padStart(3, "0"), WORLD_WIDTH / 2, RAIL + 8);
}

export const flipRenderer: GameRenderer<FlipState> = {
  width: WORLD_WIDTH,
  height: WORLD_HEIGHT,
  draw(ctx, state, frame) {
    drawBackground(ctx, state);
    drawObstacles(ctx, state);
    drawRails(ctx);
    drawPlayer(ctx, state, frame);
    if (frame.phase === "playing" || frame.phase === "over" || frame.phase === "paused")
      drawScore(ctx, state, frame);
    if (state.dead) {
      ctx.fillStyle = COLORS.hurt;
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    }
  },
};
