import { getCloudflareContext } from "@opennextjs/cloudflare";
import { fillForRequest, getSiteInfo } from "@/lib/site-info";
import { log } from "@/lib/log";
import { currentStoreId } from "@/lib/db/stores";
import { getStoreSecrets } from "@/lib/secrets";

type Msg = { to: string; subject: string; html: string; text: string; replyTo?: string };
type Result = { ok: true } | { ok: false; error: string };
type EmailBinding = { send(m: { from: string; to: string; subject: string; html: string; text: string; replyTo?: string }): Promise<{ messageId?: string }> };

/** Cloudflare's own sending binding, when this Worker has one (it is declared as EMAIL in wrangler.jsonc). */
function binding(): EmailBinding | null {
  try { return (getCloudflareContext().env as { EMAIL?: EmailBinding }).EMAIL ?? null; } catch { return null; }
}

/** `hello@` plus the store's own domain, so every store sends only as itself and never as another store. */
export async function defaultFrom(): Promise<string> {
  const site = await getSiteInfo();
  const host = site.domain.replace(/^www\./, "").replace(/:\d+$/, "");
  return `${site.brand.replace(/[<>"]/g, "")} <hello@${host}>`;
}

/** True when the store can send: Cloudflare's binding is there (it needs no key), or the store has its own Resend key and from-address. */
export async function emailReady(storeId: string): Promise<boolean> {
  if (binding()) return true;
  const s = await getStoreSecrets(storeId);
  return Boolean(s.resendKey && s.emailFrom);
}

async function viaCloudflare(b: EmailBinding, from: string, msg: Msg): Promise<Result> {
  try {
    await b.send({ from, to: msg.to, subject: msg.subject, html: msg.html, text: msg.text, ...(msg.replyTo ? { replyTo: msg.replyTo } : {}) });
    return { ok: true };
  } catch (e) {
    const code = (e as { code?: string })?.code;
    const error = `Cloudflare email said ${code ? `${code}: ` : ""}${e instanceof Error ? e.message.slice(0, 200) : "failed"}`;
    return { ok: false, error };
  }
}

async function viaResend(key: string, from: string, msg: Msg): Promise<Result> {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [msg.to], subject: msg.subject, html: msg.html, text: msg.text, ...(msg.replyTo ? { reply_to: msg.replyTo } : {}) }),
    signal: AbortSignal.timeout(10_000),
  });
  return res.ok ? { ok: true } : { ok: false, error: `Email provider said ${res.status}: ${(await res.text()).slice(0, 200)}` };
}

/**
 * Transactional email. Cloudflare Email Service is used first, sent from the store's own address (its saved from-address, else hello@ its domain).
 * A store that has its own Resend key is a fallback when Cloudflare cannot send (for example its domain is not set up for sending yet).
 * Never throws: callers record the outcome.
 */
export async function sendEmail(input: Msg): Promise<Result> {
  const secrets = await getStoreSecrets(await currentStoreId());
  const cf = binding();
  const canResend = Boolean(secrets.resendKey && secrets.emailFrom);
  if (!cf && !canResend) return { ok: false, error: "Email is not set up for this store (Cloudflare email is not connected, and no Resend key and from-address are saved under Payments and email)." };
  try {
    // The templates carry store stand-ins (brand, domain, colours); fill them for the store this request belongs to.
    const msg = await fillForRequest(input);
    let r: Result = { ok: false, error: "" };
    if (cf) {
      r = await viaCloudflare(cf, secrets.emailFrom || (await defaultFrom()), msg);
      if (r.ok) return r;
      await log.warn("email.failed", r.error, { subject: msg.subject, via: "cloudflare" });
    }
    if (canResend) {
      r = await viaResend(secrets.resendKey, secrets.emailFrom, msg);
      if (r.ok) return r;
      await log.warn("email.failed", r.error, { subject: msg.subject, via: "resend" });
    }
    return r;
  } catch (e) {
    const error = e instanceof Error ? e.message : "Email failed.";
    await log.warn("email.failed", error, { subject: input.subject });
    return { ok: false, error };
  }
}
