// One clock for the 3D scenes and the DOM HUDs, so a hand and its caption stay in step.
let origin: number | null = null;

/** Milliseconds since the page first asked for the time; 0 on the server. */
export function nowMs(): number {
  if (typeof performance === "undefined") return 0;
  if (origin === null) origin = performance.now();
  return performance.now() - origin;
}

/** Jump the clock so that `nowMs()` reads `ms` (tests and the preview's beat inspector). */
export function seekClock(ms: number): void {
  if (typeof performance !== "undefined") origin = performance.now() - ms;
}
