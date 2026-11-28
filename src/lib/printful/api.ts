const BASE = "https://api.printful.com";

export type PfStore = { id: number; name: string; type?: string };
export type PfSyncProductSummary = { id: number; external_id?: string; name: string; variants: number; synced: number; thumbnail_url?: string; is_ignored?: boolean };
export type PfSyncVariant = {
  id: number; external_id?: string; name: string; synced?: boolean; sku?: string | null; retail_price: string | null; currency?: string; is_ignored?: boolean;
  availability_status?: string;
  product?: { variant_id?: number; product_id?: number; image?: string; name?: string };
  files?: { type?: string; preview_url?: string | null; thumbnail_url?: string | null; visible?: boolean }[];
};
export type PfSyncProduct = { sync_product: { id: number; name: string; thumbnail_url?: string; is_ignored?: boolean }; sync_variants: PfSyncVariant[] };
export type PfRecipient = { name: string; address1: string; address2: string; city: string; state_code: string; country_code: string; zip: string; phone: string; email: string };
export type PfOrderInput = { external_id: string; shipping: string; recipient: PfRecipient; items: { sync_variant_id: number; quantity: number }[] };
export type PfOrder = { id: number; external_id?: string; status: string };

/** An error from Printful. `retryable` is true for temporary problems (network, rate limit, 5xx) and false when asking again cannot help. */
export class PrintfulError extends Error {
  constructor(message: string, public status: number, public retryable: boolean) { super(message); }
}

type Fetch = typeof fetch;

/** A thin, server-only client for one store's Printful account. `storeId` is only needed for account-level tokens; a store token already knows its store. `fetchImpl` lets tests stand in for the network. */
export class Printful {
  constructor(private token: string, private storeId = "", private fetchImpl: Fetch = fetch) {}

  private async call<T>(method: string, path: string, body?: unknown, tries = 3): Promise<T> {
    let last: PrintfulError | null = null;
    for (let i = 0; i < tries; i++) {
      try {
        const res = await this.fetchImpl(`${BASE}${path}`, {
          method,
          headers: { Authorization: `Bearer ${this.token}`, "Content-Type": "application/json", "User-Agent": "SparkMerchant/1.0", ...(this.storeId ? { "X-PF-Store-Id": this.storeId } : {}) },
          body: body === undefined ? undefined : JSON.stringify(body),
          signal: AbortSignal.timeout(20_000),
        });
        if (res.status === 429 || res.status >= 500) { last = new PrintfulError(`Printful is busy (${res.status}).`, res.status, true); await new Promise((r) => setTimeout(r, 500 * (i + 1) * (res.status === 429 ? 4 : 1))); continue; }
        const text = await res.text();
        if (!res.ok) {
          let msg = text.slice(0, 300);
          try { const j = JSON.parse(text); msg = j.error?.message ?? j.result ?? j.error ?? msg; if (typeof msg !== "string") msg = JSON.stringify(msg).slice(0, 300); } catch { /* keep the raw text */ }
          throw new PrintfulError(res.status === 401 ? `Printful rejected the token (${msg}). Check it is correct, has not expired, and was made for this store.` : res.status === 403 ? `Printful says this token is not allowed to do that: ${msg}` : `Printful said ${res.status}: ${msg}`, res.status, false);
        }
        return (text ? JSON.parse(text) : {}) as T;
      } catch (e) {
        if (e instanceof PrintfulError) { if (!e.retryable) throw e; last = e; continue; }
        last = new PrintfulError(e instanceof Error ? e.message : "Could not reach Printful.", 0, true);
        await new Promise((r) => setTimeout(r, 500 * (i + 1)));
      }
    }
    throw last ?? new PrintfulError("Could not reach Printful.", 0, true);
  }

  /** The stores this token can see (a store token sees only its own). Also proves the token works. */
  async stores() { return (await this.call<{ result: PfStore[] }>("GET", "/stores")).result ?? []; }

  /**
   * Prove the token works. Account-wide tokens can list stores; a token made for one store usually cannot, so for those we make a small
   * call it is allowed to make instead (one store product). Returns the stores when Printful lists them, otherwise an empty list.
   */
  async verify(): Promise<PfStore[]> {
    try { return await this.stores(); }
    catch (e) {
      if (!(e instanceof PrintfulError) || (e.status !== 401 && e.status !== 403)) throw e;
      await this.call("GET", "/store/products?offset=0&limit=1"); // throws a clear error if the token is really wrong
      return [];
    }
  }

  /** Every sync product in the store (all pages). */
  async listProducts(): Promise<PfSyncProductSummary[]> {
    const out: PfSyncProductSummary[] = [];
    for (let offset = 0; offset < 4000; offset += 100) {
      const r = await this.call<{ result: PfSyncProductSummary[]; paging?: { total: number } }>("GET", `/store/products?offset=${offset}&limit=100`);
      out.push(...(r.result ?? []));
      if (offset + 100 >= (r.paging?.total ?? 0)) break;
    }
    return out;
  }
  async getProduct(id: number | string) { return (await this.call<{ result: PfSyncProduct }>("GET", `/store/products/${encodeURIComponent(String(id))}`)).result; }

  /** Create an order and confirm it for fulfilment in one go. Printful refuses a repeat of an external_id, which is what makes sending safe to retry. */
  async createOrder(o: PfOrderInput) { return (await this.call<{ result: PfOrder }>("POST", "/orders?confirm=true", o)).result; }
  /** Find an order by our own order number. */
  async getOrderByExternalId(externalId: string) { return (await this.call<{ result: PfOrder }>("GET", `/orders/@${encodeURIComponent(externalId)}`)).result; }
  /** Printful only cancels an order that has not gone into fulfilment yet. */
  async cancelOrder(id: number | string) { return (await this.call<{ result: PfOrder }>("DELETE", `/orders/${encodeURIComponent(String(id))}`)).result; }

  /** Point Printful's webhooks at `url` for the given event types. */
  setWebhooks(url: string, types: string[]) { return this.call<{ result: { url: string; types: string[] } }>("POST", "/webhooks", { url, types }); }
  getWebhooks() { return this.call<{ result: { url: string; types: string[] } }>("GET", "/webhooks"); }
}
