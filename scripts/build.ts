// Builds the landing into dist/ with bun (landing-chatgoldgpt S2): the scripts and styles as hashed files under dist/assets/, the page
// rendered to HTML into index.html (text first: it paints before any script runs), and public/ copied as it is.
//   bun run build            (from landing/)
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { App } from "../src/App";
import { COPY } from "../src/content";
import { LEGAL_PAGES } from "../src/legal";
import { LegalPage } from "../src/pages/LegalPage";

const root = join(import.meta.dir, "..");
const dist = join(root, "dist");
rmSync(dist, { recursive: true, force: true });
mkdirSync(join(dist, "assets"), { recursive: true });

const result = await Bun.build({
  entrypoints: [join(root, "src", "main.tsx")],
  outdir: join(dist, "assets"),
  target: "browser",
  minify: true,
  splitting: true, // the three.js scene is its own chunk, loaded after the page is up
  external: ["/fonts/*"], // the headline font is copied as a file of its own below, not inlined as base64 into the stylesheet
  naming: { entry: "[name]-[hash].[ext]", chunk: "chunk-[hash].[ext]", asset: "[name]-[hash].[ext]" },
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
});
if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}

const out = (kind: string, ext: string) => result.outputs.find((o) => o.kind === kind && o.path.endsWith(ext));
const js = out("entry-point", ".js");
const css = result.outputs.find((o) => o.path.endsWith(".css"));
if (!js || !css) {
  console.error("build: no entry script or stylesheet in the output");
  process.exit(1);
}

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const html = readFileSync(join(root, "index.html"), "utf8")
  .replaceAll("%TITLE%", escape(COPY.es.meta.title))
  .replaceAll("%DESCRIPTION%", escape(COPY.es.meta.description))
  .replaceAll("%CSS%", `/assets/${basename(css.path)}`)
  .replaceAll("%JS%", `/assets/${basename(js.path)}`)
  .replace("%APP%", () => renderToString(createElement(App, { initialLang: "es" })));
writeFileSync(join(dist, "index.html"), html);

// The legal pages (meta-tech-provider S6): static HTML with the same stylesheet and no script, served at /privacy, /terms, /data-deletion.
for (const page of LEGAL_PAGES) {
  const title = `${page.es.title} · ${page.en.title} · ChatGoldGPT`;
  writeFileSync(join(dist, `${page.slug}.html`), `<!doctype html>
<html lang="es">
  <head>
    <meta name="facebook-domain-verification" content="xv87njls0552376nq0oo21qiczy2ab" />
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>${escape(title)}</title>
    <meta name="color-scheme" content="dark" />
    <link rel="canonical" href="https://chatgoldgpt.com/${page.slug}" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="stylesheet" href="/assets/${basename(css.path)}" />
  </head>
  <body>
    ${renderToStaticMarkup(createElement(LegalPage, { page }))}
  </body>
</html>
`);
}
if (existsSync(join(root, "public"))) cpSync(join(root, "public"), dist, { recursive: true });
// The headline font (landing-corety L5): Sora's latin variable file, served by the site itself (the CSP allows only 'self').
mkdirSync(join(dist, "fonts"), { recursive: true });
cpSync(join(root, "node_modules", "@fontsource-variable", "sora", "files", "sora-latin-wght-normal.woff2"), join(dist, "fonts", "sora-latin-wght-normal.woff2"));

const kb = (n: number) => `${(n / 1024).toFixed(1)} kB`;
for (const o of result.outputs) console.log(`${basename(o.path).padEnd(36)} ${kb(o.size)}`);
console.log(`index.html${" ".repeat(27)}${kb(html.length)}`);
