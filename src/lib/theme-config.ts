import { DEFAULT_STORE, normaliseStore, type FontPreset, type StoreSettings } from "@/lib/store-config";

/**
 * A store's layout choices, kept next to its colours and fonts. Stored per store as one JSON setting (key "theme"),
 * so every brand can look and feel different without separate code.
 */
export const HEADERS = ["classic", "compact", "slim", "maison", "market"] as const;
export const CARDS = ["bordered", "soft", "minimal", "catalogue", "market"] as const;
export const PRODUCT_PAGES = ["split", "stacked"] as const;
export const FOOTERS = ["full", "compact"] as const;
export const HOME_SECTION_IDS = ["split", "hero", "slides", "categories", "characters", "featured", "new", "story", "loyalty", "gift-cards", "campaign", "journal", "rewards"] as const;
export type HeaderStyle = (typeof HEADERS)[number];
export type CardStyle = (typeof CARDS)[number];
export type ProductPageStyle = (typeof PRODUCT_PAGES)[number];
export type FooterStyle = (typeof FOOTERS)[number];
export type HomeSectionId = (typeof HOME_SECTION_IDS)[number];

export type ThemeLayout = {
  header: HeaderStyle; card: CardStyle; productPage: ProductPageStyle; footer: FooterStyle;
  /** Home page sections, in order. Used by every store except the original Sparkthunder shop, whose home page is hand-designed. */
  home: { id: HomeSectionId; on: boolean }[];
  storyTitle: string; storyText: string;
  /** Optional photo beside the brand story (turns it into a two-column split) and the small line above its title. */
  storyImage: string; storyEyebrow: string; storyLabel: string; storyHref: string;
  /** Small line + heading + button over the "new" and "featured" sections (luxe layout), e.g. "Just Arrived" / "New Arrivals". */
  newEyebrow: string; newTitle: string; featuredEyebrow: string; featuredTitle: string;
  /** Full-bleed campaign banner with centred copy. */
  campaign: { image: string; eyebrow: string; title: string; text: string; label: string; href: string };
  /** Three editorial cards ("Beauty Notes"). */
  journal: { eyebrow: string; title: string; items: { image: string; title: string; text: string; href: string }[] };
  /** "Maison" header: the mega menus and the Menu drawer. Shop products and categories come from the catalogue; the rest is set here. */
  menu: { types: MenuLink[]; extra: MenuLink[]; discover: MenuLink[]; editorial: { title: string; link: string; href: string; image: string }[]; campaign: { title: string; text: string; label: string; href: string; image: string }; bestSellersHref: string; limitedHref: string; careTitle: string; care: { title: string; items: { label: string; href: string; icon: string }[] }[] };
  /** "Maison" content pages (/about, /discover, /contact): each is a tree of short texts, links and image addresses. A page with no title is switched off. */
  pages: { about: Record<string, unknown>; discover: Record<string, unknown>; contact: Record<string, unknown> };
  /** "Maison" product page: trust badges, benefit list, ingredients note and the heading over related products. */
  product: { trust: { label: string; sub: string; icon: string }[]; benefits: string[]; ingredientsNote: string; relatedEyebrow: string; relatedTitle: string; bagLabel: string };
  /** The right-hand column of the rewards section: a heading and a few lines, each with an optional link. */
  payments: { eyebrow: string; title: string; items: { name: string; text: string; href: string }[] };
  /** Two full-screen image panels side by side for the "Split banner" home section. */
  split: SplitPanel[];
  /** Full-width image banners for the "Banner slides" home section. */
  slides: HeroBanner[];
  /** Image tiles shown above the product grid on collection pages (catalogue style). */
  lookbook: LookbookTile[];
  /** The "Members club" banner: heading, up to three benefit lines and where Join goes. */
  loyalty: { title: string; text: string; bullets: string[]; joinLabel: string; joinHref: string; image: string };
};
export type MenuLink = { label: string; href: string };
export type SplitPanel = { image: string; label: string; title: string; label1: string; href1: string; label2: string; href2: string };
export type LookbookTile = { image: string; title: string; caption: string; href: string };
export type HeroBanner = { eyebrow?: string; image: string; headline: string; text: string; label1: string; href1: string; label2: string; href2: string };

export const LABELS = {
  header: { classic: "Classic: centred logo with a menu of franchises underneath", compact: "Compact: logo on the left, links in one row", maison: "Maison: scrolling ticker, light header with MENU, centred logo and a row of links", slim: "Slim: 46px bar with small links either side of a centred logo", market: "Market: logo, wide search bar and icons, a row of links underneath, then a black offers strip" },
  card: { bordered: "Bordered: image in a thin frame", soft: "Soft: tinted cards with rounded corners", minimal: "Minimal: no frame, text on the left", catalogue: "Catalogue: edge-to-edge 3:4 tiles, title and price underneath (also restyles collection pages)", market: "Market: edge-to-edge 2:3 photos in four columns, brand, name and price with sale price underneath" },
  productPage: { split: "Side by side: photos left, details right", stacked: "Stacked: big photos on top, details centred below" },
  footer: { full: "Full: logo, description and link columns", compact: "Compact: one tidy row" },
} as const;
export const SECTION_LABEL: Record<HomeSectionId, string> = {
  split: "Split banner: two full-screen photos side by side", hero: "Hero: heading, text and featured products", slides: "Banner slides: full-width image banners", loyalty: "Members club banner", categories: "Shop by category", characters: "Shop by character", featured: "Featured products", new: "New arrivals", story: "Brand story", "gift-cards": "Gift cards banner", campaign: "Campaign banner: full-width image with centred copy", journal: "Journal: three editorial cards", rewards: "Rewards and payments: two columns",
};

export const DEFAULT_THEME: ThemeLayout = {
  header: "classic", card: "bordered", productPage: "split", footer: "full",
  home: [{ id: "hero", on: true }, { id: "slides", on: false }, { id: "categories", on: true }, { id: "characters", on: false }, { id: "new", on: true }, { id: "featured", on: false }, { id: "story", on: false }, { id: "loyalty", on: false }, { id: "gift-cards", on: false }, { id: "split", on: false }, { id: "campaign", on: false }, { id: "journal", on: false }, { id: "rewards", on: false }],
  storyTitle: "Our story", storyText: "", storyImage: "", storyEyebrow: "", storyLabel: "", storyHref: "",
  newEyebrow: "", newTitle: "", featuredEyebrow: "", featuredTitle: "",
  campaign: { image: "", eyebrow: "", title: "", text: "", label: "", href: "/shop" },
  journal: { eyebrow: "", title: "", items: [] },
  payments: { eyebrow: "", title: "", items: [] },
  pages: { about: {}, discover: {}, contact: {} },
  product: { trust: [], benefits: [], ingredientsNote: "", relatedEyebrow: "", relatedTitle: "", bagLabel: "" },
  menu: { types: [], extra: [], discover: [], editorial: [], campaign: { title: "", text: "", label: "", href: "/shop", image: "" }, bestSellersHref: "/shop", limitedHref: "/shop", careTitle: "Customer Care", care: [] },
  split: [], slides: [], lookbook: [], loyalty: { title: "", text: "", bullets: [], joinLabel: "Join", joinHref: "/account", image: "" },
};

const txt = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const link = (v: unknown) => { const x = txt(v, 300); return /^(\/|#|https:\/\/)/.test(x) ? x : ""; };
const img = (v: unknown) => { const x = txt(v, 500); return /^(\/|https:\/\/)/.test(x) ? x : ""; };

const links = (v: unknown): MenuLink[] => (Array.isArray(v) ? v : []).map((b) => ({ label: txt(b?.label, 50), href: link(b?.href) || "/" })).filter((b) => b.label).slice(0, 10);
const pick = <T extends string>(list: readonly T[], v: unknown, fallback: T): T => (typeof v === "string" && (list as readonly string[]).includes(v) ? (v as T) : fallback);

/** Clean layout settings: unknown values fall back, home sections are de-duplicated, and every section is always present exactly once. */
export function normaliseTheme(raw: Partial<ThemeLayout> | null | undefined): ThemeLayout {
  const r = raw ?? {}, d = DEFAULT_THEME;
  const seen = new Set<HomeSectionId>();
  const home: ThemeLayout["home"] = [];
  for (const s of Array.isArray(r.home) ? r.home : []) {
    const id = s?.id as HomeSectionId;
    if ((HOME_SECTION_IDS as readonly string[]).includes(id) && !seen.has(id)) { seen.add(id); home.push({ id, on: s.on === true }); }
  }
  for (const s of d.home) if (!seen.has(s.id)) home.push({ ...s, on: Array.isArray(r.home) ? false : s.on });
  return {
    header: pick(HEADERS, r.header, d.header), card: pick(CARDS, r.card, d.card), productPage: pick(PRODUCT_PAGES, r.productPage, d.productPage), footer: pick(FOOTERS, r.footer, d.footer),
    split: (Array.isArray(r.split) ? r.split : []).map((b) => ({ image: img(b?.image), label: txt(b?.label, 40), title: txt(b?.title, 60), label1: txt(b?.label1, 30), href1: link(b?.href1), label2: txt(b?.label2, 30), href2: link(b?.href2) })).filter((b) => b.image).slice(0, 2),
    slides: (Array.isArray(r.slides) ? r.slides : []).map((b) => ({ eyebrow: txt(b?.eyebrow, 60), image: img(b?.image), headline: txt(b?.headline, 90), text: txt(b?.text, 200), label1: txt(b?.label1, 30), href1: link(b?.href1), label2: txt(b?.label2, 30), href2: link(b?.href2) })).filter((b) => b.headline || b.image).slice(0, 5),
    lookbook: (Array.isArray(r.lookbook) ? r.lookbook : []).map((b) => ({ image: img(b?.image), title: txt(b?.title, 40), caption: txt(b?.caption, 60), href: link(b?.href) })).filter((b) => b.image && b.href).slice(0, 6),
    loyalty: { title: txt(r.loyalty?.title, 80), text: txt(r.loyalty?.text, 200), bullets: (Array.isArray(r.loyalty?.bullets) ? r.loyalty.bullets : []).map((x) => txt(x, 90)).filter(Boolean).slice(0, 3), joinLabel: txt(r.loyalty?.joinLabel, 30) || d.loyalty.joinLabel, joinHref: link(r.loyalty?.joinHref) || d.loyalty.joinHref, image: img(r.loyalty?.image) },
    storyImage: img(r.storyImage), storyEyebrow: txt(r.storyEyebrow, 60), storyLabel: txt(r.storyLabel, 40), storyHref: link(r.storyHref),
    newEyebrow: txt(r.newEyebrow, 60), newTitle: txt(r.newTitle, 80), featuredEyebrow: txt(r.featuredEyebrow, 60), featuredTitle: txt(r.featuredTitle, 80),
    campaign: { image: img(r.campaign?.image), eyebrow: txt(r.campaign?.eyebrow, 60), title: txt(r.campaign?.title, 80), text: txt(r.campaign?.text, 240), label: txt(r.campaign?.label, 30), href: link(r.campaign?.href) || "/shop" },
    journal: { eyebrow: txt(r.journal?.eyebrow, 60), title: txt(r.journal?.title, 80), items: (Array.isArray(r.journal?.items) ? r.journal.items : []).map((b) => ({ image: img(b?.image), title: txt(b?.title, 80), text: txt(b?.text, 160), href: link(b?.href) || "/" })).filter((b) => b.title).slice(0, 3) },
    payments: { eyebrow: txt(r.payments?.eyebrow, 60), title: txt(r.payments?.title, 80), items: (Array.isArray(r.payments?.items) ? r.payments.items : []).map((b) => ({ name: txt(b?.name, 40), text: txt(b?.text, 120), href: link(b?.href) })).filter((b) => b.name).slice(0, 4) },
    pages: { about: cleanTree(r.pages?.about), discover: cleanTree(r.pages?.discover), contact: cleanTree(r.pages?.contact) },
    product: {
      trust: (Array.isArray(r.product?.trust) ? r.product.trust : []).map((x) => ({ label: txt(x?.label, 40), sub: txt(x?.sub, 60), icon: txt(x?.icon, 20) })).filter((x) => x.label).slice(0, 3),
      benefits: (Array.isArray(r.product?.benefits) ? r.product.benefits : []).map((x) => txt(x, 100)).filter(Boolean).slice(0, 8),
      ingredientsNote: txt(r.product?.ingredientsNote, 400), relatedEyebrow: txt(r.product?.relatedEyebrow, 60), relatedTitle: txt(r.product?.relatedTitle, 80), bagLabel: txt(r.product?.bagLabel, 30),
    },
    menu: {
      types: links(r.menu?.types), extra: links(r.menu?.extra), discover: links(r.menu?.discover),
      editorial: (Array.isArray(r.menu?.editorial) ? r.menu.editorial : []).map((b) => ({ title: txt(b?.title, 80), link: txt(b?.link, 40), href: link(b?.href) || "/", image: img(b?.image) })).filter((b) => b.title).slice(0, 3),
      campaign: { title: txt(r.menu?.campaign?.title, 80), text: txt(r.menu?.campaign?.text, 200), label: txt(r.menu?.campaign?.label, 40), href: link(r.menu?.campaign?.href) || "/shop", image: img(r.menu?.campaign?.image) },
      bestSellersHref: link(r.menu?.bestSellersHref) || "/shop", limitedHref: link(r.menu?.limitedHref) || "/shop", careTitle: txt(r.menu?.careTitle, 40) || d.menu.careTitle,
      care: (Array.isArray(r.menu?.care) ? r.menu.care : []).map((g) => ({ title: txt(g?.title, 40), items: (Array.isArray(g?.items) ? g.items : []).map((i) => ({ label: txt(i?.label, 60), href: link(i?.href) || "/", icon: txt(i?.icon, 20) })).filter((i) => i.label).slice(0, 10) })).filter((g) => g.title && g.items.length).slice(0, 4),
    },
    home, storyTitle: typeof r.storyTitle === "string" ? r.storyTitle.trim().slice(0, 80) : d.storyTitle, storyText: typeof r.storyText === "string" ? r.storyText.trim().slice(0, 1500) : d.storyText,
  };
}

export type Preset = { id: string; name: string; blurb: string; look: Partial<StoreSettings> & { font: FontPreset }; layout: Partial<ThemeLayout> };
/** Starting points. Applying one sets colours, type, corners and layout together; the owner can then adjust anything. */
export const PRESETS: Preset[] = [
  { id: "classic", name: "Classic", blurb: "The original Sparkthunder look: black header, yellow accent, bold type.",
    look: { accent: DEFAULT_STORE.accent, dark: "#000000", light: "#ffffff", text: "#0b0b0c", font: "bold", radius: 2, uppercaseButtons: false }, layout: { header: "classic", card: "bordered", productPage: "split", footer: "full" } },
  { id: "dark-bold", name: "Dark and bold", blurb: "Near-black, neon accent, sharp corners and loud type. Good for horror, sci-fi and gaming brands.",
    look: { accent: "#7cff4d", dark: "#07080c", light: "#101218", text: "#f2f3f5", font: "modern", radius: 0, uppercaseButtons: true }, layout: { header: "compact", card: "minimal", productPage: "split", footer: "compact" } },
  { id: "clean-light", name: "Clean and light", blurb: "White space, a soft accent and rounded corners. Soft pink accent on a plum header. Good for beauty, lifestyle and gift brands.",
    look: { accent: "#e0457b", dark: "#2b1a24", light: "#fbf8f6", text: "#222222", font: "soft", radius: 24, uppercaseButtons: false }, layout: { header: "compact", card: "soft", productPage: "stacked", footer: "full" } },
  { id: "streetwear", name: "Streetwear", blurb: "Monochrome, sharp corners, big uppercase type and full-width banners. Good for streetwear and fashion drops.",
    look: { accent: "#e4002b", dark: "#0a0a0a", light: "#ffffff", text: "#0a0a0a", font: "modern", radius: 0, uppercaseButtons: true }, layout: { header: "slim", card: "catalogue", productPage: "split", footer: "full", home: [{ id: "slides", on: true }, { id: "new", on: true }, { id: "categories", on: true }, { id: "loyalty", on: true }, { id: "featured", on: true }, { id: "story", on: true }, { id: "hero", on: false }, { id: "characters", on: false }, { id: "gift-cards", on: false }] } },
  { id: "luxe-beauty", name: "Luxe beauty", blurb: "Warm sand and blush with gold touches, light serif headlines and an Elixir Points banner. Good for premium beauty and cosmetics brands.",
    look: { accent: "#c98b7a", dark: "#1a1410", light: "#fcfbf9", text: "#1a1410", font: "luxe", radius: 0, uppercaseButtons: true }, layout: { header: "classic", card: "minimal", productPage: "stacked", footer: "full", home: [{ id: "hero", on: true }, { id: "new", on: true }, { id: "story", on: true }, { id: "featured", on: true }, { id: "loyalty", on: true }, { id: "categories", on: true }, { id: "slides", on: false }, { id: "characters", on: false }, { id: "gift-cards", on: false }, { id: "split", on: false }] } },
  { id: "editorial", name: "Editorial", blurb: "Serif headlines, calm colours and a magazine feel. Good for books, art and collectables.",
    look: { accent: "#b08d57", dark: "#14110f", light: "#f6f1ea", text: "#1d1a17", font: "editorial", radius: 0, uppercaseButtons: false }, layout: { header: "classic", card: "minimal", productPage: "stacked", footer: "compact" } },
];

/** The store look and layout a preset produces, merged over what the store already has (name, logo and text are kept). */
export function applyPreset(id: string, store: StoreSettings, theme: ThemeLayout): { store: StoreSettings; theme: ThemeLayout } | null {
  const p = PRESETS.find((x) => x.id === id);
  if (!p) return null;
  return { store: normaliseStore({ ...store, ...p.look }), theme: normaliseTheme({ ...theme, ...p.layout }) };
}

/** Keep only short texts, nested lists and objects from saved JSON (no scripts or markup, bounded size). */
function cleanTree(v: unknown, depth = 0): Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v) || depth > 3) return {};
  const out: Record<string, unknown> = {};
  for (const [k, x] of Object.entries(v as Record<string, unknown>).slice(0, 60)) {
    if (!/^[a-zA-Z][a-zA-Z0-9]{0,30}$/.test(k)) continue;
    if (typeof x === "string") out[k] = x.replace(/[<>]/g, "").slice(0, 800);
    else if (Array.isArray(x)) out[k] = x.slice(0, 12).map((y) => (typeof y === "string" ? y.replace(/[<>]/g, "").slice(0, 800) : cleanTree(y, depth + 1)));
  }
  return out;
}
