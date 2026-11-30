import type { LedgerRow } from "@/lib/rewards";

export type Member = { email: string; balance: number; earned: number; spent: number; last: string; /** Net points by the store each row was recorded at. */ byStore: Record<string, number> };
export type StoreTotals = { storeId: string; earned: number; spent: number; net: number; members: number };

/**
 * Turns the whole Elixir Points ledger (every store) into one row per shopper plus one row per store.
 * "earned" is every positive row, "spent" is every negative row as a positive number (rewards, refunds, take-aways).
 */
export function summariseElixir(rows: Pick<LedgerRow, "email" | "points" | "reason" | "store_id" | "created_at">[]) {
  const people = new Map<string, Member>();
  const stores = new Map<string, StoreTotals & { who: Set<string> }>();
  let redeemed = 0;
  for (const r of rows) {
    const email = r.email.trim().toLowerCase();
    const sid = r.store_id || "unknown";
    const m = people.get(email) ?? { email, balance: 0, earned: 0, spent: 0, last: r.created_at, byStore: {} };
    m.balance += r.points;
    if (r.points > 0) m.earned += r.points; else m.spent += -r.points;
    m.byStore[sid] = (m.byStore[sid] ?? 0) + r.points;
    if (r.created_at > m.last) m.last = r.created_at;
    people.set(email, m);
    const s = stores.get(sid) ?? { storeId: sid, earned: 0, spent: 0, net: 0, members: 0, who: new Set<string>() };
    if (r.points > 0) s.earned += r.points; else s.spent += -r.points;
    s.net += r.points; s.who.add(email);
    stores.set(sid, s);
    if (r.reason === "redeem") redeemed++;
  }
  const members = [...people.values()].sort((a, b) => b.balance - a.balance);
  const perStore = [...stores.values()].map(({ who, ...s }) => ({ ...s, members: who.size })).sort((a, b) => b.earned - a.earned);
  const outstanding = members.reduce((n, p) => n + Math.max(0, p.balance), 0);
  return { members, perStore, outstanding, redeemed };
}
