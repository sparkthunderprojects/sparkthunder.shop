"use client";
import { useState, useTransition } from "react";
import { sendHelpMessageAction } from "@/app/(shop)/help/actions";
import { useT } from "@/components/LocaleProvider";

/** The template's contact form, wired to the shop's real help inbox. */
export function MaisonContactForm() {
  const { t } = useT();
  const [res, setRes] = useState<{ ok: boolean; error?: string } | null>(null);
  const [pending, start] = useTransition();
  const f = "w-full border border-ink/20 bg-paper px-4 py-3.5 text-sm outline-none transition-colors placeholder:text-ink/30 focus:border-(--store-accent)";
  if (res?.ok) return (
    <div role="status" className="border border-green-200 bg-green-50 p-8 text-center">
      <svg viewBox="0 0 24 24" className="mx-auto mb-4 h-8 w-8 text-green-700" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="m5 12 4 4 10-10" /></svg>
      <p className="serif mb-2 text-2xl">{t("Message Sent")}</p><p className="text-sm font-light text-ink/60">{t("Our concierge team will respond within 24 hours.")}</p>
    </div>
  );
  return (
    <form className="space-y-4" onSubmit={(e) => {
      e.preventDefault(); const fd = new FormData(e.currentTarget);
      const out = new FormData(); out.set("topic", "Something else"); out.set("name", String(fd.get("name") ?? "")); out.set("email", String(fd.get("email") ?? ""));
      out.set("message", `${String(fd.get("subject") ?? "")}\n\n${String(fd.get("message") ?? "")}`); out.set("website", String(fd.get("website") ?? ""));
      start(async () => setRes(await sendHelpMessageAction(out)));
    }}>
      <div className="grid grid-cols-2 gap-3">
        <input required name="name" autoComplete="name" placeholder={t("Your name")} className={f} />
        <input required type="email" name="email" autoComplete="email" placeholder={t("Email address")} className={f} />
      </div>
      <input required name="subject" placeholder={t("Subject")} className={f} />
      <textarea required name="message" rows={6} maxLength={3000} placeholder={t("Your message")} className={`${f} resize-none`} />
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      {res && !res.ok ? <p role="alert" className="text-sm font-medium text-red-700">{t(res.error ?? "")}</p> : null}
      <button disabled={pending} className="flex h-14 w-full items-center justify-center gap-2 bg-ink text-[11px] uppercase tracking-[0.25em] text-paper transition-colors hover:bg-(--store-accent) disabled:opacity-50">{pending ? t("Sending...") : t("Send Message")}</button>
    </form>
  );
}
