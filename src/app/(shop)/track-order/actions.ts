"use server";

import { rateLimit, LIMITS, wait } from "@/lib/ratelimit";
import { serviceClient } from "@/lib/db/clients";
import { getCommerce } from "@/lib/commerce";
import { normaliseOrderNumber } from "@/lib/track-order";
import type { OrderRow } from "@/lib/shop/fulfil";

export type TrackedOrder = {
  number: string;
  status: OrderRow["status"];
  createdAt: string;
  shippedAt: string | null;
  trackingCarrier: string;
  trackingNumber: string;
  /** Posted items only (gift cards are emailed, not shipped). */
  items: { name: string; qty: number }[];
  hasPostedItems: boolean;
};
export type TrackResult = { ok: true; order: TrackedOrder } | { ok: false; error: string };

const NOT_FOUND = "We could not find an order with those details. Check the order number and the email address you used at checkout.";

/**
 * Guest order lookup: needs the order number AND the email on the order, and says the same thing whichever one is wrong,
 * so it cannot be used to find out which emails have ordered. Returns progress and tracking only, never an address or payment details.
 */
export async function trackOrderAction(numberInput: string, emailInput: string): Promise<TrackResult> {
  const email = String(emailInput ?? "").trim().toLowerCase();
  {
    const r = await rateLimit("orderLookup", LIMITS.orderLookup, `order:${email || "none"}`);
    if (!r.ok) return { ok: false, error: `Too many attempts. Please wait ${wait(r)} and try again.` };
  }
  { const r = await rateLimit("orderLookup", LIMITS.orderLookup); if (!r.ok) return { ok: false, error: `Too many attempts. Please wait ${wait(r)} and try again.` }; }
  const { codePrefix } = await getCommerce();
  const number = normaliseOrderNumber(String(numberInput ?? ""), codePrefix);
  if (!number || !/^\S+@\S+\.\S+$/.test(email)) return { ok: false, error: "Enter your order number and the email address you used at checkout." };
  const db = serviceClient();
  if (!db) return { ok: false, error: "Order tracking is not available yet." };
  const { data, error } = await db.from("orders").select("*").eq("number", number).maybeSingle();
  if (error) return { ok: false, error: "We could not check that right now. Please try again shortly." };
  const o = data as OrderRow | null;
  if (!o || (o.email ?? "").trim().toLowerCase() !== email) return { ok: false, error: NOT_FOUND };
  const posted = o.items.filter((l) => l.type === "product");
  return {
    ok: true,
    order: {
      number: o.number, status: o.status, createdAt: o.created_at, shippedAt: o.shipped_at,
      trackingCarrier: o.tracking_carrier ?? "", trackingNumber: o.tracking_number ?? "",
      items: posted.map((l) => ({ name: l.name, qty: l.qty })),
      hasPostedItems: posted.length > 0,
    },
  };
}
