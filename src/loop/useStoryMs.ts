import { useEffect, useState, type RefObject } from "react";
import { nowMs } from "./clock";

/**
 * The shared clock as React state, refreshed every 100 ms while the element is on screen.
 * Starts at `restMs` (server render, first paint, reduced motion) so the resting state is
 * what ships in the HTML.
 */
export function useStoryMs(ref: RefObject<HTMLElement | null>, restMs: number): number {
  const [ms, setMs] = useState(restMs);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    const tick = (): void => {
      if (!document.hidden) setMs(nowMs());
    };
    const observer = new IntersectionObserver(([entry]) => {
      window.clearInterval(timer);
      timer = entry?.isIntersecting ? window.setInterval(tick, 100) : 0;
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, [ref]);
  return ms;
}
