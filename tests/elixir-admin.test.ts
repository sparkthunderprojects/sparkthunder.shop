import { describe, expect, it } from "vitest";
import { summariseElixir } from "../src/lib/elixir-admin";

const row = (email: string, points: number, store_id: string, reason = "order", created_at = "2026-11-01") => ({ email, points, store_id, reason: reason as never, created_at });

describe("platform-wide Elixir Points summary", () => {
  const s = summariseElixir([
    row("Fan@x.com", 120, "sparkthunder"),
    row("fan@x.com", 80, "petty", "order", "2026-11-05"),
    row("fan@x.com", -50, "osaka76", "redeem"),
    row("other@x.com", 30, "petty"),
  ]);
  it("makes one shopper row from every store, ignoring email case", () => {
    expect(s.members).toHaveLength(2);
    const fan = s.members.find((m) => m.email === "fan@x.com")!;
    expect(fan).toMatchObject({ balance: 150, earned: 200, spent: 50, last: "2026-11-05" });
    expect(fan.byStore).toEqual({ sparkthunder: 120, petty: 80, osaka76: -50 });
  });
  it("totals what each store earned and spent", () => {
    const petty = s.perStore.find((x) => x.storeId === "petty")!;
    expect(petty).toMatchObject({ earned: 110, spent: 0, net: 110, members: 2 });
    expect(s.perStore.find((x) => x.storeId === "osaka76")).toMatchObject({ earned: 0, spent: 50, net: -50 });
  });
  it("counts points outstanding and rewards redeemed", () => {
    expect(s.outstanding).toBe(180);
    expect(s.redeemed).toBe(1);
  });
});
