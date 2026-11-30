"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { adjustPointsAnywhereAction } from "../../reward-actions";
import { Field, useAction } from "../../ui";
import type { Member } from "@/lib/elixir-admin";

export function ElixirAdjust({ stores }: { stores: { id: string; name: string }[] }) {
  const router = useRouter();
  const [email, setEmail] = useState(""), [points, setPoints] = useState(""), [note, setNote] = useState(""), [store, setStore] = useState(stores[0]?.id ?? "");
  const { pending, run, toast } = useAction();
  return (
    <section className="adm-card">
      <h2>Add or remove points</h2>
      <p className="adm-hint">Changes the shopper&apos;s one shared balance. The store you pick is only where the change is recorded.</p>
      <form onSubmit={(e) => { e.preventDefault(); run(() => adjustPointsAnywhereAction(email, Number(points), note, store), "Points updated", () => { setEmail(""); setPoints(""); setNote(""); router.refresh(); }); }}>
        <div className="adm-grid adm-g2">
          <Field label="Shopper's email"><input className="adm-in" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></Field>
          <Field label="Points" hint="Use a minus sign to take points away."><input className="adm-in" type="number" value={points} onChange={(e) => setPoints(e.target.value)} required /></Field>
          <Field label="Reason (shown to the shopper)"><input className="adm-in" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Convention bonus" /></Field>
          <Field label="Record against store"><select className="adm-in" value={store} onChange={(e) => setStore(e.target.value)}>{stores.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
        </div>
        <div style={{ marginTop: 14, display: "flex", gap: 10, alignItems: "center" }}><button className="adm-btn adm-pri" disabled={pending}>{pending ? "Saving..." : "Update points"}</button>{toast}</div>
      </form>
    </section>
  );
}

export function ElixirMembers({ members, names }: { members: Member[]; names: Record<string, string> }) {
  const [q, setQ] = useState("");
  const shown = useMemo(() => members.filter((m) => m.email.includes(q.trim().toLowerCase())).slice(0, 300), [members, q]);
  return (
    <section className="adm-card" style={{ padding: 0, overflowX: "auto" }}>
      <div style={{ padding: 14 }}><input className="adm-in" type="search" placeholder="Find a shopper by email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Find a shopper by email" /></div>
      {shown.length === 0 ? <p style={{ padding: 18 }} className="adm-hint">{members.length ? "No shopper matches that." : "No points yet. They are added when an order is paid."}</p> : (
        <table className="adm-table"><thead><tr><th>Shopper</th><th>Balance</th><th>Earned</th><th>Spent</th><th>By store</th></tr></thead><tbody>
          {shown.map((m) => (
            <tr key={m.email}>
              <td>{m.email}</td><td><b>{m.balance}</b></td><td>{m.earned}</td><td>{m.spent}</td>
              <td>{Object.entries(m.byStore).sort((a, b) => b[1] - a[1]).map(([id, n]) => `${names[id] ?? id} ${n > 0 ? "+" : ""}${n}`).join(" · ")}</td>
            </tr>
          ))}
        </tbody></table>
      )}
    </section>
  );
}
