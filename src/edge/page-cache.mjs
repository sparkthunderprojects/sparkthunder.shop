/**
 * Edge page cache for the storefront.
 *
 * Cloudflare does not cache a Worker's own responses, so the "public, s-maxage=30, stale-while-revalidate=120" the site already sends
 * (see src/lib/cache-policy.ts) did nothing: every visit rebuilt the page. This wraps the site's handler and keeps those pages in the
 * Workers cache for exactly the time the page asked for. Nothing is cached unless the page itself says it may be shared.
 *
 * The cache key is the full address, host included, so one store's page is never served for another store's domain.
 */

const TRACKING = /^(utm_|fbclid$|gclid$|msclkid$|mc_|_ga$|ref$)/i;
/** Anything that can differ per visitor or that is not a normal page view goes straight through. */
const PRIVATE_PATH = /^\/(admin|api|auth|account|cart|checkout|_next|compare|wishlist|search|track-order|unsubscribe|stock-alerts|reviews|questions)(\/|$)/;
const PRIVATE_COOKIE = /(^|;\s*)(spark-preview-store|spark-admin-store)=/;

export const parseCacheControl = (cc) => ({
  smax: Number(/s-maxage=(\d+)/i.exec(cc || "")?.[1] ?? 0),
  swr: Number(/stale-while-revalidate=(\d+)/i.exec(cc || "")?.[1] ?? 0),
  shared: /(^|,\s*)public(\s*,|$)/i.test(cc || "") && !/(private|no-store|no-cache)/i.test(cc || ""),
});

/** True when this request may be answered from (or stored in) the shared cache. */
export function bypass(request) {
  if (request.method !== "GET") return true;
  const h = request.headers;
  if (h.get("authorization") || h.get("range")) return true;
  // The app router asks for page data (not HTML) at the same address with these; they must never share a cache entry with HTML.
  if (h.get("rsc") || h.get("next-router-prefetch") || h.get("next-router-state-tree") || h.get("next-url") || h.get("x-nextjs-data")) return true;
  if (PRIVATE_COOKIE.test(h.get("cookie") || "")) return true;
  const url = new URL(request.url);
  if (url.searchParams.has("_rsc") || url.searchParams.has("preview")) return true;
  if (PRIVATE_PATH.test(url.pathname) || /\.[a-z0-9]{2,5}$/i.test(url.pathname)) return true;
  return false;
}

export function cacheKey(request) {
  const url = new URL(request.url);
  for (const k of [...url.searchParams.keys()]) if (TRACKING.test(k)) url.searchParams.delete(k);
  url.searchParams.sort();
  url.hash = "";
  return new Request(url.toString(), { method: "GET" });
}

/** Whether a fresh response from the site may be stored. */
export function storable(res) {
  if (res.status !== 200 || res.headers.get("set-cookie")) return false;
  if (!/text\/html/i.test(res.headers.get("content-type") || "")) return false;
  const cc = parseCacheControl(res.headers.get("cache-control"));
  return cc.shared && cc.smax > 0;
}

/**
 * @param {{ fetch: (request: Request, env: unknown, ctx: { waitUntil: (p: Promise<unknown>) => void }) => Promise<Response> }} site
 * @param {{ cache?: Cache, now?: () => number }} [opts]
 */
export function withPageCache(site, opts = {}) {
  const now = opts.now ?? (() => Date.now());
  return {
    async fetch(request, env, ctx) {
      let cache;
      try { cache = opts.cache ?? globalThis.caches?.default; } catch { cache = undefined; }
      if (!cache || bypass(request)) return site.fetch(request, env, ctx);
      const key = cacheKey(request);

      const origin = async () => {
        const res = await site.fetch(request, env, ctx);
        if (!storable(res)) return res;
        const cc = parseCacheControl(res.headers.get("cache-control"));
        const copy = new Response(res.clone().body, res);
        // The stored copy lives for the whole fresh + stale window; the real policy travels in x-edge-cc.
        copy.headers.set("x-edge-cc", res.headers.get("cache-control"));
        copy.headers.set("x-edge-stored", String(now()));
        copy.headers.set("cache-control", `public, max-age=${cc.smax + cc.swr}`);
        ctx.waitUntil(cache.put(key, copy).catch(() => {}));
        const out = new Response(res.body, res);
        out.headers.set("x-edge-cache", "MISS");
        return out;
      };

      let hit;
      try { hit = await cache.match(key); } catch { hit = undefined; }
      if (!hit) return origin();
      const policy = parseCacheControl(hit.headers.get("x-edge-cc"));
      const age = (now() - Number(hit.headers.get("x-edge-stored") || 0)) / 1000;
      const serve = (state) => {
        const out = new Response(hit.body, hit);
        out.headers.set("cache-control", hit.headers.get("x-edge-cc") || "");
        out.headers.set("x-edge-cache", state);
        out.headers.set("age", String(Math.max(0, Math.floor(age))));
        out.headers.delete("x-edge-cc"); out.headers.delete("x-edge-stored");
        return out;
      };
      if (age < policy.smax) return serve("HIT");
      if (age < policy.smax + policy.swr) {
        ctx.waitUntil(origin().then((r) => r.arrayBuffer()).catch(() => {})); // read it out so the stored copy finishes too
        return serve("STALE");
      }
      return origin();
    },
  };
}
