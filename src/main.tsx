// The stylesheets, in the order the single-file preview inlines them (scripts/preview.ts); the build emits them as one hashed file.
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/sections.css";
import "./styles/hud.css";
import "./styles/reveal.css";
import { createRoot, hydrateRoot } from "react-dom/client";
import { App } from "./App";
import { startReveal } from "./reveal/reveal";
import { mountScenes } from "./scene/mount";

const root = document.getElementById("root");
if (root) {
  // The build prints the page into #root; hydrate it. An empty root (dev) renders from scratch.
  if (root.firstElementChild) hydrateRoot(root, <App initialLang="es" />);
  else createRoot(root).render(<App initialLang="es" />);
  // Reveal and 3D start after the first paint; neither is needed to read the page.
  requestAnimationFrame(() => {
    startReveal();
    mountScenes();
  });
}
