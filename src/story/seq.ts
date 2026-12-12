import type { LineStatus } from "./timeline";

// A sequence story: a lead-in, then N steps one after another, then a hold with everything
// done, looped. Most feature stages are exactly this (seven layers, eight networks, four
// backup steps), so they share one pure timeline and differ only in numbers.

export interface SeqSpec {
  steps: number;
  stepMs: number;
  /** Before the first step (the clip arrives, the owner approves). */
  leadMs: number;
  /** After the last step, with every line confirmed. */
  holdMs: number;
}

export interface SeqState {
  phase: "lead" | "run" | "hold";
  /** Progress through the current phase, 0..1. */
  phaseT: number;
  /** Step in progress (equals `steps` while holding). */
  step: number;
  /** Progress through the step in progress, 0..1. */
  t: number;
  /** Steps completed. */
  done: number;
  loop: number;
}

export const seqTotal = (spec: SeqSpec): number => spec.leadMs + spec.steps * spec.stepMs + spec.holdMs;
/** Resting moment: everything done, early in the hold. */
export const seqRest = (spec: SeqSpec): number => spec.leadMs + spec.steps * spec.stepMs + Math.min(600, spec.holdMs / 2);

export function seqAt(spec: SeqSpec, ms: number): SeqState {
  const total = seqTotal(spec);
  const safe = Math.max(0, ms);
  const loop = Math.floor(safe / total);
  const at = safe - loop * total;
  if (at < spec.leadMs) return { phase: "lead", phaseT: at / spec.leadMs, step: 0, t: 0, done: 0, loop };
  const run = at - spec.leadMs;
  const span = spec.steps * spec.stepMs;
  if (run < span) {
    const step = Math.floor(run / spec.stepMs);
    return { phase: "run", phaseT: run / span, step, t: run / spec.stepMs - step, done: step, loop };
  }
  return { phase: "hold", phaseT: spec.holdMs ? (run - span) / spec.holdMs : 1, step: spec.steps, t: 1, done: spec.steps, loop };
}

/** Caption status of line `index`: confirmed, in progress, or not reached. */
export function seqLine(state: SeqState, index: number): LineStatus {
  if (index < state.done) return "done";
  return state.phase === "run" && index === state.step ? "dots" : "wait";
}

/** How far step `index` has got, 0..1 (for a counter that fills while its step runs). */
export function seqFill(state: SeqState, index: number): number {
  if (index < state.done) return 1;
  return state.phase === "run" && index === state.step ? state.t : 0;
}
