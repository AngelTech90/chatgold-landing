import { useEffect, useRef, type RefObject } from "react";
import type { CueRequest } from "./cues";
import { CueWindow } from "./cueWindow";
import { playCue, soundEnabled } from "./engine";

/** A stage sounds only while most of it is on screen, so two stages never talk over each other. */
const AUDIBLE_RATIO = 0.55;

/**
 * Schedules a story's cues a moment ahead of each caption tick, on the audio clock, so a
 * sound lands with the 3D beat it belongs to. `ref` is the caption element; its stage
 * decides whether the story is audible.
 */
export function useStoryCues<S>(
  ref: RefObject<HTMLElement | null>,
  ms: number,
  stateAt: (ms: number) => S,
  diff: (before: S, after: S) => CueRequest[],
): void {
  const audible = useRef(false);
  const cues = useRef<CueWindow | null>(null);

  useEffect(() => {
    const el = ref.current?.closest(".stage") ?? ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        audible.current = (entry?.intersectionRatio ?? 0) >= AUDIBLE_RATIO;
      },
      { threshold: [0, AUDIBLE_RATIO, 1] },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);

  useEffect(() => {
    if (!soundEnabled() || !audible.current) return;
    cues.current ??= new CueWindow();
    for (const cue of cues.current.take(ms, stateAt, diff)) playCue(cue.cue, cue.step, cue.delay);
  }, [ms, stateAt, diff]);
}
