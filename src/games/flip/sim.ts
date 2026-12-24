/**
 * Flip: the runner is pulled to the floor or to the ceiling; each press
 * inverts gravity. Blocks grow from the floor and the ceiling, and gates
 * leave a gap in the middle that can only be crossed mid-flip.
 *
 * Deterministic: integers only, positions in 1/256 px (see @/engine/sim/fixed).
 */
import { fx, normalizeSeed, overlaps, randomChance, randomInt, type GameSim } from "@/engine/sim";

export const WORLD_WIDTH = 480;
export const WORLD_HEIGHT = 270;
/** Floor and ceiling rails, in pixels from the edge. */
export const RAIL = 14;
export const PLAYER_SIZE = 14;
export const PLAYER_X = 96;

const TOP = fx(RAIL);
const BOTTOM_RAIL = fx(RAIL);
const BOTTOM = fx(WORLD_HEIGHT - RAIL - PLAYER_SIZE);
const GRAVITY = fx(0.45);
const MAX_FALL = fx(6);
/** Vertical speed right after a flip, toward the new side. */
const FLIP_KICK = fx(1.5);

const START_SPEED = fx(2.5);
const MAX_SPEED = fx(4.75);
/** Speed gained every SPEED_STEP_TICKS. */
const SPEED_STEP = fx(0.0625);
const SPEED_STEP_TICKS = 180;

const OBSTACLE_WIDTH = fx(18);
const GATE_GAP = fx(104);
const MIN_BLOCK = 50;
const MAX_BLOCK = 150;
/** Distance scrolled before the first obstacle spawns, in 1/256 px. */
const FIRST_SPAWN = fx(WORLD_WIDTH - PLAYER_X + 120);

export const Kind = {
  /** Grows from the floor. */
  Low: 0,
  /** Hangs from the ceiling. */
  High: 1,
  /** Pillars at both rails with a gap between them. */
  Gate: 2,
} as const;
export type Kind = (typeof Kind)[keyof typeof Kind];

export interface Obstacle {
  x: number;
  kind: Kind;
  /** Height of the ceiling pillar (0 if none). */
  top: number;
  /** Height of the floor pillar (0 if none). */
  bottom: number;
  passed: 0 | 1;
}

export interface FlipState {
  rng: number;
  tick: number;
  /** Top-left corner of the runner. */
  y: number;
  vy: number;
  /** 1: pulled down, -1: pulled up. */
  gravity: 1 | -1;
  speed: number;
  /** Distance scrolled since the start, for the background. */
  distance: number;
  /** Distance left before the next obstacle spawns. */
  spawnIn: number;
  obstacles: Obstacle[];
  /** Obstacles passed: drives the difficulty. */
  cleared: number;
  /** One point per bar passed: a block is one bar, a gate two. */
  score: number;
  flips: number;
  /** Tick of the last flip, for the renderer's squash effect. */
  lastFlip: number;
  dead: 0 | 1;
}

function spawn(state: FlipState): void {
  const gatesAllowed = state.cleared >= 4;
  // Gates become more frequent as obstacles are passed, up to one in two.
  const gateChance = gatesAllowed ? Math.min(50, 15 + state.cleared * 2) : 0;
  let obstacle: Obstacle;
  if (randomChance(state, gateChance, 100)) {
    const gapTop = randomInt(state, TOP + fx(20), fx(WORLD_HEIGHT - 20) - BOTTOM_RAIL - GATE_GAP);
    obstacle = {
      x: fx(WORLD_WIDTH),
      kind: Kind.Gate,
      top: gapTop,
      bottom: fx(WORLD_HEIGHT) - gapTop - GATE_GAP,
      passed: 0,
    };
  } else {
    const height = fx(randomInt(state, MIN_BLOCK, MAX_BLOCK));
    const low = randomChance(state, 1, 2);
    obstacle = {
      x: fx(WORLD_WIDTH),
      kind: low ? Kind.Low : Kind.High,
      top: low ? 0 : height + TOP,
      bottom: low ? height + TOP : 0,
      passed: 0,
    };
  }
  state.obstacles.push(obstacle);

  // Spacing is measured in ticks, so there is always time for a full flip
  // whatever the speed; it shrinks a little as obstacles are passed.
  const ticks = randomInt(state, 62, 96) - Math.min(14, state.cleared);
  state.spawnIn = ticks * state.speed + OBSTACLE_WIDTH;
}

/** Number of bars (pillars) of an obstacle: 1 for a block, 2 for a gate. */
export function barCount(obstacle: Obstacle): number {
  return (obstacle.top > 0 ? 1 : 0) + (obstacle.bottom > 0 ? 1 : 0);
}

export const flipSim: GameSim<FlipState> = {
  slug: "flip",
  // 2: an obstacle scores one point per bar (a gate is worth two).
  version: 2,
  // 15 minutes.
  maxTicks: 60 * 60 * 15,

  init(seed) {
    return {
      rng: normalizeSeed(seed),
      tick: 0,
      y: BOTTOM,
      vy: 0,
      gravity: 1,
      speed: START_SPEED,
      distance: 0,
      spawnIn: FIRST_SPAWN,
      obstacles: [],
      cleared: 0,
      score: 0,
      flips: 0,
      lastFlip: -1000,
      dead: 0,
    };
  },

  step(state, pressed, emit) {
    if (state.dead) return;

    if (pressed) {
      state.gravity = state.gravity === 1 ? -1 : 1;
      state.vy = state.gravity * FLIP_KICK;
      state.flips++;
      state.lastFlip = state.tick;
      emit("flip");
    }

    // Vertical motion, clamped on the rails.
    state.vy += state.gravity * GRAVITY;
    if (state.vy > MAX_FALL) state.vy = MAX_FALL;
    if (state.vy < -MAX_FALL) state.vy = -MAX_FALL;
    state.y += state.vy;
    if (state.y >= BOTTOM) {
      state.y = BOTTOM;
      if (state.vy > 0) state.vy = 0;
    } else if (state.y <= TOP) {
      state.y = TOP;
      if (state.vy < 0) state.vy = 0;
    }

    // Horizontal scrolling.
    if (state.tick > 0 && state.tick % SPEED_STEP_TICKS === 0 && state.speed < MAX_SPEED) {
      state.speed = Math.min(MAX_SPEED, state.speed + SPEED_STEP);
    }
    state.distance += state.speed;
    state.spawnIn -= state.speed;
    if (state.spawnIn <= 0) spawn(state);

    const px = fx(PLAYER_X);
    const size = fx(PLAYER_SIZE);
    const height = fx(WORLD_HEIGHT);
    for (const obstacle of state.obstacles) {
      obstacle.x -= state.speed;
      const hitTop =
        obstacle.top > 0 && overlaps(px, state.y, size, size, obstacle.x, 0, OBSTACLE_WIDTH, obstacle.top);
      const hitBottom =
        obstacle.bottom > 0 &&
        overlaps(
          px,
          state.y,
          size,
          size,
          obstacle.x,
          height - obstacle.bottom,
          OBSTACLE_WIDTH,
          obstacle.bottom,
        );
      if (hitTop || hitBottom) {
        state.dead = 1;
        emit("hit");
        break;
      }
      if (!obstacle.passed && obstacle.x + OBSTACLE_WIDTH < px) {
        obstacle.passed = 1;
        state.cleared++;
        state.score += barCount(obstacle);
        emit("point");
      }
    }
    // Forget obstacles that left the screen.
    while (state.obstacles.length > 0 && state.obstacles[0]!.x + OBSTACLE_WIDTH < 0) {
      state.obstacles.shift();
    }

    state.tick++;
  },

  isOver: (state) => state.dead === 1,
  score: (state) => state.score,
};

export const FLIP_OBSTACLE_WIDTH = OBSTACLE_WIDTH;
export const FLIP_MAX_FALL = MAX_FALL;
