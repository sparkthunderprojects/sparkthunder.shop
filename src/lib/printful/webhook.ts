import { timingSafeEqual } from "node:crypto";
import type { Db } from "@/lib/db/clients";
import { sendEmail } from "@/lib/email/send";
import { shippedEmail } from "@/lib/email/templates";
import { emitEvent, publicOrder } from "@/lib/webhooks/outbound";
import type { OrderRow } from "@/lib/shop/fulfil";

/** Printful's webhooks are not signed, so the address we give Printful carries a secret that only we and Printful know. */
export function verifySecret(given: string | null, secret: string): boolean {
  if (!secret || !given) return false;
  const a = Buffer.from(given), b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const WEBHOOK_TYPES = ["package_shipped", "package_returned", "order_failed", "order_canceled", "order_put_hold", "order_remove_hold"];

type Event = { type?: string; data?: { shipment?: { carrier?: string; service?: string; tracking_number?: string; tracking_url?: string }; order?: { id?: number | string; external_id?: string; status?: string }; reason?: string } };

/**
 * Apply a Printful event to the matching order. Safe to receive twice: a shipment we already recorded is not emailed again.
 * Returns what happened, for logging and tests.
 */
export async function handlePrintfulEvent(db: Db, ev: Event): Promise<"shipped" | "status" | "ignored" | "unknown-order" | "duplicate" | "attention"> {
  const pid = ev.data?.order?.id;
  if (pid === undefined || !ev.type) return "ignored";
  const { data } = await db.from("orders").select("*").eq("printful_order_id", String(pid)).maybeSingle();
  const o = data as (OrderRow & { printful_order_id?: string }) | null;
  if (!o) return "unknown-order";

  if (ev.type === "package_shipped") {
    const sh = ev.data?.shipment ?? {};
    const carrier = (sh.carrier ?? "").trim(), tracking = (sh.tracking_number ?? "").trim();
    if (o.status === "shipped" && o.tracking_number === tracking) return "duplicate";
    if (o.status === "cancelled") return "ignored";
    await db.from("orders").update({ status: "shipped", tracking_carrier: carrier, tracking_number: tracking, shipped_at: new Date().toISOString(), printful_status: "shipped", attention_reason: "" }).eq("id", o.id);
    if (o.email) await sendEmail({ to: o.email, ...shippedEmail({ number: o.number, name: o.name, carrier, tracking }) });
    await emitEvent(db, "order.shipped", publicOrder({ ...o, status: "shipped", tracking_carrier: carrier, tracking_number: tracking, shipped_at: new Date().toISOString() }));
    return "shipped";
  }
  if (ev.type === "order_failed" || ev.type === "package_returned" || ev.type === "order_put_hold") {
    const why = ev.type === "order_failed" ? "Printful could not make this order" : ev.type === "package_returned" ? "Printful reports the parcel was returned" : "Printful has put this order on hold";
    const note = `${why}${ev.data?.reason ? `: ${ev.data.reason}` : ""}. Check it in the Printful dashboard.`;
    if (o.attention_reason?.includes(note)) return "duplicate";
    await db.from("orders").update({ status: o.status === "shipped" ? o.status : "attention", printful_status: ev.type, attention_reason: [o.attention_reason, note].filter(Boolean).join("\n") }).eq("id", o.id);
    return "attention";
  }
  if (ev.type === "order_canceled") { await db.from("orders").update({ printful_status: "canceled" }).eq("id", o.id); return "status"; }
  if (ev.type === "order_remove_hold") { await db.from("orders").update({ printful_status: "in-production" }).eq("id", o.id); return "status"; }
  return "ignored";
}
