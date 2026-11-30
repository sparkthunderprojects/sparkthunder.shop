import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { NEUTRAL_PAIRS } from "../src/lib/i18n/phrases/neutral";
import { makeT } from "../src/lib/i18n/brand";
import { ENGLISH } from "../src/lib/i18n/dictionaries";
import { categorySeo } from "../src/lib/seo/effective";

const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(f) ? [p] : []; });
const storefront = walk("src").filter((f) => !f.includes(join("src", "app", "admin")) && !f.includes(join("src", "lib", "i18n")) && !f.includes(join("src", "lib", "admin")) && !f.endsWith("starters.ts") && !f.endsWith("site.ts") && !f.endsWith("store-config.ts"));

/** Words that only make sense for the original Sparkthunder shop. */
const ORIGINAL_ONLY = /Sparkthunder|Knightverge|Occult Inc/;

describe("every store is its own brand", () => {
  it("every shopper-facing line that names Sparkthunder, Knightverge or Occult Inc has neutral wording for other stores", () => {
    const neutral = new Set(NEUTRAL_PAIRS.map((p) => p[0]));
    const missing: string[] = [];
    // Lines that only ever render for the original store are fine: the home page returns early for every other store, and the rest
    // sit behind an `original ?` / `original &&` check (or the My Sparkthunder button, which is hidden whenever a brand is set).
    const guarded = /original\s*\?|original\s*&&|mySparkthunder|brand\s*\?/;
    for (const f of storefront) {
      if (f.endsWith(join("(shop)", "page.tsx")) && !f.includes("[")) continue;
      const lines = readFileSync(f, "utf8").split("\n");
      lines.forEach((text, i) => {
        for (const m of text.matchAll(/(?<![\w.])t\(\s*"((?:[^"\\\n]|\\.)*)"/g)) {
          const line = m[1].replace(/\\"/g, '"');
          if (!ORIGINAL_ONLY.test(line) || neutral.has(line)) continue;
          if (guarded.test(text) || lines.slice(Math.max(0, i - 8), i).some((l) => guarded.test(l))) continue;
          missing.push(`${f}: ${line}`);
        }
      });
    }
    expect(missing, "add a NEUTRAL_PAIRS row for each of these").toEqual([]);
  });

  it("a neutral line never mentions another brand, and a store's name fills in for Sparkthunder", () => {
    for (const [, to] of NEUTRAL_PAIRS) expect(to, to).not.toMatch(ORIGINAL_ONLY);
    const t = makeT(ENGLISH, "Osaka76");
    expect(t("Answered by Sparkthunder")).toBe("Answered by Osaka76");
    expect(t("Some brand new line about Sparkthunder")).toBe("Some brand new line about Osaka76");
  });

  it("category page wording for another store never mentions Sparkthunder", () => {
    const c = { slug: "tees", name: "Tees", description: "", sortOrder: 1 } as never;
    const seo = categorySeo(c, { name: "Osaka76", description: "Premium streetwear" });
    expect(`${seo.title} ${seo.description}`).not.toMatch(ORIGINAL_ONLY);
  });

  it("platform-wide credentials are only read for the original store", () => {
    const secrets = readFileSync("src/lib/secrets.ts", "utf8");
    const envUse = secrets.split("\n").filter((l) => l.includes("process.env"));
    expect(envUse.length).toBeGreaterThan(0);
    expect(secrets.slice(secrets.indexOf("process.env") - 200, secrets.indexOf("process.env"))).toContain("DEFAULT_STORE_ID");
    const shell = readFileSync("src/components/ShopShell.tsx", "utf8");
    expect(shell).toMatch(/original \? process\.env\.NEXT_PUBLIC_GA_ID/);
    const legal = readFileSync("src/lib/legal.ts", "utf8");
    expect(legal).toMatch(/DEFAULT_STORE_ID \? CONTACT_EMAIL/);
  });

  it("no store ships the Next.js default favicon", () => {
    expect(() => statSync("src/app/favicon.ico")).toThrow();
  });
});
