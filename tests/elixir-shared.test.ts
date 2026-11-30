import { describe, expect, it, vi } from "vitest";

// Rows earned at three different stores for the same shopper.
const rows = [
  { id: "1", store_id: "sparkthunder", email: "fan@example.com", points: 120, reason: "order", ref: "A", note: "", created_at: "2026-11-01" },
  { id: "2", store_id: "petty", email: "fan@example.com", points: 80, reason: "order", ref: "B", note: "", created_at: "2026-11-02" },
  { id: "3", store_id: "osaka76", email: "fan@example.com", points: -50, reason: "redeem", ref: "C", note: "", created_at: "2026-11-03" },
  { id: "4", store_id: "petty", email: "someone-else@example.com", points: 999, reason: "order", ref: "D", note: "", created_at: "2026-11-03" },
];
const asked: string[] = [];
vi.mock("@/lib/db/clients", () => ({
  serviceClient: (store?: string) => {
    asked.push(String(store));
    return { from: () => ({ select: () => ({ eq: (_c: string, v: string) => ({ order: async () => ({ data: rows.filter((r) => r.email === v) }) }) }) }) };
  },
}));

import { balanceOf, ledgerFor } from "../src/lib/rewards";

describe("Elixir Points are one balance across every store", () => {
  it("adds up what a shopper earned and spent at all stores, and only theirs", async () => {
    const ledger = await ledgerFor(null as never, "Fan@Example.com");
    expect(asked).toContain("*");
    expect(ledger.map((r) => r.store_id).sort()).toEqual(["osaka76", "petty", "sparkthunder"]);
    expect(balanceOf(ledger)).toBe(150);
  });
});
