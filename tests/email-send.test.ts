import { beforeEach, describe, expect, it, vi } from "vitest";

const sent: Record<string, unknown>[] = [];
let binding: { send: (m: Record<string, unknown>) => Promise<{ messageId: string }> } | undefined;
let secrets = { resendKey: "", emailFrom: "" };

vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => ({ env: { EMAIL: binding } }) }));
vi.mock("@/lib/site-info", () => ({ fillForRequest: async (m: unknown) => m, getSiteInfo: async () => ({ brand: "Miss Petty", domain: "www.misspetty.com" }) }));
vi.mock("@/lib/log", () => ({ log: { warn: async () => {} } }));
vi.mock("@/lib/db/stores", () => ({ currentStoreId: async () => "petty" }));
vi.mock("@/lib/secrets", () => ({ getStoreSecrets: async () => secrets }));

const msg = { to: "a@example.com", subject: "Hi", html: "<p>Hi</p>", text: "Hi" };
beforeEach(() => { sent.length = 0; secrets = { resendKey: "", emailFrom: "" }; binding = { send: async (m) => { sent.push(m); return { messageId: "x" }; } }; });

describe("sendEmail", () => {
  it("sends through Cloudflare as hello@ the store's own domain", async () => {
    const { sendEmail } = await import("@/lib/email/send");
    expect(await sendEmail(msg)).toEqual({ ok: true });
    expect(sent[0].from).toBe("Miss Petty <hello@misspetty.com>");
  });
  it("uses the store's saved from-address when it has one", async () => {
    secrets.emailFrom = "Miss Petty <orders@misspetty.com>";
    const { sendEmail } = await import("@/lib/email/send");
    await sendEmail(msg);
    expect(sent[0].from).toBe("Miss Petty <orders@misspetty.com>");
  });
  it("reports the Cloudflare error code and never throws", async () => {
    binding = { send: async () => { throw Object.assign(new Error("domain not onboarded"), { code: "E_SENDER_DOMAIN_NOT_AVAILABLE" }); } };
    const { sendEmail } = await import("@/lib/email/send");
    const r = await sendEmail(msg);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.error).toContain("E_SENDER_DOMAIN_NOT_AVAILABLE");
  });
  it("says email is not set up when there is no binding and no Resend key", async () => {
    binding = undefined;
    const { sendEmail } = await import("@/lib/email/send");
    const r = await sendEmail(msg);
    expect(r.ok).toBe(false);
  });
});
