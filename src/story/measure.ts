// Measure: the Meta atom connects its chart spheres one link at a time, holds, and lets go
// in reverse. Pure, so the 3D atom, the caption and the sound all read the same beats.

/** Ads (chart spheres) the atom connects. */
export const MEASURE_LINKS = 6;
/** Seconds each link takes to draw, and the pause with everything connected. */
export const LINK_S = 0.7;
export const HOLD_S = 1.6;

/** Small deterministic shuffle so the order looks random but tests and replays agree. */
export function shuffled(count: number, seed: number): number[] {
  const order = Array.from({ length: count }, (_, i) => i);
  let s = seed >>> 0 || 1;
  for (let i = count - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return order;
}

/** Link progress (0..1 each) at a time: connect in order, hold, disconnect in reverse. */
export function linkProgress(seconds: number, count: number): number[] {
  const span = count * LINK_S;
  const cycle = span * 2 + HOLD_S * 2;
  const t = ((seconds % cycle) + cycle) % cycle;
  return Array.from({ length: count }, (_, i) => {
    if (t < span) return Math.min(1, Math.max(0, (t - i * LINK_S) / LINK_S));
    if (t < span + HOLD_S) return 1;
    const back = t - span - HOLD_S;
    if (back < span) return 1 - Math.min(1, Math.max(0, (back - (count - 1 - i) * LINK_S) / LINK_S));
    return 0;
  });
}

export interface MeasureState {
  /** Ads fully connected right now. */
  linked: number;
  /** Every chat has its origin. */
  all: boolean;
}

export function measureStateAt(ms: number): MeasureState {
  const linked = linkProgress(ms / 1000, MEASURE_LINKS).filter((p) => p >= 1).length;
  return { linked, all: linked === MEASURE_LINKS };
}

/** Resting moment: everything connected. */
export const MEASURE_REST_MS = (MEASURE_LINKS * LINK_S + HOLD_S / 2) * 1000;
