// The Meta Pixel is removed (landing-flashi L5: "remove the meta pixel"): no page loads Meta's tracking, and the CSP is back to 'self' only.
import { beforeAll, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CSP } from "../server";

const root = join(import.meta.dir, "..");
const dist = join(root, "dist");
// The build is run here, not assumed: a stale dist/ must not pass this test.
beforeAll(() => {
  const p = Bun.spawnSync(["bun", "run", "scripts/build.ts"], { cwd: root });
  if (p.exitCode !== 0) throw new Error(p.stderr.toString());
}, 60_000);

describe("no Meta Pixel", () => {
  test("no page carries the pixel, its script host or its tracking image; Meta's domain tag stays", () => {
    for (const file of ["index.html", "privacy.html", "terms.html", "data-deletion.html"]) {
      const html = readFileSync(join(dist, file), "utf8");
      for (const gone of ["fbq(", "Meta Pixel", "connect.facebook.net", "facebook.com/tr", "<noscript>"]) expect(html, `${file}: ${gone}`).not.toContain(gone);
      expect(html, file).toMatch(/<head>\s*<meta name="facebook-domain-verification" content="xv87njls0552376nq0oo21qiczy2ab" \/>/);
    }
    expect(readFileSync(join(dist, "index.html"), "utf8")).not.toMatch(/<script>(?!<\/script>)/); // no inline script at all
  });

  test("the CSP allows 'self' only: no inline script hash and no Facebook host", () => {
    expect(CSP).toBe(
      "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'",
    );
  });
});
