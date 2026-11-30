import { describe, expect, it } from "vitest";
import { bypass, cacheKey, storable, withPageCache } from "../src/edge/page-cache.mjs";

const PUBLIC = "public, max-age=0, s-maxage=30, stale-while-revalidate=120";
function fakeCache() {
  const m = new Map<string, Response>();
  return { m, cache: { match: async (k: Request) => m.get(k.url)?.clone(), put: async (k: Request, r: Response) => { m.set(k.url, r.clone()); } } as unknown as Cache };
}
function setup(init: { cc?: string; cookie?: string; type?: string } = {}) {
  const f = fakeCache(); let calls = 0; let t = 1_000_000;
  const site = { fetch: async (req: Request) => { calls++; const h = new Headers({ "content-type": init.type ?? "text/html", "cache-control": init.cc ?? PUBLIC }); if (init.cookie) h.set("set-cookie", init.cookie); return new Response(`page ${new URL(req.url).host} ${calls}`, { status: 200, headers: h }); } };
  const pending: Promise<unknown>[] = [];
  const ctx = { waitUntil: (p: Promise<unknown>) => { pending.push(p); } };
  const w = withPageCache(site, { cache: f.cache, now: () => t });
  const get = async (url: string, headers: Record<string, string> = {}) => { const r = await w.fetch(new Request(url, { headers }), {}, ctx); const body = await r.text(); await Promise.all(pending.splice(0)); return { r, body }; };
  return { get, calls: () => calls, advance: (s: number) => { t += s * 1000; }, f };
}

describe("edge page cache", () => {
  it("stores a public page, then serves it without asking the site again", async () => {
    const s = setup();
    const a = await s.get("https://misspetty.com/shop");
    expect(a.r.headers.get("x-edge-cache")).toBe("MISS");
    const b = await s.get("https://misspetty.com/shop");
    expect(b.r.headers.get("x-edge-cache")).toBe("HIT");
    expect(b.body).toBe(a.body);
    expect(s.calls()).toBe(1);
    expect(b.r.headers.get("cache-control")).toBe(PUBLIC);
  });
  it("keeps each store's domain apart and ignores tracking parameters", async () => {
    const s = setup();
    await s.get("https://misspetty.com/shop");
    const other = await s.get("https://osaka76.com/shop");
    expect(other.r.headers.get("x-edge-cache")).toBe("MISS");
    expect(other.body).toContain("osaka76.com");
    const tracked = await s.get("https://misspetty.com/shop?utm_source=x&fbclid=y");
    expect(tracked.r.headers.get("x-edge-cache")).toBe("HIT");
    expect(cacheKey(new Request("https://a.com/x?b=2&a=1&utm_campaign=z")).url).toBe("https://a.com/x?a=1&b=2");
  });
  it("serves a stale copy while refreshing, then expires", async () => {
    const s = setup();
    await s.get("https://misspetty.com/");
    s.advance(60);
    const stale = await s.get("https://misspetty.com/");
    expect(stale.r.headers.get("x-edge-cache")).toBe("STALE");
    expect(s.calls()).toBe(2); // the refresh ran
    const fresh = await s.get("https://misspetty.com/");
    expect(fresh.r.headers.get("x-edge-cache")).toBe("HIT");
    s.advance(1000);
    const gone = await s.get("https://misspetty.com/");
    expect(gone.r.headers.get("x-edge-cache")).toBe("MISS");
  });
  it("never shares private traffic or non-page responses", async () => {
    const s = setup();
    for (const [url, h] of [
      ["https://misspetty.com/shop", { cookie: "spark-preview-store=petty" }],
      ["https://misspetty.com/shop", { rsc: "1" }],
      ["https://misspetty.com/shop?_rsc=abc", {}],
      ["https://misspetty.com/cart", {}],
      ["https://misspetty.com/admin", {}],
      ["https://misspetty.com/account", {}],
      ["https://misspetty.com/shop", { authorization: "Bearer x" }],
    ] as [string, Record<string, string>][]) {
      const r = await s.get(url, h);
      expect(r.r.headers.get("x-edge-cache"), url).toBeNull();
    }
    expect(s.f.m.size).toBe(0);
  });
  it("does not store pages that are private, set cookies or are not HTML", () => {
    const res = (cc: string, extra: Record<string, string> = {}) => new Response("x", { headers: { "content-type": "text/html", "cache-control": cc, ...extra } });
    expect(storable(res(PUBLIC))).toBe(true);
    expect(storable(res("private, no-cache, no-store, max-age=0, must-revalidate"))).toBe(false);
    expect(storable(res("public, max-age=0"))).toBe(false);
    expect(storable(res(PUBLIC, { "set-cookie": "a=b" }))).toBe(false);
    expect(storable(res(PUBLIC, { "content-type": "text/x-component" }))).toBe(false);
    expect(bypass(new Request("https://a.com/", { method: "POST" }))).toBe(true);
    expect(bypass(new Request("https://a.com/_next/static/x.js"))).toBe(true);
  });
});
