/** Longest frame the rendered body and its clips integrate in full; beyond it damping has converged anyway. */
export const MAX_BODY_STEP = 0.5;
/** Frames longer than this are stalls (hidden tab, GC pause) and advance only STALL_STEP: the same rule as sanctuary-locomotion. */
export const STALL_FRAME = 2.5, STALL_STEP = 0.1;

/** Seconds the rendered body, its damping and its animation mixer advance for a frame of `delta` seconds. Real time
 * up to MAX_BODY_STEP, so on slow frames the body keeps up with the explorer and the clips play at true speed. */
export function bodyStep(delta: number): number {
  if (!Number.isFinite(delta) || delta <= 0) return 0;
  return delta > STALL_FRAME ? STALL_STEP : Math.min(delta, MAX_BODY_STEP);
}
