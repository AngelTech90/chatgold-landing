import { ACESFilmicToneMapping, Vector3, WebGLRenderer } from "three";
import { nowMs } from "../loop/clock";
import { REGISTRY } from "./registry";
import { budgetFor, readDevice, type Budget } from "./settings";
import { paletteFor } from "./theme";
import type { SceneView } from "./types";
import { isViewName, type ViewName } from "./views";

// One renderer for the whole page: a fixed canvas behind the content, one view per
// [data-scene] stage, clipped by scissor. Views are built when their stage comes within 25%
// of the viewport, drawn only on screen and inside the device budget; the loop stops when
// nothing is visible or the tab is hidden.

interface Entry {
  el: HTMLElement;
  name: ViewName;
  view: SceneView | null;
  near: boolean;
  visible: boolean;
  last: number;
}

export function startKit(): () => void {
  const canvas = document.createElement("canvas");
  canvas.className = "kit-canvas";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.setClearColor(0x000000, 0);

  let budget: Budget = budgetFor(readDevice());
  const env = () => ({ palette: paletteFor(document.documentElement.dataset.theme), budget });
  const entries: Entry[] = [];
  document.querySelectorAll<HTMLElement>("[data-scene]").forEach((el) => {
    const name = el.dataset.scene;
    if (isViewName(name)) entries.push({ el, name, view: null, near: false, visible: false, last: 0 });
  });
  const byEl = new Map(entries.map((e) => [e.el as Element, e]));

  const pointer = { x: 0, y: 0, at: -1e9 };
  const onPointer = (ev: PointerEvent): void => {
    pointer.x = ev.clientX;
    pointer.y = ev.clientY;
    pointer.at = performance.now();
  };
  const onTap = (ev: Event): void => byEl.get(ev.currentTarget as Element)?.view?.poke?.();
  window.addEventListener("pointermove", onPointer, { passive: true });
  window.addEventListener("pointerdown", onPointer, { passive: true });
  entries.forEach((e) => e.el.addEventListener("click", onTap));

  let width = 0;
  let height = 0;
  let raf = 0;
  let lost = false;
  const projected = new Vector3();

  const draw = (): void => {
    raf = 0;
    const live = entries.filter((e) => e.visible);
    if (lost || document.hidden || live.length === 0) return;
    raf = requestAnimationFrame(draw);

    const bounds = canvas.getBoundingClientRect();
    if (bounds.width !== width || bounds.height !== height) {
      width = bounds.width;
      height = bounds.height;
      budget = budgetFor(readDevice());
      renderer.setPixelRatio(budget.pixelRatio);
      renderer.setSize(width, height, false);
    }
    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);

    // Biggest on-screen stages first; the budget decides how many animate.
    const ranked = live
      .map((e) => {
        const r = e.el.getBoundingClientRect();
        const shown = Math.max(0, Math.min(r.bottom, bounds.bottom) - Math.max(r.top, bounds.top));
        return { e, r, shown };
      })
      .sort((a, b) => b.shown - a.shown);
    const now = performance.now();
    ranked.forEach(({ e, r, shown }, rank) => {
      const on = rank < budget.maxViews && shown > 0 && r.width > 0;
      e.el.toggleAttribute("data-live", on);
      if (!on) return;
      e.view ??= REGISTRY[e.name](env());
      const view = e.view;
      const left = r.left - bounds.left;
      const bottom = bounds.bottom - r.bottom;
      renderer.setViewport(left, bottom, r.width, r.height);
      renderer.setScissor(left, bottom, r.width, r.height);
      const active = now - pointer.at < 2500;
      view.update({
        ms: nowMs(),
        pick: e.el.dataset.pick ?? "",
        dt: Math.min(0.05, e.last ? (now - e.last) / 1000 : 0.016),
        aspect: r.width / r.height,
        pointer: {
          x: Math.max(-1, Math.min(1, ((pointer.x - r.left) / r.width) * 2 - 1)),
          y: Math.max(-1, Math.min(1, 1 - ((pointer.y - r.top) / r.height) * 2)),
          active,
        },
      });
      e.last = now;
      renderer.render(view.scene, view.camera);
      // Anchors go out through the CSSOM (the CSP forbids inline style attributes).
      const anchors = view.anchors?.();
      if (anchors) {
        for (const [key, world] of Object.entries(anchors)) {
          projected.copy(world).project(view.camera);
          e.el.style.setProperty(`--${key}-x`, `${((projected.x + 1) / 2) * r.width}px`);
          e.el.style.setProperty(`--${key}-y`, `${((1 - projected.y) / 2) * r.height}px`);
        }
      }
    });
    document.documentElement.classList.add("kit-on");
  };
  const wake = (): void => {
    if (!raf) raf = requestAnimationFrame(draw);
  };

  const nearObserver = new IntersectionObserver(
    (items) => {
      for (const item of items) {
        const e = byEl.get(item.target);
        if (!e) continue;
        e.near = item.isIntersecting;
        // Build ahead of time so the first visible frame is not the expensive one; free a
        // stage once it is far away, so twenty stages never live in memory at once.
        if (e.near && !e.view && !lost) e.view = REGISTRY[e.name](env());
        if (!e.near && e.view) {
          e.view.dispose();
          e.view = null;
        }
      }
    },
    { rootMargin: "60% 0px" },
  );
  const seenObserver = new IntersectionObserver((items) => {
    for (const item of items) {
      const e = byEl.get(item.target);
      if (!e) continue;
      e.visible = item.isIntersecting;
      e.last = 0;
      if (!e.visible) e.el.removeAttribute("data-live");
    }
    wake();
  });
  entries.forEach((e) => {
    nearObserver.observe(e.el);
    seenObserver.observe(e.el);
  });

  const dropViews = (): void => {
    for (const e of entries) {
      e.view?.dispose();
      e.view = null;
    }
  };
  // A theme change rebuilds the views with the new palette.
  const themeObserver = new MutationObserver(() => {
    dropViews();
    wake();
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const onVisibility = (): void => wake();
  document.addEventListener("visibilitychange", onVisibility);
  const onLost = (ev: Event): void => {
    ev.preventDefault();
    lost = true;
    document.documentElement.classList.remove("kit-on");
  };
  const onRestored = (): void => {
    lost = false;
    dropViews();
    wake();
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  return () => {
    cancelAnimationFrame(raf);
    nearObserver.disconnect();
    seenObserver.disconnect();
    themeObserver.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("pointermove", onPointer);
    window.removeEventListener("pointerdown", onPointer);
    entries.forEach((e) => {
      e.el.removeEventListener("click", onTap);
      e.el.removeAttribute("data-live");
    });
    dropViews();
    renderer.dispose();
    canvas.remove();
    document.documentElement.classList.remove("kit-on");
  };
}
