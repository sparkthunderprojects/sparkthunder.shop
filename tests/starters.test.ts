import { describe, expect, it } from "vitest";
import { MISSPETTY, OSAKA76, STARTERS, starterById, starterSettings } from "@/lib/starters";

describe("store templates", () => {
  it("finds a template by id and rejects unknown ones", () => {
    expect(starterById("osaka76")).toBe(OSAKA76); expect(starterById("nope")).toBeNull(); expect(STARTERS.length).toBeGreaterThan(0);
  });
  it("renames the brand for the new store but keeps the look", () => {
    const { store, theme } = starterSettings(OSAKA76, "Osaka77");
    expect(store.name).toBe("Osaka77"); expect(store.legalName).toBe("Osaka77");
    expect(store.logoUrl).toBe("/osaka76/logo-white.png"); expect(store.accent).toBe("#e4002b");
    expect(theme.header).toBe("slim"); expect(theme.card).toBe("catalogue");
    expect(theme.slides).toHaveLength(2); expect(theme.lookbook).toHaveLength(5); expect(theme.loyalty.bullets).toHaveLength(3);
  });
  it("turns the streetwear sections on in order", () => {
    expect(starterSettings(OSAKA76, "X").theme.home.filter((s) => s.on).map((s) => s.id)).toEqual(["split", "new", "categories", "loyalty", "featured", "story"]);
  });
  it("only links to pages and images the store really has", () => {
    const cats = new Set(OSAKA76.categories.map((c) => c.slug)), fr = new Set(OSAKA76.franchises.map((f) => f.slug)), cols = new Set(OSAKA76.collections.map((c) => c.slug));
    const links = [...(OSAKA76.theme.split ?? []).flatMap((s) => [s.href1, s.href2]), ...(OSAKA76.theme.slides ?? []).flatMap((s) => [s.href1, s.href2]), ...(OSAKA76.theme.lookbook ?? []).map((l) => l.href)].filter(Boolean);
    for (const h of links) {
      const m = h.match(/^\/(categories|franchises|collections)\/(.+)$/);
      if (m) expect((m[1] === "categories" ? cats : m[1] === "franchises" ? fr : cols).has(m[2]), h).toBe(true);
    }
  });
  it("has unique slugs", () => {
    for (const list of [OSAKA76.franchises, OSAKA76.categories, OSAKA76.collections]) expect(new Set(list.map((x) => x.slug)).size).toBe(list.length);
  });
  it("has a Miss Petty template with its own look, loyalty banner and unique slugs", () => {
    const { store, theme } = starterSettings(MISSPETTY, "Miss Petty");
    expect(starterById("misspetty")).toBe(MISSPETTY);
    expect(store.font).toBe("luxe"); expect(store.accent).toBe("#c98b7a"); expect(store.logoUrl).toBe("/petty/logo.svg");
    expect(theme.home.filter((x) => x.on).map((x) => x.id)).toEqual(["slides", "story", "new", "campaign", "featured", "journal", "rewards"]);
    expect(theme.header).toBe("maison"); expect(theme.slides[0].image).toMatch(/^https:/); expect(theme.journal.items).toHaveLength(3); expect(theme.payments.items.map((x) => x.name)).toEqual(["Klarna", "Clearpay", "PayPal Pay in 3"]); expect(store.announcements.length).toBe(4); expect(store.accent2).toBe("#b08d57"); expect(theme.menu.care.map((g) => g.title)).toEqual(["DIRECT ACCESS", "THE MAISON", "ACCOUNT"]); expect(theme.menu.types).toHaveLength(7); expect(theme.menu.editorial).toHaveLength(3); expect(theme.menu.campaign.title).toBe("The Autumn Rouge Collection");
    expect(theme.loyalty.joinHref).toBe("/elixir-points");
    for (const list of [MISSPETTY.franchises, MISSPETTY.categories, MISSPETTY.collections]) expect(new Set(list.map((x) => x.slug)).size).toBe(list.length);
  });
});
