import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { serviceClient } from "@/lib/db/clients";
import { listStores } from "@/lib/db/stores";
import { summariseElixir } from "@/lib/elixir-admin";
import type { LedgerRow } from "@/lib/rewards";
import { ElixirAdjust, ElixirMembers } from "./ElixirClient";

export const metadata = { title: "Elixir Points (all stores)" };

/** Reads the whole ledger a page at a time (the database returns at most 1,000 rows per request). */
async function allRows(): Promise<LedgerRow[]> {
  const db = serviceClient("*");
  if (!db) return [];
  const out: LedgerRow[] = [];
  for (let from = 0; from < 50_000; from += 1000) {
    const { data } = await db.from("reward_points").select("*").order("created_at", { ascending: false }).range(from, from + 999);
    const page = (data ?? []) as LedgerRow[];
    out.push(...page);
    if (page.length < 1000) break;
  }
  return out;
}

export default async function ElixirAdmin() {
  const admin = await requireAdmin();
  if (admin.access !== "*") redirect("/admin");
  const [rows, stores] = await Promise.all([allRows(), listStores()]);
  const { members, perStore, outstanding, redeemed } = summariseElixir(rows);
  const names = Object.fromEntries(stores.map((s) => [s.id, s.name]));
  return (
    <>
      <div className="adm-h"><div><h1>Elixir Points (all stores)</h1><p>One balance per shopper, earned and spent at any of your stores. Each store&apos;s own Rewards page shows only what happened there.</p></div></div>
      <div className="adm-grid adm-g3" style={{ marginBottom: 18 }}>
        {[[String(members.length), "Shoppers with points"], [String(outstanding), "Points outstanding"], [String(redeemed), "Rewards redeemed"]].map(([v, l]) => <div key={l} className="adm-card" style={{ margin: 0 }}><div className="adm-stat">{v}</div><div className="adm-hint">{l}</div></div>)}
      </div>
      <section className="adm-card" style={{ padding: 0, overflowX: "auto" }}>
        <table className="adm-table"><thead><tr><th>Store</th><th>Earned there</th><th>Spent there</th><th>Net</th><th>Shoppers</th></tr></thead><tbody>
          {perStore.length === 0 ? <tr><td colSpan={5} className="adm-hint">No points yet.</td></tr> : perStore.map((s) => <tr key={s.storeId}><td>{names[s.storeId] ?? s.storeId}</td><td>{s.earned}</td><td>{s.spent}</td><td><b>{s.net}</b></td><td>{s.members}</td></tr>)}
        </tbody></table>
      </section>
      <ElixirAdjust stores={stores.map((s) => ({ id: s.id, name: s.name }))} />
      <ElixirMembers members={members} names={names} />
    </>
  );
}
