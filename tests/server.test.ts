// The landing VPS's web server (landing-chatgoldgpt S8): static files from the built site, nothing else. The handler is called directly
// on a scratch site, so no port is opened.
import { afterAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CSP, createHandler, landingLimitEnabled, resolveListen, withLimit } from "../server";

const site = mkdtempSync(join(tmpdir(), "landing-site-"));
mkdirSync(join(site, "assets"));
writeFileSync(join(site, "index.html"), "<!doctype html><h1>ChatGoldGPT</h1>");
writeFileSync(join(site, "assets", "main-abc123.js"), "console.log(1)");
writeFileSync(join(site, "assets", "main-abc123.css"), "body{}");
writeFileSync(join(site, "favicon.svg"), "<svg/>");
writeFileSync(join(site, "privacy.html"), "<!doctype html><h1>Privacy</h1>");
writeFileSync(join(tmpdir(), "landing-secret.txt"), "secret"); // a file next to the site, never served
afterAll(() => rmSync(site, { recursive: true, force: true }));

const handle = createHandler(site);
const get = (path: string, init: RequestInit = {}) => handle(new Request(`http://landing.test${path}`, init));

describe("pages and assets", () => {
  test("/ is index.html, revalidated on every visit, with the security headers", async () => {
    const r = await get("/");
    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(r.headers.get("cache-control")).toBe("no-cache");
    expect(await r.text()).toBe("<!doctype html><h1>ChatGoldGPT</h1>");
    expect(r.headers.get("content-security-policy")).toBe(CSP); // its exact value: tests/no-pixel.test.ts
    expect(r.headers.get("x-content-type-options")).toBe("nosniff");
    expect(r.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
    expect(r.headers.get("x-frame-options")).toBe("DENY");
    expect(r.headers.get("permissions-policy")).toBe("camera=(), microphone=(), geolocation=()");
  });

  test("/index.html is the same page", async () => {
    expect(await (await get("/index.html")).text()).toBe("<!doctype html><h1>ChatGoldGPT</h1>");
  });

  test("hashed assets are cached for a year, immutable, with their type", async () => {
    const js = await get("/assets/main-abc123.js");
    expect(js.status).toBe(200);
    expect(js.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
    expect(js.headers.get("content-type")).toStartWith("text/javascript");
    expect((await get("/assets/main-abc123.css")).headers.get("content-type")).toStartWith("text/css");
  });

  test("other files are cached for an hour", async () => {
    const r = await get("/favicon.svg");
    expect(r.status).toBe(200);
    expect(r.headers.get("cache-control")).toBe("public, max-age=3600");
    expect(r.headers.get("content-type")).toStartWith("image/svg+xml");
  });

  test("HEAD answers like GET without a body", async () => {
    const r = await get("/", { method: "HEAD" });
    expect(r.status).toBe(200);
    expect(await r.text()).toBe("");
  });
});

describe("clean page addresses (meta-tech-provider S6)", () => {
  test("/privacy is privacy.html, revalidated, with the security headers; a name with no page is still a 404", async () => {
    const r = await get("/privacy");
    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(r.headers.get("cache-control")).toBe("no-cache");
    expect(r.headers.get("x-frame-options")).toBe("DENY");
    expect(await r.text()).toBe("<!doctype html><h1>Privacy</h1>");
    expect((await get("/privacy/")).status).toBe(404);
    expect((await get("/favicon")).status).toBe(404); // only .html pages answer without their extension
  });
});

describe("refusals", () => {
  test("an unknown path is a 404 with the headers, not the page", async () => {
    const r = await get("/nope");
    expect(r.status).toBe(404);
    expect(r.headers.get("x-content-type-options")).toBe("nosniff");
    expect(await r.text()).toBe("Not found");
  });

  test("nothing outside the site is served, however the path is written", async () => {
    for (const p of ["/../landing-secret.txt", "/%2e%2e/landing-secret.txt", "/assets/%2e%2e/%2e%2e/landing-secret.txt", "/..%2flanding-secret.txt", "/%00index.html", "/assets/"]) {
      const r = await get(p);
      expect(r.status, p).toBe(404);
      expect(await r.text(), p).toBe("Not found");
    }
  });

  test("a directory is not listed", async () => {
    expect((await get("/assets")).status).toBe(404);
  });

  test("only GET and HEAD: anything else is a 405 naming them", async () => {
    for (const method of ["POST", "PUT", "DELETE", "OPTIONS"]) {
      const r = await get("/", { method });
      expect(r.status, method).toBe(405);
      expect(r.headers.get("allow")).toBe("GET, HEAD");
    }
  });
});

describe("health", () => {
  test("/health answers ok while the site has its index.html", async () => {
    const r = await get("/health");
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ ok: true });
    expect(r.headers.get("cache-control")).toBe("no-store");
  });

  test("/health fails when the built site is missing", async () => {
    const r = await createHandler(join(site, "missing"))(new Request("http://landing.test/health"));
    expect(r.status).toBe(503);
    expect(await r.json()).toEqual({ ok: false, error: "no index.html in the site directory" });
  });
});

describe("per-IP limit (entry-rate-limit S4, S5)", () => {
  const limited = (now: () => number, maxKeys?: number) => {
    const h = withLimit(handle, { now, maxKeys });
    return (path: string, ip?: string, peer = "10.77.0.1") => h(new Request(`http://landing.test${path}`, { headers: ip ? { "cf-connecting-ip": ip } : {} }), peer);
  };

  test("a burst of 60 per client IP, then a plain-text 429 with Retry-After and the security headers; 20 a second come back", async () => {
    let clock = 0;
    const get = limited(() => clock);
    for (let i = 0; i < 60; i++) expect((await get("/", "203.0.113.7")).status).toBe(200);
    const r = await get("/", "203.0.113.7");
    expect(r.status).toBe(429);
    expect(r.headers.get("retry-after")).toBe("1");
    expect(r.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(r.headers.get("x-frame-options")).toBe("DENY");
    expect(await r.text()).toBe("Too many requests");
    expect((await get("/", "198.51.100.1")).status).toBe(200);
    clock += 1000;
    for (let i = 0; i < 20; i++) expect((await get("/", "203.0.113.7")).status).toBe(200);
    expect((await get("/", "203.0.113.7")).status).toBe(429);
  });

  test("/health is never limited, and without CF-Connecting-IP the peer address is the client", async () => {
    const get = limited(() => 0);
    for (let i = 0; i < 61; i++) await get("/");
    expect((await get("/")).status).toBe(429);
    expect((await get("/", undefined, "10.77.0.9")).status).toBe(200);
    for (let i = 0; i < 100; i++) expect((await get("/health")).status).toBe(200);
  });

  test("a flood of addresses keeps at most maxKeys buckets and still limits", async () => {
    const get = limited(() => 0, 3);
    for (let i = 0; i < 10; i++) await get("/", `192.0.2.${i}`);
    for (let i = 0; i < 60; i++) await get("/", "203.0.113.7");
    expect((await get("/", "203.0.113.7")).status).toBe(429);
  });

  test("on by default, off only with RATE_LIMIT=off", () => {
    expect(landingLimitEnabled({})).toBe(true);
    expect(landingLimitEnabled({ RATE_LIMIT: "off" })).toBe(false);
  });
});

describe("listen address", () => {
  test("LANDING_LISTEN wins, else PORT binds 0.0.0.0:PORT, else default 0.0.0.0:8200", () => {
    expect(resolveListen({ LANDING_LISTEN: "127.0.0.1:9000", PORT: "3000" })).toEqual({ hostname: "127.0.0.1", port: 9000 });
    expect(resolveListen({ PORT: "3000" })).toEqual({ hostname: "0.0.0.0", port: 3000 });
    expect(resolveListen({})).toEqual({ hostname: "0.0.0.0", port: 8200 });
  });
});
