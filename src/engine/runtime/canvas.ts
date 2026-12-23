export interface CanvasFit {
  /** Device pixels per world pixel. */
  scale: number;
  /** Offset of the world inside the canvas, in device pixels. */
  offsetX: number;
  offsetY: number;
}

/**
 * Sizes the canvas backing store to its CSS size times the device pixel ratio
 * (sharp on high-density screens) and computes a letterboxed world transform.
 */
export function fitCanvas(canvas: HTMLCanvasElement, worldWidth: number, worldHeight: number): CanvasFit {
  const dpr = Math.min(globalThis.devicePixelRatio || 1, 3);
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(1, Math.round(rect.width * dpr));
  const height = Math.max(1, Math.round(rect.height * dpr));
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const scale = Math.min(width / worldWidth, height / worldHeight);
  return {
    scale,
    offsetX: Math.floor((width - worldWidth * scale) / 2),
    offsetY: Math.floor((height - worldHeight * scale) / 2),
  };
}
