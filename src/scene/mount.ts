// Nothing here imports three: the page is complete without the scene. On idle, and only when
// WebGL exists and reduced motion is off, the kit chunk is loaded once.

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

let started = false;

export function mountScenes(): void {
  if (started || typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!document.querySelector("[data-scene]") || !hasWebGL()) return;
  started = true;
  const load = (): void => {
    void import("./kit").then(({ startKit }) => startKit());
  };
  if ("requestIdleCallback" in window) window.requestIdleCallback(load, { timeout: 1200 });
  else setTimeout(load, 200);
}
