"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useT } from "@/components/LocaleProvider";
import { sendHelpMessageAction } from "@/app/(shop)/help/actions";
import { trackOrderAction } from "@/app/(shop)/track-order/actions";
import { orderSummary } from "@/lib/chat/order-summary";

type Msg = { role: "user" | "assistant"; content: string; links?: { label: string; href: string }[]; handoff?: boolean };
const KEY = "spark-chat-v1";

/**
 * Customer chat. Questions go to /api/chat (this store's own help content, answered by Cloudflare Workers AI); nothing is stored
 * on our side. "Maison" stores get a full-height side panel, the others a floating window. A shopper can always hand over to the team.
 */
export function ChatWidget({ name, logo, canMessage, panel }: { name: string; logo?: string; canMessage: boolean; panel: boolean }) {
  const { t, locale } = useT();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<null | "edit" | "sent" | "order">(null);
  const [err, setErr] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { try { const s = sessionStorage.getItem(KEY); if (s) setMsgs(JSON.parse(s)); } catch { /* private mode */ } }, []);
  useEffect(() => { try { sessionStorage.setItem(KEY, JSON.stringify(msgs.slice(-20))); } catch { /* private mode */ } log.current?.scrollTo({ top: 1e6 }); }, [msgs, busy, form]);
  useEffect(() => { if (open) setTimeout(() => input.current?.focus(), 50); }, [open]);
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [open]);

  async function ask(q: string) {
    q = q.trim().slice(0, 500);
    if (!q || busy) return;
    const next: Msg[] = [...msgs, { role: "user", content: q }];
    setMsgs(next); setText(""); setBusy(true); setForm(null);
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages: next.map(({ role, content }) => ({ role, content })) }) });
      if (r.status === 429) throw new Error("slow");
      const j = (await r.json()) as { reply?: string; links?: Msg["links"]; handoff?: boolean };
      if (!j.reply) throw new Error("none");
      setMsgs([...next, { role: "assistant", content: j.reply, links: j.links, handoff: j.handoff }]);
    } catch (e) {
      setMsgs([...next, { role: "assistant", content: e instanceof Error && e.message === "slow" ? t("You have asked a lot of questions. Please wait a few minutes and try again.") : t("Sorry, I could not answer that just now. Please try again."), handoff: canMessage }]);
    } finally { setBusy(false); }
  }

  async function lookup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr("");
    const fd = new FormData(e.currentTarget);
    setBusy(true);
    try {
      const r = await trackOrderAction(String(fd.get("number") ?? ""), String(fd.get("email") ?? ""));
      if (!r.ok) { setErr(t(r.error)); return; }
      const s = orderSummary(r.order, t, locale);
      setMsgs((m) => [...m, { role: "user", content: t("Where is order {n}?", { n: r.order.number }) }, { role: "assistant", content: s.text, links: [{ label: t("Track your order"), href: "/track-order" }], handoff: s.team }]);
      setForm(null);
    } catch { setErr(t("We could not check that right now. Please try again shortly.")); } finally { setBusy(false); }
  }

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr("");
    const fd = new FormData(e.currentTarget);
    const transcript = msgs.map((m) => `${m.role === "user" ? "Shopper" : "Assistant"}: ${m.content}`).join("\n");
    fd.set("message", `${String(fd.get("message") ?? "").trim()}\n\n--- Chat so far ---\n${transcript}`.slice(0, 3000));
    fd.set("topic", "Something else");
    const r = await sendHelpMessageAction(fd);
    if (r.ok) setForm("sent"); else setErr(t(r.error));
  }

  const chips = [t("Where is my order?"), t("What is your returns policy?"), t("How much is delivery?"), ...(canMessage ? [t("Talk to the team")] : [])];
  const shell = panel
    ? "fixed inset-y-0 right-0 z-[60] flex w-full max-w-[420px] flex-col border-l border-ink/10 bg-paper shadow-2xl"
    : "fixed bottom-4 right-4 z-[60] flex h-[min(620px,calc(100dvh-2rem))] w-[min(380px,calc(100vw-2rem))] flex-col rounded-2xl border border-ink/10 bg-paper shadow-2xl";

  return (
    <>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} aria-label={t("Chat with us")} className="fixed bottom-20 right-4 z-40 flex h-12 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-paper shadow-lg hover:opacity-90 md:bottom-6 md:right-20">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" strokeLinejoin="round" /></svg>
          <span className="hidden sm:inline">{t("Chat with us")}</span>
        </button>
      ) : (
        <section role="dialog" aria-label={t("Customer chat")} className={shell}>
          <header className="flex items-center gap-3 border-b border-ink/10 px-4 py-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {logo ? <img src={logo} alt="" className="h-7 w-auto max-w-[90px] object-contain" /> : null}
            <h2 className="flex-1 truncate text-sm font-semibold">{t("Ask {name}", { name })}</h2>
            <button type="button" onClick={() => { setMsgs([]); setForm(null); setErr(""); }} aria-label={t("Start again")} className="p-1.5 hover:opacity-60"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
            <button type="button" onClick={() => setOpen(false)} aria-label={t("Close chat")} className="p-1.5 hover:opacity-60"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" /></svg></button>
          </header>

          <div ref={log} className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-sm" aria-live="polite">
            <p className="text-center text-xs leading-relaxed text-muted">
              {t("This chat is answered by an automated assistant that can make mistakes. Please do not share card details or passwords. Your messages are used only to answer you and are not stored by us unless you choose to message the team.")}{" "}
              <Link href="/privacy" className="underline">{t("Privacy policy")}</Link>
            </p>
            {!msgs.length ? <div className="grid gap-2 pt-2">{chips.map((c) => <button key={c} type="button" onClick={() => (c === t("Talk to the team") ? setForm("edit") : c === t("Where is my order?") ? setForm("order") : ask(c))} className="rounded-lg bg-paper-2 px-3 py-2.5 text-left hover:opacity-80">↪ {c}</button>)}</div> : null}
            {msgs.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : "flex"}>
                <div className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3 py-2 ${m.role === "user" ? "bg-ink text-paper" : "bg-paper-2"}`}>
                  {m.content}
                  {m.links?.length ? <ul className="mt-2 space-y-1 text-xs">{m.links.map((l) => <li key={l.href}><Link href={l.href} className="underline" onClick={() => setOpen(false)}>{l.label}</Link></li>)}</ul> : null}
                  {m.role === "assistant" && m.handoff && canMessage && form === null && i === msgs.length - 1 ? <button type="button" onClick={() => setForm("edit")} className="mt-2 block text-xs font-semibold underline">{t("Message the team")}</button> : null}
                </div>
              </div>
            ))}
            {busy ? <p className="text-muted" role="status">{t("Thinking…")}</p> : null}
            {form === null && !busy && msgs.length && /order|parcel|track|arriv|ship|dispatch|deliver/i.test(msgs.filter((m) => m.role === "user").slice(-1)[0]?.content ?? "") ? <button type="button" onClick={() => setForm("order")} className="text-xs font-semibold underline">{t("Check an order")}</button> : null}
            {form === "order" ? (
              <form onSubmit={lookup} className="space-y-2 rounded-xl border border-ink/15 p-3">
                <p className="text-xs text-muted">{t("Enter your order number and the email you used at checkout and I will look it up.")}</p>
                <input name="number" required maxLength={30} placeholder={t("Order number")} aria-label={t("Order number")} className="w-full rounded border border-ink/20 bg-transparent px-2 py-2" />
                <input name="email" type="email" required maxLength={120} placeholder={t("Email address")} aria-label={t("Email address")} autoComplete="email" className="w-full rounded border border-ink/20 bg-transparent px-2 py-2" />
                {err ? <p role="alert" className="text-xs text-red-600">{err}</p> : null}
                <div className="flex gap-2"><button disabled={busy} className="rounded bg-ink px-3 py-2 text-xs font-semibold text-paper disabled:opacity-50">{t("Check order")}</button><button type="button" onClick={() => { setForm(null); setErr(""); }} className="px-3 py-2 text-xs underline">{t("Cancel")}</button></div>
              </form>
            ) : null}
            {form === "edit" ? (
              <form onSubmit={send} className="space-y-2 rounded-xl border border-ink/15 p-3">
                <p className="text-xs text-muted">{t("Leave your details and the team will reply by email. This chat is included so you do not have to repeat yourself.")}</p>
                <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
                <input name="name" required minLength={2} maxLength={80} placeholder={t("Your name")} aria-label={t("Your name")} autoComplete="name" className="w-full rounded border border-ink/20 bg-transparent px-2 py-2" />
                <input name="email" type="email" required maxLength={120} placeholder={t("Email address")} aria-label={t("Email address")} autoComplete="email" className="w-full rounded border border-ink/20 bg-transparent px-2 py-2" />
                <textarea name="message" required minLength={10} maxLength={1200} rows={3} placeholder={t("How can we help?")} aria-label={t("How can we help?")} defaultValue={msgs.filter((m) => m.role === "user").slice(-1)[0]?.content ?? ""} className="w-full rounded border border-ink/20 bg-transparent px-2 py-2" />
                {err ? <p role="alert" className="text-xs text-red-600">{err}</p> : null}
                <div className="flex gap-2"><button className="rounded bg-ink px-3 py-2 text-xs font-semibold text-paper">{t("Send to the team")}</button><button type="button" onClick={() => setForm(null)} className="px-3 py-2 text-xs underline">{t("Cancel")}</button></div>
              </form>
            ) : null}
            {form === "sent" ? <p className="rounded-xl bg-paper-2 p-3" role="status">{t("Thank you. Your message is with the team and they will reply by email.")}</p> : null}
          </div>

          <form onSubmit={(e) => { e.preventDefault(); ask(text); }} className="flex items-center gap-2 border-t border-ink/10 p-3">
            <input ref={input} value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder={t("Ask something…")} aria-label={t("Ask something…")} className="min-w-0 flex-1 rounded-full border border-ink/20 bg-transparent px-4 py-2.5 text-sm" />
            <button type="submit" disabled={busy || !text.trim()} aria-label={t("Send")} className="flex h-10 w-10 items-center justify-center rounded-full bg-ink text-paper disabled:opacity-40"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 20.5 21 12 3 3.5v6.7l11 1.8-11 1.8z" /></svg></button>
          </form>
        </section>
      )}
    </>
  );
}
