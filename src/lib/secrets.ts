import { createClient } from "@supabase/supabase-js";
import { createFakeClient } from "@/lib/db/fake";
import { SUPABASE_SERVICE_KEY, SUPABASE_URL, isDemo } from "@/lib/db/env";
import { DEFAULT_STORE_ID } from "@/lib/db/stores";

/** Credentials that belong to one store. Kept in a table only the server's service key can read; never sent to a browser. */
export type StoreSecrets = { stripeSecret: string; stripeWebhookSecret: string; resendKey: string; emailFrom: string; printifyToken: string; printifyShopId: string; printifyWebhookSecret: string; printfulToken: string; printfulStoreId: string; printfulWebhookSecret: string; elixirKey: string };

const EMPTY: StoreSecrets = { stripeSecret: "", stripeWebhookSecret: "", resendKey: "", emailFrom: "", printifyToken: "", printifyShopId: "", printifyWebhookSecret: "", printfulToken: "", printfulStoreId: "", printfulWebhookSecret: "", elixirKey: "" };

function db() {
  if (isDemo) return createFakeClient() as never as ReturnType<typeof createClient>;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) return null;
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, { auth: { persistSession: false } });
}

const memo = new Map<string, { at: number; v: StoreSecrets }>();

/**
 * Secrets for a store. The original store may fall back to the platform's environment variables;
 * every other store must have its own, so a new store can never charge customers into (or email from) another store's accounts.
 */
export async function getStoreSecrets(storeId: string): Promise<StoreSecrets> {
  const hit = memo.get(storeId);
  if (hit && Date.now() - hit.at < 30_000) return hit.v;
  const client = db();
  let v = EMPTY;
  if (client) {
    const { data } = await client.from("store_secrets").select("*").eq("store_id", storeId).maybeSingle();
    const r = data as { stripe_secret?: string; stripe_webhook_secret?: string; resend_key?: string; email_from?: string; printify_token?: string; printify_shop_id?: string; printify_webhook_secret?: string; printful_token?: string; printful_store_id?: string; printful_webhook_secret?: string; elixir_key?: string } | null;
    if (r) v = { stripeSecret: r.stripe_secret ?? "", stripeWebhookSecret: r.stripe_webhook_secret ?? "", resendKey: r.resend_key ?? "", emailFrom: r.email_from ?? "", printifyToken: r.printify_token ?? "", printifyShopId: r.printify_shop_id ?? "", printifyWebhookSecret: r.printify_webhook_secret ?? "", printfulToken: r.printful_token ?? "", printfulStoreId: r.printful_store_id ?? "", printfulWebhookSecret: r.printful_webhook_secret ?? "", elixirKey: r.elixir_key ?? "" };
  }
  if (storeId === DEFAULT_STORE_ID) {
    v = { stripeSecret: v.stripeSecret || process.env.STRIPE_SECRET_KEY || "", stripeWebhookSecret: v.stripeWebhookSecret || process.env.STRIPE_WEBHOOK_SECRET || "", resendKey: v.resendKey || process.env.RESEND_API_KEY || "", emailFrom: v.emailFrom || process.env.EMAIL_FROM || "", printifyToken: v.printifyToken, printifyShopId: v.printifyShopId, printifyWebhookSecret: v.printifyWebhookSecret, printfulToken: v.printfulToken || process.env.PRINTFUL_API_TOKEN || "", printfulStoreId: v.printfulStoreId || process.env.PRINTFUL_STORE_ID || "", printfulWebhookSecret: v.printfulWebhookSecret, elixirKey: v.elixirKey || process.env.ELIXIR_BRAND_KEY || "" };
  }
  if (memo.size > 300) memo.clear();
  memo.set(storeId, { at: Date.now(), v });
  return v;
}

export const forgetStoreSecrets = (storeId: string) => { memo.delete(storeId); };
