// `bun run build` (landing-chatgoldgpt S2, S7): a static site in dist/ whose HTML already carries the page, and hashed assets.
import { beforeAll, describe, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const dist = join(root, "dist");
let built = { code: -1, err: "" };

beforeAll(() => {
  const p = Bun.spawnSync(["bun", "run", "scripts/build.ts"], { cwd: root });
  built = { code: p.exitCode, err: p.stderr.toString() };
}, 60_000);

describe("bun run build", () => {
  test("succeeds", () => {
    expect(built.err).toBe("");
    expect(built.code).toBe(0);
  });

  test("index.html holds the rendered page, its stylesheet and its script, and no template marker", () => {
    const html = readFileSync(join(dist, "index.html"), "utf8");
    // the headline is in the server HTML, before any script runs (landing-flashi: the hero's three lines)
    const h1 = html.match(/<h1[^>]*>[\s\S]*?<\/h1>/)![0];
    expect(h1.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim()).toBe("Responde cada chat. Aparta cada unidad. Verifica cada pago.");
    expect(html).toContain('href="https://crm.chatgoldgpt.com/#/signup"');
    expect(html).toMatch(/<link rel="stylesheet" href="\/assets\/main-[a-z0-9]+\.css"/);
    expect(html).toMatch(/<script type="module" src="\/assets\/main-[a-z0-9]+\.js"><\/script>/);
    expect(html).not.toMatch(/%[A-Z]+%/);
  });

  test("every asset index.html names exists, and the favicon is copied", () => {
    const html = readFileSync(join(dist, "index.html"), "utf8");
    for (const [, path] of html.matchAll(/(?:href|src)="(\/assets\/[^"]+)"/g)) expect(existsSync(join(dist, path!))).toBe(true);
    expect(existsSync(join(dist, "favicon.svg"))).toBe(true);
    expect(existsSync(join(dist, "brand", "chatgold-icon-1000.png"))).toBe(true); // the 1000x1000 icon export (L35 T31)
    expect(readdirSync(join(dist, "assets")).length).toBeGreaterThan(1);
  });

  test("three.js is not in the entry script: it is a separate chunk the entry imports later (S4, S7)", () => {
    const js = readdirSync(join(dist, "assets")).filter((f) => f.endsWith(".js"));
    const entry = readFileSync(join(dist, "assets", js.find((f) => f.startsWith("main-"))!), "utf8");
    expect(entry).not.toContain("WebGLRenderer");
    const scene = js.filter((f) => f.startsWith("chunk-")).find((c) => readFileSync(join(dist, "assets", c), "utf8").includes("WebGLRenderer"));
    expect(scene).toBeDefined();
    expect(entry).toContain(`import("./${scene}")`);
  });

  test("Meta's domain verification tag is the first element of <head>", () => {
    const html = readFileSync(join(dist, "index.html"), "utf8");
    expect(html).toMatch(/<head>\s*<meta name="facebook-domain-verification" content="xv87njls0552376nq0oo21qiczy2ab" \/>/);
  });

  test("every page, the landing and each legal page, opens <head> with Meta's tag and carries the author credit (landing-corety S6)", () => {
    for (const file of ["index.html", "privacy.html", "terms.html", "data-deletion.html"]) {
      const html = readFileSync(join(dist, file), "utf8");
      expect(html, file).toMatch(/<head>\s*<meta name="facebook-domain-verification" content="xv87njls0552376nq0oo21qiczy2ab" \/>/);
      expect(html, file).toMatch(
        /<a href="https:\/\/angeltech90\.github\.io\/portafolio-angel-molina\/" target="_blank" rel="noopener noreferrer">Created by ANGEL AUGUSTO MOLINA SAYAVERDE<\/a>/,
      );
    }
  });

  test("the legal pages Meta's App Review needs are built, in both languages, linked from the footer (meta-tech-provider S6)", () => {
    const pages: [string, string, string][] = [
      ["privacy.html", "Política de privacidad", "Privacy policy"],
      ["terms.html", "Términos del servicio", "Terms of service"],
      ["data-deletion.html", "Eliminación de datos", "Data deletion"],
    ];
    for (const [file, es, en] of pages) {
      const html = readFileSync(join(dist, file), "utf8");
      expect(html, file).toContain(`<h1>${es}</h1>`);
      expect(html, file).toContain(`<h2 id="en">${en}</h2>`);
      expect(html, file).toMatch(/<link rel="stylesheet" href="\/assets\/main-[a-z0-9]+\.css"/);
      expect(html, file).not.toContain("<script");
      expect(html, file).not.toMatch(/%[A-Z]+%/);
    }
    expect(readFileSync(join(dist, "data-deletion.html"), "utf8")).toContain("WhatsApp");
    const index = readFileSync(join(dist, "index.html"), "utf8");
    for (const href of ["/privacy", "/terms", "/data-deletion"]) expect(index).toContain(`href="${href}"`);
  });
});
