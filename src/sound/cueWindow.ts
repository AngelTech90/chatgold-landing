import type { CueRequest } from "./cues";

// Look-ahead scheduling. Captions tick roughly every 100 ms, and a busy phone can deliver a
// tick late, but a thud that lands 100 ms after the box does sounds wrong. So each tick
// schedules, on the audio clock, every cue due in the next stretch of the story, with its
// exact delay. Pure: the hook supplies the times, tests supply jittery ones.

/** How far past "now" a tick schedules, and how finely the story is sampled. */
export const LOOKAHEAD_MS = 180;
export const GRAIN_MS = 20;
/** A jump bigger than this (a seek, or a return to the tab) starts fresh instead of catching up. */
export const GAP_MS = 400;

export interface TimedCue extends CueRequest {
  /** Milliseconds from now at which the cue is due. */
  delay: number;
}

export class CueWindow {
  /** Story time up to which cues have already been handed out. */
  private until = Number.NEGATIVE_INFINITY;

  /** Every cue due between what was already scheduled and `now + LOOKAHEAD_MS`, each exactly once. */
  take<S>(now: number, stateAt: (ms: number) => S, diff: (before: S, after: S) => CueRequest[]): TimedCue[] {
    if (now < this.until - GAP_MS || now > this.until + GAP_MS) this.until = now;
    const out: TimedCue[] = [];
    let t = this.until;
    while (t + GRAIN_MS <= now + LOOKAHEAD_MS) {
      const next = t + GRAIN_MS;
      for (const request of diff(stateAt(t), stateAt(next))) out.push({ ...request, delay: Math.max(0, next - now) });
      t = next;
    }
    this.until = t;
    return out;
  }
}
