// The landing VPS's web server (landing-chatgoldgpt S8): the built site (dist/) and /health, nothing else. Front end only: no API, no
// cookies, no writes. Cloudflare terminates TLS in front of it (expose-cloudflare.sh); it listens on the private mesh.
//   LANDING_LISTEN  host:port, default 0.0.0.0:8200
//   LANDING_DIST    the built site, default ./dist next to this file
//   RATE_LIMIT      on by default; "off" turns off the per-IP limit (20 requests a second, bursts of 60; /health never limited)
import { statSync } from "node:fs";
import { join, resolve, sep } from "node:path";

// 'self' only: the site loads nothing from another host and runs no inline script (the Meta Pixel was removed, landing-flashi L5).
export const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'";

const SECURITY_HEADERS: Record<string, string> = {
  "content-security-policy": CSP,
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-frame-options": "DENY",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
};

const respond = (body: BodyInit | null, status: number, headers: Record<string, string> = {}) =>
  new Response(body, { status, headers: { ...SECURITY_HEADERS, ...headers } });
const notFound = () => respond("Not found", 404, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-cache" });

const isFile = (p: string) => {
  try {
    return statSync(p).isFile();
  } catch {
    return false;
  }
};

/** The file a URL path names inside the site, or null: a path that decodes outside it, holds a NUL byte or names no regular file. */
function siteFile(root: string, pathname: string): string | null {
  let path: string;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (path.includes("\0") || path.split(/[/\\]/).includes("..")) return null;
  if (path === "/") path = "/index.html";
  const file = resolve(root, `.${path}`);
  if (!file.startsWith(root + sep) || !isFile(file)) return null;
  return file;
}

function cacheFor(path: string): string {
  if (path.endsWith(".html")) return "no-cache"; // the page names the hashed assets: always revalidated
  if (path.startsWith(join("assets", ""))) return "public, max-age=31536000, immutable"; // hashed names never change content
  return "public, max-age=3600";
}

export function createHandler(siteDir: string): (req: Request) => Response {
  const root = resolve(siteDir);
  return (req) => {
    if (req.method !== "GET" && req.method !== "HEAD") return respond("Method not allowed", 405, { allow: "GET, HEAD", "content-type": "text/plain; charset=utf-8" });
    const { pathname } = new URL(req.url);
    if (pathname === "/health") {
      const ok = isFile(join(root, "index.html"));
      return respond(JSON.stringify(ok ? { ok } : { ok, error: "no index.html in the site directory" }), ok ? 200 : 503, {
        "content-type": "application/json", "cache-control": "no-store",
      });
    }
    // A page also answers at its name without ".html" (/privacy is privacy.html: the legal pages' addresses, meta-tech-provider S6).
    const file = siteFile(root, pathname) ?? (/^\/[a-z0-9-]+$/.test(pathname) ? siteFile(root, `${pathname}.html`) : null);
    if (!file) return notFound();
    const rel = file.slice(root.length + 1);
    const type = rel.endsWith(".html") ? "text/html; charset=utf-8" : Bun.file(file).type;
    return respond(req.method === "HEAD" ? null : Bun.file(file), 200, { "content-type": type, "cache-control": cacheFor(rel) });
  };
}

/** The landing's limit per client IP (entry-rate-limit S4): 20 requests a second, bursts of 60. */
export const LANDING_LIMIT = { rate: 20, burst: 60 };

/** The limit is on unless RATE_LIMIT=off. */
export function landingLimitEnabled(env: Record<string, string | undefined>): boolean {
  return env.RATE_LIMIT !== "off";
}

/**
 * handler behind a token bucket per client IP: Cloudflare's CF-Connecting-IP when present (the tunnel is the only public way in), else the
 * peer address. In memory (one process); the least recently used address goes first once maxKeys are held. /health is never limited.
 */
export function withLimit(
  handler: (req: Request) => Response,
  o: { now?: () => number; maxKeys?: number } = {},
): (req: Request, peer?: string) => Response {
  const now = o.now ?? Date.now;
  const maxKeys = o.maxKeys ?? 10_000;
  const held = new Map<string, { tokens: number; at: number }>();
  return (req, peer) => {
    if (new URL(req.url).pathname === "/health") return handler(req);
    const key = req.headers.get("cf-connecting-ip")?.trim() || peer || "unknown";
    const t = now();
    const prev = held.get(key);
    let tokens = prev ? Math.min(LANDING_LIMIT.burst, prev.tokens + ((t - prev.at) / 1000) * LANDING_LIMIT.rate) : LANDING_LIMIT.burst;
    held.delete(key);
    let wait = 0;
    if (tokens >= 1) tokens -= 1;
    else wait = Math.max(1, Math.ceil((1 - tokens) / LANDING_LIMIT.rate - 1e-9));
    while (held.size >= maxKeys) held.delete(held.keys().next().value!);
    held.set(key, { tokens, at: t });
    if (wait > 0) return respond("Too many requests", 429, { "content-type": "text/plain; charset=utf-8", "retry-after": String(wait), "cache-control": "no-store" });
    return handler(req);
  };
}

/** Resolve bind host and port: LANDING_LISTEN wins, else Railway's injected PORT on 0.0.0.0, else 0.0.0.0:8200. */
export function resolveListen(env: Record<string, string | undefined>): { hostname: string; port: number } {
  const raw = env.LANDING_LISTEN ?? (env.PORT ? `0.0.0.0:${env.PORT}` : "0.0.0.0:8200");
  const [hostname, port] = raw.split(/:(?=\d+$)/);
  return { hostname, port: Number(port) };
}

if (import.meta.main) {
  const { hostname, port } = resolveListen(process.env);
  const dist = process.env.LANDING_DIST ?? join(import.meta.dir, "dist");
  const handle = createHandler(dist);
  const limited = landingLimitEnabled(process.env) ? withLimit(handle) : undefined;
  const server = Bun.serve({ hostname, port, fetch: (req, srv) => (limited ? limited(req, srv.requestIP(req)?.address) : handle(req)) });
  console.log(`landing: serving ${resolve(dist)} on http://${server.hostname}:${server.port}`);
}
