import type { HelpArticle, HelpBlock } from "@/lib/help";

/** The words in a piece of text that carry meaning (lower case, no filler), so "where is my parcel" matches "tracking" articles. */
const STOP = new Set("a an the and or of to in on at is are was were be been it its my me i we you your our do does did can could would should how what when where why who which with for from about this that these those not no yes please hi hello hey thanks thank have has had will just".split(" "));
export const words = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9£$€]+/).filter((w) => w.length > 1 && !STOP.has(w));
const stem = (w: string) => w.replace(/(ing|ed|es|s)$/, "");

/** Plain text of an article: links become their labels, nothing else is interpreted. */
const plain = (s: string) => s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1");
export function articleText(a: HelpArticle): string {
  const parts = a.blocks.flatMap((b: HelpBlock) => ("p" in b ? [b.p] : "h" in b ? [b.h] : "ul" in b ? b.ul : b.ol));
  return plain(parts.join("\n"));
}

export type Scored = { article: HelpArticle; score: number };

/** The articles that best match a question, best first. Title and keyword hits count most. */
export function retrieve(question: string, articles: HelpArticle[], max = 3): Scored[] {
  const q = [...new Set(words(question).map(stem))];
  if (!q.length) return [];
  const scored = articles.map((article) => {
    const title = new Set(words(article.title).map(stem));
    const keys = new Set(words(article.keywords).map(stem));
    const summary = new Set(words(article.summary).map(stem));
    const body = new Set(words(articleText(article)).map(stem));
    let score = 0;
    for (const w of q) score += (title.has(w) ? 5 : 0) + (keys.has(w) ? 4 : 0) + (summary.has(w) ? 2 : 0) + (body.has(w) ? 1 : 0);
    return { article, score: score + (article.popular ? 0.25 : 0) };
  });
  return scored.filter((s) => s.score >= 4).sort((a, b) => b.score - a.score).slice(0, max);
}

/** Links the shopper can follow: "/help/<category>/<article>" for each article used. */
export const articleHref = (a: HelpArticle) => `/help/${a.category}/${a.slug}`;
