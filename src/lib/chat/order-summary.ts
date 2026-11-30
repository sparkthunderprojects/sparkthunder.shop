import type { TrackedOrder } from "@/app/(shop)/track-order/actions";

type T = (s: string, v?: Record<string, string | number>) => string;

/**
 * The reply for a verified order, written from the order's own fields (no AI involved, so it is always exact).
 * Only progress, items and tracking are used; no address or payment details ever reach the chat.
 */
export function orderSummary(o: TrackedOrder, t: T, locale: string): { text: string; team: boolean } {
  const day = (iso: string | null) => { try { return iso ? new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(new Date(iso)) : ""; } catch { return ""; } };
  const items = o.items.length ? ` ${t("Items: {items}.", { items: o.items.map((l) => `${l.qty} × ${l.name}`).join(", ") })}` : "";
  const n = o.number;
  if (o.status === "cancelled") return { text: t("Order {n} was cancelled.", { n }), team: false };
  if (o.status === "attention") return { text: t("Order {n} needs a quick check from our team, so it has not shipped yet. Please message the team and we will sort it out.", { n }), team: true };
  if (o.status === "shipped") {
    const when = day(o.shippedAt);
    const via = o.trackingCarrier || o.trackingNumber ? ` ${t("Tracking: {info}.", { info: [o.trackingCarrier, o.trackingNumber].filter(Boolean).join(" ") })}` : "";
    return { text: `${when ? t("Order {n} shipped on {date}.", { n, date: when }) : t("Order {n} has shipped.", { n })}${via}${items}`, team: false };
  }
  const placed = day(o.createdAt);
  return { text: `${placed ? t("Order {n}, placed on {date}, is confirmed and being prepared. We will email you when it ships.", { n, date: placed }) : t("Order {n} is confirmed and being prepared. We will email you when it ships.", { n })}${items}`, team: false };
}
