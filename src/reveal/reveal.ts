// Text blocks marked `data-reveal` rise in when they enter the viewport and reset when they
// leave, so the reveal replays. The root class is only added here: without JS or with
// reduced motion everything is simply visible.
export function startReveal(): () => void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  document.documentElement.classList.add("reveal-on");
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) entry.target.classList.toggle("is-in", entry.isIntersecting);
    },
    { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
  );
  document.querySelectorAll("[data-reveal]").forEach((el) => observer.observe(el));
  return () => {
    observer.disconnect();
    document.documentElement.classList.remove("reveal-on");
  };
}
