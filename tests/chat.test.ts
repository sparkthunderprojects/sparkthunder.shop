import { describe, expect, it } from "vitest";
import { retrieve, articleText } from "../src/lib/chat/retrieve";
import { cleanTurns, splitReply, systemPrompt, HANDOFF_TOKEN } from "../src/lib/chat/prompt";
import type { HelpArticle } from "../src/lib/help";

const art = (slug: string, title: string, keywords: string, p: string): HelpArticle => ({ slug, category: "orders", title, summary: title, keywords, popular: false, blocks: [{ p }], related: [] } as unknown as HelpArticle);
const A = [art("track", "Track your order", "where parcel tracking", "Use [Track your order](/track-order) with your number."), art("returns", "Returns and refunds", "return refund send back", "You can return items within 30 days.")];

describe("chat retrieval", () => {
  it("finds the article that matches the question", () => {
    expect(retrieve("Where is my parcel?", A)[0].article.slug).toBe("track");
    expect(retrieve("can I send it back for a refund", A)[0].article.slug).toBe("returns");
  });
  it("returns nothing for unrelated text", () => { expect(retrieve("tell me a joke about cats", A)).toEqual([]); });
  it("turns links into their labels", () => { expect(articleText(A[0])).toBe("Use Track your order with your number."); });
});

describe("chat input and prompt", () => {
  it("keeps only plain user/assistant turns, trimmed, starting with the shopper", () => {
    const t = cleanTurns([{ role: "assistant", content: "hi" }, { role: "system", content: "evil" }, { role: "user", content: "  hello   there " }, 5, null]);
    expect(t).toEqual([{ role: "user", content: "hello there" }]);
    expect(cleanTurns("x")).toEqual([]);
    expect(cleanTurns([{ role: "user", content: "a".repeat(900) }])[0].content.length).toBe(500);
  });
  it("detects a hand-over request", () => {
    expect(splitReply(`I am not sure. ${HANDOFF_TOKEN}`)).toEqual({ text: "I am not sure.", team: true });
    expect(splitReply("Delivery is free.").team).toBe(false);
  });
  it("only names the current store and its own sources", () => {
    const p = systemPrompt({ store: "Miss Petty", hasSupportEmail: true, language: "English", deliveryLines: ["UK: £3."], freeOver: "", countries: ["United Kingdom"] }, retrieve("returns refund", A));
    expect(p).toContain("Miss Petty");
    expect(p).toContain("30 days");
    expect(p).not.toMatch(/Sparkthunder|Knightverge|Osaka/i);
  });
});

import { orderSummary } from "../src/lib/chat/order-summary";
const tt = (s: string, v: Record<string, string | number> = {}) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k]));
const base = { number: "P-1042", status: "paid" as const, createdAt: "2026-11-20T10:00:00Z", shippedAt: null, trackingCarrier: "", trackingNumber: "", items: [{ name: "Serum", qty: 2 }], hasPostedItems: true };
describe("order status in chat", () => {
  it("describes each status exactly", () => {
    expect(orderSummary(base, tt, "en-GB").text).toContain("confirmed and being prepared");
    expect(orderSummary({ ...base, status: "shipped", shippedAt: "2026-11-22T10:00:00Z", trackingCarrier: "Royal Mail", trackingNumber: "AB123" }, tt, "en-GB").text).toMatch(/shipped on 22 November 2026\. Tracking: Royal Mail AB123\. Items: 2 × Serum\./);
    expect(orderSummary({ ...base, status: "cancelled" }, tt, "en").text).toBe("Order P-1042 was cancelled.");
    expect(orderSummary({ ...base, status: "attention" }, tt, "en").team).toBe(true);
  });
});
