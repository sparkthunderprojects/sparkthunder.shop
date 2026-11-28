"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { connectPrintfulAction, connectPrintfulWebhookAction, disconnectPrintfulAction, importPrintfulAction, testPrintfulAction } from "../../printful-actions";

type Opt = { slug: string; name: string };
type Status = { token: boolean; storeId: string; webhook: boolean; imported: number };

export function PrintfulPanel({ status, franchises, categories }: { status: Status; franchises: Opt[]; categories: Opt[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [token, setToken] = useState(""), [storeId, setStoreId] = useState(status.storeId);
  const [stores, setStores] = useState<{ id: string; name: string }[]>([]);
  const [fr, setFr] = useState(franchises[0]?.slug ?? ""), [cat, setCat] = useState(categories[0]?.slug ?? ""), [pub, setPub] = useState(false);
  const [msg, setMsg] = useState("");
  const run = (f: () => Promise<string>) => start(async () => { setMsg("Working…"); try { setMsg(await f()); } catch { setMsg("Something went wrong. Try again."); } router.refresh(); });

  return (
    <>
      <div className="adm-h"><div><h1>Printful</h1><p>Print-on-demand products: bring them in here, and paid orders are sent to Printful to make and post automatically.</p></div></div>
      <div role="status" aria-live="polite" style={{ minHeight: 22, marginBottom: 8 }}>{msg}</div>

      <section className="adm-card" style={{ display: "grid", gap: 12, marginBottom: 16 }}>
        <h2>1. Connect</h2>
        <p style={{ margin: 0 }}>Token: <b>{status.token ? "saved" : "not set"}</b> · Printful store: <b>{status.storeId || "automatic"}</b></p>
        <p className="adm-hint" style={{ margin: 0 }}>In Printful: developers.printful.com/tokens, create a private token for this store (it needs orders, store products and webhooks). Paste it here only; it is stored on the server and never shown again.</p>
        <label style={{ display: "grid", gap: 4 }}>Printful API token<input className="adm-in" type="password" name="api-key-no-autofill" autoComplete="new-password" data-lpignore="true" data-1p-ignore data-form-type="other" value={token} onChange={(e) => setToken(e.target.value)} placeholder={status.token ? "•••••••• (leave blank to keep)" : ""} /></label>
        {stores.length > 1 ? <label style={{ display: "grid", gap: 4 }}>Which Printful store?<select className="adm-in" value={storeId} onChange={(e) => setStoreId(e.target.value)}><option value="">Choose…</option>{stores.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.id})</option>)}</select></label>
          : <label style={{ display: "grid", gap: 4 }}>Store id (optional)<input className="adm-in" value={storeId} onChange={(e) => setStoreId(e.target.value)} /><small style={{ opacity: 0.7 }}>Not needed for a token made for one store.</small></label>}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button className="adm-btn adm-bolt" disabled={pending} onClick={() => run(async () => {
            const r = await connectPrintfulAction({ token, storeId });
            if (!r.ok) return r.error;
            setToken(""); setStores(r.stores); setStoreId(r.printfulStoreId);
            return r.printfulStoreId || r.stores.length <= 1 ? `Connected${r.stores.length ? ` to ${r.stores.map((s) => s.name).join(", ")}` : " (token works for its own store)"}.` : "Token works. Choose a store and press Connect again.";
          })}>Connect</button>
          {status.token ? <button className="adm-btn" disabled={pending} onClick={() => run(async () => { const r = await testPrintfulAction(); return r.ok ? `Working. Reaches: ${r.stores.join(", ") || "no stores"}.` : r.error; })}>Test connection</button> : null}
          {status.token ? <button className="adm-btn" disabled={pending} onClick={() => { if (confirm("Disconnect Printful? New orders will no longer be sent for printing.")) run(async () => { const r = await disconnectPrintfulAction(); return r.ok ? "Disconnected." : r.error; }); }}>Disconnect</button> : null}
        </div>
      </section>

      <section className="adm-card" style={{ display: "grid", gap: 12, marginBottom: 16 }}>
        <h2>2. Import products</h2>
        <p style={{ margin: 0 }}>{status.imported} Printful product{status.imported === 1 ? "" : "s"} in this store. Importing again refreshes prices, options and photos but keeps any wording you have edited, and hides products you removed at Printful.</p>
        <div className="adm-grid adm-g2">
          <label style={{ display: "grid", gap: 4 }}>New products go in franchise<select className="adm-in" value={fr} onChange={(e) => setFr(e.target.value)}>{franchises.map((f) => <option key={f.slug} value={f.slug}>{f.name}</option>)}</select></label>
          <label style={{ display: "grid", gap: 4 }}>and category<select className="adm-in" value={cat} onChange={(e) => setCat(e.target.value)}>{categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></label>
        </div>
        <label style={{ display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" checked={pub} onChange={(e) => setPub(e.target.checked)} /> Show new products in the shop straight away (otherwise they arrive hidden for you to check first)</label>
        <div><button className="adm-btn adm-bolt" disabled={pending || !status.token} onClick={() => run(async () => {
          const r = await importPrintfulAction({ franchiseSlug: fr, categorySlug: cat, publishNew: pub });
          if (!r.ok) return r.error;
          const x = r.result;
          return `Done: ${x.added} added, ${x.updated} updated, ${x.hidden} hidden.${x.skipped.length ? ` Skipped: ${x.skipped.map((s) => `${s.title} (${s.why})`).join("; ")}.` : ""}`;
        })}>Import / refresh from Printful</button></div>
      </section>

      <section className="adm-card" style={{ display: "grid", gap: 12 }}>
        <h2>3. Tracking</h2>
        <p style={{ margin: 0 }}>Tracking updates: <b>{status.webhook ? "connected" : "not connected"}</b></p>
        <p className="adm-hint" style={{ margin: 0 }}>When Printful ships an order, the order is marked shipped here and the customer is emailed their tracking. Problems such as a failed or returned order are flagged on the order. Press this from your live site (not localhost).</p>
        <div><button className="adm-btn" disabled={pending || !status.token} onClick={() => run(async () => { const r = await connectPrintfulWebhookAction(); return r.ok ? `Connected. Printful will now report shipments to ${r.url}` : r.error; })}>{status.webhook ? "Reconnect tracking" : "Connect tracking"}</button></div>
      </section>
    </>
  );
}
