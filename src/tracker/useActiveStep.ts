import { useEffect, useState } from "react";

/**
 * The step of the last `[data-step]` section whose top has passed the middle of the
 * viewport; -1 above the first one. Read from positions on scroll (not from crossings), so a
 * jump through several sections, such as a header link, lands on the right step too.
 */
export function useActiveStep(): number {
  const [step, setStep] = useState(-1);
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-step]"));
    if (!sections.length) return;
    let frame = 0;
    const read = (): void => {
      frame = 0;
      const middle = window.innerHeight / 2;
      let current = -1;
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= middle) current = Number(section.dataset.step);
      }
      setStep(current);
    };
    const onScroll = (): void => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);
  return step;
}
