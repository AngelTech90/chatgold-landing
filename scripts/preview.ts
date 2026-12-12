// Builds preview/index.html: the whole landing in ONE file (CSS, JS, three.js and the font
// inlined) so it can be opened from disk or hosted anywhere. This is a review tool only.
// Production keeps using scripts/build.ts (code splitting, hashed assets, pinned <head>).
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { App } from "../src/App";
import { COPY } from "../src/content";

const root = join(import.meta.dir, "..");
const out = join(root, "preview");

const result = await Bun.build({
  entrypoints: [join(root, "scripts/preview-entry.tsx")],
  minify: true,
  target: "browser",
  define: { "process.env.NODE_ENV": '"production"' },
});
if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}
const js = (await result.outputs[0]!.text()).replaceAll("</script", "<\\/script");

const font = Buffer.from(
  await Bun.file(join(root, "node_modules/@fontsource-variable/sora/files/sora-latin-wght-normal.woff2")).arrayBuffer(),
).toString("base64");
const styles = ["tokens", "base", "sections", "hud", "reveal"];
let css = "";
for (const name of styles) css += await Bun.file(join(root, `src/styles/${name}.css`)).text();
css = css.replace('url("/fonts/sora-latin-wght-normal.woff2")', `url("data:font/woff2;base64,${font}")`);

const copy = COPY.es;
const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#0f1419">
<title>${copy.meta.title}</title>
<meta name="description" content="${copy.meta.description}">
<style>${css}</style>
</head>
<body>
<div id="root">${renderToString(createElement(App, { initialLang: "es" }))}</div>
<script type="module">${js}</script>
</body>
</html>
`;
await mkdir(out, { recursive: true });
await Bun.write(join(out, "index.html"), html);
console.log(`preview/index.html ${(html.length / 1024).toFixed(0)} kB`);
