import type { Db } from "@/lib/db/clients";
import type { Snapshot } from "@/lib/shop/types";
import { Printful, PrintfulError, type PfRecipient } from "./api";

/** A reportable (not retryable) problem. fulfil.ts treats it as "tell the owner". */
export class PrintfulProblem extends Error {}

export type PrintfulState = { orderId?: string; sent?: boolean };

type Addr = Record<string, string> | null;

export function toPfRecipient(name: string, email: string, phone: string, a: Addr): PfRecipient {
  const country = (a?.country ?? "").toUpperCase();
  return { name: (name || a?.name || "Customer").trim(), address1: a?.line1 ?? "", address2: a?.line2 ?? "", city: a?.city ?? "", state_code: a?.state ?? "", country_code: country, zip: a?.postcode ?? "", phone: phone || "", email };
}

/** Which of an order's lines are Printful products, with the sync variant ids they need. Lines we cannot match are returned in `missing`. */
export async function printfulLines(db: Db, lines: Snapshot["lines"]) {
  const out: { sync_variant_id: number; quantity: number }[] = [], missing: string[] = [];
  let anyPrintful = false;
  for (const l of lines) {
    if (l.type !== "product") continue;
    const { data } = await db.from("products").select("printful_id, variants").eq("slug", l.slug).maybeSingle();
    const p = data as { printful_id?: string; variants?: { name: string; externalId?: string }[] | null } | null;
    if (!p?.printful_id) continue;
    anyPrintful = true;
    const v = (p.variants ?? []).find((x) => x.name === (l.variant ?? "")) ?? (!l.variant && (p.variants ?? []).length === 1 ? p.variants![0] : undefined);
    const id = Number(v?.externalId);
    if (!id) { missing.push(`${l.name}${l.variant ? ` (${l.variant})` : ""}`); continue; }
    out.push({ sync_variant_id: id, quantity: l.qty });
  }
  return { anyPrintful, lines: out, missing };
}

/**
 * Create the Printful order (confirmed for fulfilment). Safe to repeat: the order number is the external id, so a second create is
 * refused by Printful and the existing order is found instead. `save` is called once the Printful order id is known.
 */
export async function sendToPrintful(db: Db, api: Pick<Printful, "createOrder" | "getOrderByExternalId">, o: { number: string; email: string; name: string; phone: string; address: Addr; lines: Snapshot["lines"] }, state: PrintfulState, save: () => Promise<void>): Promise<{ touched: boolean }> {
  if (state.sent) return { touched: false };
  const pl = await printfulLines(db, o.lines);
  if (!pl.anyPrintful) return { touched: false };
  if (pl.missing.length) throw new PrintfulProblem(`Not sent to Printful: ${pl.missing.join(", ")} cannot be matched to a Printful option. Re-sync products and use Finish processing.`);
  if (!o.address?.line1 || !o.address.country) throw new PrintfulProblem("Not sent to Printful: the order has no delivery address.");
  try {
    if (!state.orderId) {
      // A repeat attempt may find the order already there from a try whose answer we never saw.
      const found = await api.getOrderByExternalId(o.number).catch((e) => { if (e instanceof PrintfulError && e.status === 404) return null; throw e; });
      if (found) state.orderId = String(found.id);
      else {
        try {
          const r = await api.createOrder({ external_id: o.number, shipping: "STANDARD", recipient: toPfRecipient(o.name, o.email, o.phone, o.address), items: pl.lines });
          state.orderId = String(r.id);
        } catch (e) {
          if (e instanceof PrintfulError && !e.retryable && /external|already|exist|duplicate/i.test(e.message)) {
            const again = await api.getOrderByExternalId(o.number);
            state.orderId = String(again.id);
          } else throw e;
        }
      }
      await save();
    }
    state.sent = true; await save();
    return { touched: true };
  } catch (e) {
    if (e instanceof PrintfulProblem) throw e;
    if (e instanceof PrintfulError && !e.retryable) throw new PrintfulProblem(`Printful refused the order: ${e.message}`);
    throw e; // temporary: fulfilOrder retries
  }
}
