// Stories are pure data: a list of named segments looped forever. Tests pin every beat.

export interface Seg<N extends string> {
  readonly name: N;
  readonly ms: number;
}

export interface Cursor<N extends string> {
  /** Segment name and its index in the list. */
  name: N;
  index: number;
  /** Progress through the segment, 0..1, and elapsed milliseconds in it. */
  t: number;
  ms: number;
  /** How many full loops have completed. */
  loop: number;
}

/** A caption line: not yet reached, loading dots, confirmed, or flagged for the owner. */
export type LineStatus = "wait" | "dots" | "done" | "flag";

/** Dots show this long before a line confirms (same rhythm as the original popup). */
export const DOTS_MS = 600;

export const totalMs = <N extends string>(segs: readonly Seg<N>[]): number => segs.reduce((sum, s) => sum + s.ms, 0);

export function cursorAt<N extends string>(segs: readonly Seg<N>[], ms: number): Cursor<N> {
  const total = totalMs(segs);
  const safe = Math.max(0, ms);
  const loop = Math.floor(safe / total);
  let rest = safe - loop * total;
  for (let index = 0; index < segs.length; index++) {
    const seg = segs[index]!;
    if (rest < seg.ms || index === segs.length - 1) {
      return { name: seg.name, index, t: Math.min(1, rest / seg.ms), ms: rest, loop };
    }
    rest -= seg.ms;
  }
  throw new Error("empty timeline");
}

/** Start of a segment (first match from `fromIndex`) in milliseconds from loop start. */
export function startOf<N extends string>(segs: readonly Seg<N>[], name: N, fromIndex = 0): number {
  let at = 0;
  for (let i = 0; i < segs.length; i++) {
    if (i >= fromIndex && segs[i]!.name === name) return at;
    at += segs[i]!.ms;
  }
  throw new Error(`no segment ${name}`);
}

/**
 * Position along a move with gentle start and stop: accelerate over `edge`, cruise, brake.
 * Returns 0..1 for t in 0..1.
 */
export function trapezoid(t: number, edge = 0.12): number {
  const c = Math.min(1, Math.max(0, t));
  const k = 1 / (2 * edge * (1 - edge));
  if (c < edge) return k * c * c;
  if (c > 1 - edge) return 1 - k * (1 - c) * (1 - c);
  return (c - edge / 2) / (1 - edge);
}

/** Status of a line that confirms at `at` (0..1) inside a segment lasting `segMs`. */
export function lineAt(t: number, at: number, segMs: number): LineStatus {
  if (t >= at) return "done";
  return t >= at - DOTS_MS / segMs ? "dots" : "wait";
}
