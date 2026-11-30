import { NextResponse } from "next/server";
import { getHelp } from "@/lib/help-ctx";
import { getStore } from "@/lib/store";
import { getT } from "@/lib/i18n/server";
import { rateLimit, LIMITS } from "@/lib/ratelimit";
import { retrieve, articleHref, articleText } from "@/lib/chat/retrieve";
import { systemPrompt, cleanTurns, splitReply } from "@/lib/chat/prompt";
import { askAi, lastAiStatus } from "@/lib/chat/ai";

export const dynamic = "force-dynamic";

const LANGS: Record<string, string> = { en: "English", fr: "French", de: "German", es: "Spanish" };
type Link = { label: string; href: string };

/** One question from the chat. Everything it is told comes from this store alone (see systemPrompt). */
export async function POST(req: Request) {
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "bad request" }, { status: 400 }); }
  const turns = cleanTurns((body as { messages?: unknown })?.messages);
  const last = turns[turns.length - 1];
  if (!last || last.role !== "user") return NextResponse.json({ error: "bad request" }, { status: 400 });
  if (!(await rateLimit("chat", LIMITS.chat)).ok) return NextResponse.json({ error: "slow down" }, { status: 429 });

  const [{ ctx, articles }, store, { t, locale }] = await Promise.all([getHelp(), getStore(), getT()]);
  const found = retrieve(turns.slice(-3).filter((x) => x.role === "user").map((x) => x.content).join(" "), articles, 3);
  const links: Link[] = found.slice(0, 2).map(({ article }) => ({ label: article.title, href: articleHref(article) }));

  const facts = {
    store: store.name, hasSupportEmail: !!ctx.email, language: LANGS[locale] ?? "English",
    deliveryLines: ctx.deliveryLines, freeOver: ctx.freeOverPence ? `Free delivery over ${ctx.freeOverPence / 100}.` : "", countries: ctx.countries.slice(0, 40),
  };
  const raw = await askAi(systemPrompt(facts, found), turns);
  const h = { "x-chat-ai": lastAiStatus };
  if (raw) {
    const { text, team } = splitReply(raw);
    if (text) return NextResponse.json({ reply: text, links: team ? [] : links, handoff: team }, { headers: h });
  }
  // The assistant is unavailable: answer straight from the best matching help article.
  if (found.length) {
    const a = found[0].article;
    const first = articleText(a).split("\n").filter(Boolean).slice(0, 3).join(" ").slice(0, 600);
    return NextResponse.json({ reply: first || a.summary, links, handoff: false }, { headers: h });
  }
  return NextResponse.json({ reply: t("I am not sure about that one. Would you like to message the team?"), links: [], handoff: true }, { headers: h });
}
