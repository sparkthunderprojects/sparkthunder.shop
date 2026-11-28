import { log } from "@/lib/log";
import { serviceClient } from "@/lib/db/clients";
import { currentStoreId } from "@/lib/db/stores";
import { getStoreSecrets } from "@/lib/secrets";
import { handlePrintfulEvent, verifySecret } from "@/lib/printful/webhook";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const storeId = await currentStoreId();
  const secret = (await getStoreSecrets(storeId)).printfulWebhookSecret;
  const raw = await req.text();
  if (!secret) return new Response("Webhook is not configured", { status: 400 });
  if (!verifySecret(new URL(req.url).searchParams.get("k"), secret)) { await log.warn("printful.bad_secret", "A Printful webhook with a wrong secret was rejected"); return new Response("Invalid secret", { status: 400 }); }
  const db = serviceClient(storeId);
  if (!db) return new Response("Database not configured", { status: 500 });
  try { await handlePrintfulEvent(db, JSON.parse(raw)); }
  catch (e) { await log.error("printful.webhook_failed", "Could not apply a Printful event; Printful will retry", { error: e }, { storeId }); return new Response("Failed", { status: 500 }); }
  return new Response("ok");
}
