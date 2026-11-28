"use server";

import { dbSetupProblem } from "@/lib/db/env";
import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { logActivity as audit } from "@/lib/admin/activity";
import { requireAdminAction } from "@/lib/admin/auth";
import { serviceClient } from "@/lib/db/clients";
import { currentStoreId } from "@/lib/db/stores";
import { forgetStoreSecrets, getStoreSecrets } from "@/lib/secrets";
import { Printful } from "@/lib/printful/api";
import { syncPrintful, type SyncResult } from "@/lib/printful/sync";
import { WEBHOOK_TYPES } from "@/lib/printful/webhook";

type R<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

async function client() {
  const storeId = await currentStoreId();
  const s = await getStoreSecrets(storeId);
  if (!s.printfulToken) throw new Error("Save your Printful token first.");
  return { storeId, secrets: s, api: new Printful(s.printfulToken, s.printfulStoreId) };
}

/** Save the token (and optionally the store id). Write-only: values are never shown again. A token made for one store needs no store id. */
export async function connectPrintfulAction(input: { token: string; storeId: string }): Promise<R<{ stores: { id: string; name: string }[]; printfulStoreId: string }>> {
  try {
    await requireAdminAction("settings");
    const storeId = await currentStoreId();
    const token = input.token.trim(), existing = await getStoreSecrets(storeId);
    const use = token || existing.printfulToken;
    if (!use) return { ok: false, error: "Paste your Printful token." };
    const stores = await new Printful(use, input.storeId.trim() || existing.printfulStoreId).verify(); // proves the token works
    let pfStore = input.storeId.trim() || existing.printfulStoreId;
    if (!pfStore && stores.length === 1) pfStore = String(stores[0].id);
    if (pfStore && stores.length && !stores.some((s) => String(s.id) === pfStore)) return { ok: false, error: "That store id is not visible to this Printful token." };
    const svc = serviceClient(storeId);
    if (!svc) return { ok: false, error: dbSetupProblem() };
    const { error } = await svc.from("store_secrets").upsert({ store_id: storeId, ...(token ? { printful_token: token } : {}), printful_store_id: pfStore }, { onConflict: "store_id" });
    if (error) return { ok: false, error: `${error.message}. Run the latest supabase/admin.sql.` };
    forgetStoreSecrets(storeId);
    await audit("printful.connect", "Connected this store to Printful (token is never logged)");
    revalidatePath("/admin/printful");
    return { ok: true, stores: stores.map((s) => ({ id: String(s.id), name: s.name })), printfulStoreId: pfStore };
  } catch (e) { return { ok: false, error: msg(e) }; }
}

export async function disconnectPrintfulAction(): Promise<R> {
  try {
    await requireAdminAction("settings");
    const storeId = await currentStoreId(), svc = serviceClient(storeId);
    if (!svc) return { ok: false, error: dbSetupProblem() };
    await svc.from("store_secrets").upsert({ store_id: storeId, printful_token: "", printful_store_id: "", printful_webhook_secret: "" }, { onConflict: "store_id" });
    forgetStoreSecrets(storeId);
    await audit("printful.disconnect", "Disconnected Printful. New orders will no longer be sent for printing.");
    revalidatePath("/admin/printful");
    return { ok: true };
  } catch (e) { return { ok: false, error: msg(e) }; }
}

/** Check the saved connection works right now, and say which Printful store it reaches. */
export async function testPrintfulAction(): Promise<R<{ stores: string[] }>> {
  try {
    await requireAdminAction("settings");
    const { api } = await client();
    const stores = await api.verify();
    return { ok: true, stores: stores.length ? stores.map((s) => `${s.name} (${s.id})`) : ["this token works for its own store"] };
  } catch (e) { return { ok: false, error: msg(e) }; }
}

export async function importPrintfulAction(input: { franchiseSlug: string; categorySlug: string; publishNew: boolean }): Promise<R<{ result: SyncResult }>> {
  try {
    const { db } = await requireAdminAction("settings");
    const { api } = await client();
    if (!input.franchiseSlug || !input.categorySlug) return { ok: false, error: "Choose where new products should go (a franchise and a category)." };
    const result = await syncPrintful(db, api, { franchiseSlug: input.franchiseSlug, categorySlug: input.categorySlug }, { publishNew: input.publishNew });
    await audit("printful.import", `Printful import: ${result.added} added, ${result.updated} updated, ${result.hidden} hidden`);
    revalidatePath("/admin/products"); revalidatePath("/admin/printful");
    return { ok: true, result };
  } catch (e) { return { ok: false, error: msg(e) }; }
}

/** Register the shipping webhook at Printful, pointing at this store's own domain. The address carries a fresh secret, stored here, because Printful does not sign its webhooks. */
export async function connectPrintfulWebhookAction(): Promise<R<{ url: string }>> {
  try {
    await requireAdminAction("settings");
    const { storeId, api } = await client();
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
    if (!host || /^(localhost|127\.)/.test(host)) return { ok: false, error: "Printful can only reach a public address. Do this from your live site, not from localhost." };
    const svc = serviceClient(storeId);
    if (!svc) return { ok: false, error: dbSetupProblem() };
    const secret = randomBytes(24).toString("hex");
    const url = `https://${host}/api/printful/webhook?k=${secret}`;
    await api.setWebhooks(url, WEBHOOK_TYPES);
    await svc.from("store_secrets").upsert({ store_id: storeId, printful_webhook_secret: secret }, { onConflict: "store_id" });
    forgetStoreSecrets(storeId);
    await audit("printful.webhook", "Connected Printful tracking updates");
    revalidatePath("/admin/printful");
    return { ok: true, url: `https://${host}/api/printful/webhook` };
  } catch (e) { return { ok: false, error: msg(e) }; }
}
