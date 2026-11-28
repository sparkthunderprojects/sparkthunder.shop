import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/db/clients";

const sent: { to: string; subject: string }[] = [];
vi.mock("@/lib/commerce", () => ({ getCommerce: async () => ({ codePrefix: "SPK", supportEmail: "o@shop.test" }) }));
vi.mock("@/lib/email/send", () => ({ sendEmail: async (m: { to: string; subject: string }) => { sent.push({ to: m.to, subject: m.subject }); return { ok: true }; } }));
vi.mock("@/lib/secrets", () => ({ getStoreSecrets: async () => ({ printfulToken: "tok", printfulStoreId: "", printfulWebhookSecret: "sec", printifyToken: "", printifyShopId: "", printifyWebhookSecret: "", stripeSecret: "", stripeWebhookSecret: "", resendKey: "", emailFrom: "" }) }));

import { createFakeClient } from "@/lib/db/fake";
import { Printful, PrintfulError, type PfSyncProduct } from "@/lib/printful/api";
import { mapProduct, toPence, variantName } from "@/lib/printful/map";
import { syncPrintful } from "@/lib/printful/sync";
import { handlePrintfulEvent, verifySecret } from "@/lib/printful/webhook";
import { fulfilOrder } from "@/lib/shop/fulfil";

const g = globalThis as unknown as { __sparkFake?: unknown };
let db: Db;
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

const prod = (over: Partial<PfSyncProduct["sync_product"]> = {}): PfSyncProduct => ({
  sync_product: { id: 5551234, name: "Relic Stormer Tee", thumbnail_url: "https://files.cdn.printful.com/t.png", ...over },
  sync_variants: [
    { id: 9001, name: "Relic Stormer Tee - Black / S", synced: true, sku: "RS-BS", retail_price: "24.00", currency: "GBP", files: [{ type: "preview", preview_url: "https://files.cdn.printful.com/p1.png" }] },
    { id: 9002, name: "Relic Stormer Tee - Black / M", synced: true, sku: "RS-BM", retail_price: "24.00", currency: "GBP" },
    { id: 9003, name: "Relic Stormer Tee - White / M", synced: true, retail_price: "26.00", is_ignored: true },
    { id: 9004, name: "Relic Stormer Tee - White / L", synced: true, retail_price: null },
  ],
});

beforeEach(() => { g.__sparkFake = undefined; sent.length = 0; db = createFakeClient() as unknown as Db; });

describe("Printful client", () => {
  it("sends the bearer token and store header, and pages through products", async () => {
    const calls: { url: string; h: Record<string, string> }[] = [];
    const f = (async (url: string, init: RequestInit) => { calls.push({ url, h: init.headers as Record<string, string> }); return calls.length === 1 ? reply({ result: [{ id: 1, name: "a" }], paging: { total: 150 } }) : reply({ result: [{ id: 2, name: "b" }], paging: { total: 150 } }); }) as unknown as typeof fetch;
    const all = await new Printful("tok", "42", f).listProducts();
    expect(all.map((p) => p.id)).toEqual([1, 2]);
    expect(calls[0].h.Authorization).toBe("Bearer tok"); expect(calls[0].h["X-PF-Store-Id"]).toBe("42");
    expect(calls[1].url).toContain("offset=100");
  });
  it("retries a rate limit and explains a bad token", async () => {
    let n = 0;
    const ok = await new Printful("t", "", (async () => (++n < 2 ? reply({}, 429) : reply({ result: [{ id: 1, name: "S" }] }))) as unknown as typeof fetch).stores();
    expect(ok).toHaveLength(1); expect(n).toBe(2);
    await expect(new Printful("bad", "", (async () => reply({ error: { message: "no" } }, 401)) as unknown as typeof fetch).stores()).rejects.toThrow(/rejected the token/);
  }, 15000);
  it("marks 4xx as not retryable", async () => {
    const e = await new Printful("t", "", (async () => reply({ error: { message: "bad variant" } }, 400)) as unknown as typeof fetch).stores().catch((x) => x);
    expect(e).toBeInstanceOf(PrintfulError); expect(e.retryable).toBe(false); expect(e.message).toContain("bad variant");
  });
});

describe("mapping", () => {
  const choices = { franchiseSlug: "knightverge", categorySlug: "apparel" };
  it("prices in pence, strips the product name from options, skips ignored and unpriced variants", () => {
    expect(toPence("24.00")).toBe(2400); expect(toPence(null)).toBeNull(); expect(toPence("0")).toBeNull();
    expect(variantName("Relic Stormer Tee", { id: 1, name: "Relic Stormer Tee - Black / S" })).toBe("Black / S");
    const m = mapProduct(prod(), choices)!;
    expect(m.variants!.map((v) => v.name)).toEqual(["Black / S", "Black / M"]);
    expect(m.variants!.map((v) => v.externalId)).toEqual(["9001", "9002"]);
    expect(m.pricePence).toBe(2400); expect(m.trackStock).toBe(false); expect(m.printfulId).toBe("5551234");
    expect(m.variants![0].image).toBe("https://files.cdn.printful.com/p1.png");
    expect(m.slug).toMatch(/^relic-stormer-tee-pf\d+$/);
  });
  it("returns null when nothing can be sold", () => { expect(mapProduct({ ...prod(), sync_variants: [] }, choices)).toBeNull(); });
});

describe("import", () => {
  const choices = { franchiseSlug: "knightverge", categorySlug: "apparel" };
  const api = (list: PfSyncProduct[]) => ({ listProducts: async () => list.map((p) => ({ id: p.sync_product.id, name: p.sync_product.name, variants: 2, synced: 2 })), getProduct: async (id: number) => list.find((p) => p.sync_product.id === id)! });
  it("adds hidden, refreshes prices without touching edited text, hides what disappeared", async () => {
    let r = await syncPrintful(db, api([prod()]), choices);
    expect(r).toMatchObject({ added: 1, updated: 0 });
    const row = () => db.from("products").select("*").neq("printful_id", "").then((x) => (x.data as Record<string, unknown>[])[0]);
    expect((await row()).published).toBe(false); expect((await row()).printful_id).toBe("5551234");
    await db.from("products").update({ name: "My own name", published: true }).eq("printful_id", "5551234");
    const cheaper = prod(); cheaper.sync_variants[0].retail_price = "20.00";
    r = await syncPrintful(db, api([cheaper]), choices);
    expect(r).toMatchObject({ added: 0, updated: 1 });
    expect((await row()).name).toBe("My own name"); expect((await row()).price_pence).toBe(2000); expect((await row()).printful_id).toBe("5551234");
    r = await syncPrintful(db, api([]), choices);
    expect(r.hidden).toBe(1); expect((await row()).published).toBe(false);
  });
});

describe("webhook", () => {
  it("checks the secret", () => {
    expect(verifySecret("sec", "sec")).toBe(true); expect(verifySecret("sed", "sec")).toBe(false);
    expect(verifySecret(null, "sec")).toBe(false); expect(verifySecret("sec", "")).toBe(false);
  });
  it("marks the order shipped and emails once, even if Printful repeats the event", async () => {
    await db.from("orders").insert({ id: "o1", number: "SPK-1", status: "paid", email: "b@x.com", name: "B", printful_order_id: "77", items: [], tracking_number: "", tracking_carrier: "", attention_reason: "" });
    const ev = { type: "package_shipped", data: { order: { id: 77 }, shipment: { carrier: "ROYAL_MAIL", tracking_number: "RM123" } } };
    expect(await handlePrintfulEvent(db, ev)).toBe("shipped");
    expect(await handlePrintfulEvent(db, ev)).toBe("duplicate");
    expect(sent).toHaveLength(1);
    const o = (await db.from("orders").select("*").eq("id", "o1").maybeSingle()).data as Record<string, string>;
    expect(o.status).toBe("shipped"); expect(o.tracking_number).toBe("RM123");
    expect(await handlePrintfulEvent(db, { type: "package_shipped", data: { order: { id: 1 } } })).toBe("unknown-order");
  });
  it("flags a failed order for the owner once", async () => {
    await db.from("orders").insert({ id: "o2", number: "SPK-2", status: "paid", email: "", name: "", printful_order_id: "88", items: [], attention_reason: "" });
    const ev = { type: "order_failed", data: { order: { id: 88 }, reason: "bad file" } };
    expect(await handlePrintfulEvent(db, ev)).toBe("attention");
    expect(await handlePrintfulEvent(db, ev)).toBe("duplicate");
    const o = (await db.from("orders").select("*").eq("id", "o2").maybeSingle()).data as Record<string, string>;
    expect(o.status).toBe("attention"); expect(o.attention_reason).toContain("bad file");
  });
});

describe("ordering through fulfilment", () => {
  const session = (id: string) => ({ sessionId: id, paymentIntent: `pi_${id}`, email: "buyer@example.com", name: "Ada Lovelace", phone: "", storeId: "sparkthunder", address: { name: "Ada Lovelace", line1: "1 High St", line2: "", city: "London", postcode: "N1 1AA", country: "GB" } });
  async function setup(id: string) {
    await db.from("products").insert({ slug: "tee", sku: "TEE", name: "Tee", franchise_slug: "k", category_slug: "a", price_pence: 2400, in_stock: true, published: true, track_stock: false, variants: [{ name: "Black / M", externalId: "9002", pricePence: 2400, stockQty: 0, sku: "" }], bundle_items: [], printful_id: "5551234" });
    const lines = [{ type: "product", slug: "tee", variant: "Black / M", name: "Tee", sku: "TEE", unitPence: 2400, qty: 2, image: "" }];
    await db.from("checkout_snapshots").insert({ id, payload: { lines, subtotalPence: 4800, shippingPence: 399, needsShipping: true, discount: null, giftCard: null, totalPence: 5199 } });
    return session(id);
  }
  const fetchMock = (log: { url: string; method?: string; body?: unknown }[], script: (url: string, method: string) => Response) => {
    vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => { const method = init?.method ?? "GET"; log.push({ url, method, body: init?.body ? JSON.parse(init.body as string) : undefined }); return script(url, method); });
  };

  it("creates the Printful order with the right items and recipient", async () => {
    const log: { url: string; method?: string; body?: unknown }[] = [];
    fetchMock(log, (url, m) => (m === "GET" && url.includes("/orders/@") ? reply({ error: { message: "not found" } }, 404) : reply({ result: { id: 4242, status: "pending" } })));
    const r = await fulfilOrder(db, await setup("cs_1"));
    const create = log.find((c) => c.method === "POST" && c.url.includes("/orders"))!.body as Record<string, unknown>;
    expect(create.items).toEqual([{ sync_variant_id: 9002, quantity: 2 }]);
    expect(create.recipient).toMatchObject({ name: "Ada Lovelace", country_code: "GB", zip: "N1 1AA", email: "buyer@example.com" });
    expect(create.external_id).toBe(r.order.number);
    const o = (await db.from("orders").select("*").eq("id", r.order.id).maybeSingle()).data as Record<string, unknown>;
    expect(o.printful_order_id).toBe("4242"); expect(o.status).toBe("paid");
    vi.unstubAllGlobals();
  });

  it("reuses an order Printful already has instead of creating a second", async () => {
    const log: { url: string; method?: string }[] = [];
    fetchMock(log, () => reply({ result: { id: 31, status: "pending" } }));
    const r = await fulfilOrder(db, await setup("cs_2"));
    expect(log.filter((c) => c.method === "POST")).toHaveLength(0);
    expect(((await db.from("orders").select("*").eq("id", r.order.id).maybeSingle()).data as Record<string, unknown>).printful_order_id).toBe("31");
    vi.unstubAllGlobals();
  });

  it("reports a Printful refusal to the owner instead of retrying forever", async () => {
    fetchMock([], (url, m) => (m === "GET" ? reply({ error: { message: "not found" } }, 404) : reply({ error: { message: "Address invalid" } }, 400)));
    const r = await fulfilOrder(db, await setup("cs_3"));
    expect(r.order.status).toBe("attention");
    expect(r.order.attention_reason).toContain("Printful refused the order");
    vi.unstubAllGlobals();
  });

  it("leaves orders with no Printful items alone", async () => {
    const log: { url: string }[] = [];
    fetchMock(log, () => reply({}));
    await db.from("products").insert({ slug: "mug", sku: "M", name: "Mug", franchise_slug: "k", category_slug: "a", price_pence: 1000, in_stock: true, published: true, track_stock: false, variants: [], bundle_items: [] });
    await db.from("checkout_snapshots").insert({ id: "cs_4", payload: { lines: [{ type: "product", slug: "mug", name: "Mug", sku: "M", unitPence: 1000, qty: 1, image: "" }], subtotalPence: 1000, shippingPence: 0, needsShipping: true, discount: null, giftCard: null, totalPence: 1000 } });
    await fulfilOrder(db, session("cs_4"));
    expect(log).toHaveLength(0);
    vi.unstubAllGlobals();
  });
});

describe("cancel at Printful on refund", () => {
  const orderRow = { id: "o9", number: "SPK-9", status: "paid", printful_order_id: "99", attention_reason: "", email: "", items: [] };
  it("cancels when Printful allows it", async () => {
    await db.from("orders").insert(orderRow);
    const { cancelAtPrintful } = await import("@/lib/shop/refund");
    expect(await cancelAtPrintful(db, "sparkthunder", orderRow, { cancelOrder: async () => ({ id: 99, status: "canceled" }) })).toBe("cancelled");
  });
  it("flags the order for the owner when Printful refuses", async () => {
    await db.from("orders").insert(orderRow);
    const { cancelAtPrintful } = await import("@/lib/shop/refund");
    expect(await cancelAtPrintful(db, "sparkthunder", orderRow, { cancelOrder: async () => { throw new PrintfulError("no", 400, false); } })).toBe("refused");
    const o = (await db.from("orders").select("*").eq("id", "o9").maybeSingle()).data as Record<string, string>;
    expect(o.status).toBe("attention"); expect(o.attention_reason).toContain("Cancel it in the Printful dashboard");
  });
});

describe("verify", () => {
  it("falls back to a store-products call when a store token cannot list stores", async () => {
    const urls: string[] = [];
    const f = (async (url: string) => { urls.push(url); return url.endsWith("/stores") ? reply({ error: { message: "scope" } }, 401) : reply({ result: [], paging: { total: 0 } }); }) as unknown as typeof fetch;
    expect(await new Printful("t", "", f).verify()).toEqual([]);
    expect(urls.some((u) => u.includes("/store/products"))).toBe(true);
  });
  it("still fails when the token is really wrong", async () => {
    const f = (async () => reply({ error: { message: "bad key" } }, 401)) as unknown as typeof fetch;
    await expect(new Printful("t", "", f).verify()).rejects.toThrow(/rejected the token \(bad key\)/);
  });
});
