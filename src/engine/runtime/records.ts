/** Bests known when a game starts: the one stored on the device and the server's world best. */
export interface Bests {
  /** The player's best on this device, or null if none is stored. */
  personal: number | null;
  /** The world best known at game start (0 when nobody has scored yet). */
  world: number;
}

/** Ticks at which this game beat each best, or null while it has not. */
export interface RecordTicks {
  personal: number | null;
  world: number | null;
}

export interface RecordCrossings {
  personal: boolean;
  world: boolean;
}

/**
 * Tells whether the step from `previousScore` to `score` beats a best for the first time.
 * A best of 0 (or none) never counts: the first game on a device is not a "new best".
 * Scores may jump by several points at once, so this compares values, not steps of one.
 * Equal scores are not records.
 */
export function recordCrossings(previousScore: number, score: number, bests: Bests): RecordCrossings {
  const crosses = (best: number | null) => best !== null && best > 0 && previousScore <= best && score > best;
  return { personal: crosses(bests.personal), world: crosses(bests.world) };
}
