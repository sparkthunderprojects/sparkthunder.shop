import type { PfSyncProduct } from "./api";
import type { Product, Variant } from "@/lib/types";
import { slugify, stripHtml } from "@/lib/printify/map";

export type ImportChoices = { franchiseSlug: string; categorySlug: string };
export { slugify, stripHtml };

/** Unique shop slug for a Printful product: its name plus its id, so a re-import finds the same product and two with one name never clash. */
export const slugFor = (p: { id: number | string; name: string }) => `${slugify(p.name) || "product"}-pf${String(p.id).slice(-6)}`;

/** "25.00" -> 2500. Null for anything that is not a usable price. */
export const toPence = (s: string | null | undefined) => { const n = Number.parseFloat(String(s ?? "")); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null; };

/** Printful names variants "Product name - Black / M". Keep only the option part. */
export const variantName = (productName: string, v: { name: string; id: number }) => {
  const n = v.name.trim();
  const prefix = `${productName.trim()} - `;
  const rest = n.toLowerCase().startsWith(prefix.toLowerCase()) ? n.slice(prefix.length) : n.includes(" - ") ? n.slice(n.lastIndexOf(" - ") + 3) : n;
  return rest.trim() || `Option ${v.id}`;
};

/**
 * Turn a Printful sync product into a shop product. Only variants Printful has synced, not ignored, and priced are offered.
 * Print on demand is made to order, so stock is not tracked. Returns null when nothing can be sold.
 */
export function mapProduct(p: PfSyncProduct, choices: ImportChoices, existing?: Product | null): Product | null {
  const sp = p.sync_product;
  if (sp.is_ignored) return null;
  const usable = p.sync_variants.filter((v) => !v.is_ignored && v.synced !== false && v.availability_status !== "discontinued" && v.availability_status !== "out_of_stock" && toPence(v.retail_price) !== null);
  if (!usable.length) return null;
  const used = new Set<string>();
  const imageOf = (v: PfSyncProduct["sync_variants"][number]) => v.files?.find((f) => f.type === "preview")?.preview_url ?? v.files?.find((f) => f.preview_url)?.preview_url ?? v.product?.image ?? undefined;
  const variants: Variant[] = usable.map((v) => {
    let name = variantName(sp.name, v);
    if (used.has(name.toLowerCase())) name = `${name} (${v.id})`;
    used.add(name.toLowerCase());
    return { name, sku: v.sku ?? "", stockQty: 0, pricePence: toPence(v.retail_price)!, image: imageOf(v), externalId: String(v.id) };
  });
  const lowest = Math.min(...variants.map((v) => v.pricePence!));
  // Printful's own thumbnail is a small (about 300px) picture, so it is only used when no full-size mockup exists.
  const mockups = [...new Set(usable.map(imageOf).filter((x): x is string => !!x))].slice(0, 12);
  const images = mockups.length ? mockups : [sp.thumbnail_url].filter((x): x is string => !!x);
  const optionCount = Math.max(...variants.map((v) => v.name.split(" / ").length));
  const now = new Date().toISOString().slice(0, 10);
  return {
    // A product edited in the admin keeps its own wording and flags; only what Printful controls (price, options, photos) is refreshed.
    ...(existing ?? {
      slug: slugFor(sp), name: sp.name, shortDescription: "", description: "", details: [], images, isNew: true, isFeatured: false, createdAt: now,
      tags: [], published: false, imageAlts: [],
    }),
    sku: existing?.sku || `PF-${String(sp.id).slice(-8)}`,
    franchiseSlug: existing?.franchiseSlug ?? choices.franchiseSlug, categorySlug: existing?.categorySlug ?? choices.categorySlug,
    pricePence: lowest, comparePricePence: undefined, inStock: true, trackStock: false, stockQty: 0, lowStockThreshold: 5,
    variants, optionNames: variants.length > 1 ? (optionCount === 2 ? ["Colour", "Size"] : optionCount === 1 ? ["Option"] : []) : [], swatches: existing?.swatches ?? {}, printfulId: String(sp.id),
  } as Product;
}
