import { headers } from "next/headers";
import { getAllProducts, getCategories } from "@/lib/catalog";
import { getStore } from "@/lib/store";
import { productImagePath } from "@/lib/card";
import type { Product } from "@/lib/types";

/** The shop's own address for this request (the app is told the same host it called), so image paths come back absolute. */
export async function origin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  return `https://${host}`;
}
const abs = (o: string, u: string) => (/^https?:\/\//.test(u) ? u : `${o}${u.startsWith("/") ? "" : "/"}${u}`);

/** Only what the app shows: no cost, supplier ids or stock counts. */
export function appProduct(p: Product, o: string) {
  const sale = !!p.comparePricePence && p.comparePricePence > p.pricePence;
  return {
    slug: p.slug, name: p.name, pricePence: p.pricePence, comparePricePence: sale ? p.comparePricePence : null,
    image: abs(o, productImagePath(p)), category: p.categorySlug, inStock: p.inStock, isNew: p.isNew, bestSeller: !!p.bestSeller, short: p.shortDescription,
  };
}
export function appDetail(p: Product, o: string) {
  return {
    ...appProduct(p, o),
    description: p.description, details: p.details ?? [],
    images: (p.images.length ? p.images : [productImagePath(p)]).map((u) => abs(o, u)),
    optionNames: p.optionNames ?? [], swatches: p.swatches ?? {},
    variants: (p.variants ?? []).map((v) => ({ name: v.name, pricePence: v.pricePence ?? p.pricePence, inStock: v.stockQty > 0 || p.trackStock === false, image: v.image ? abs(o, v.image) : null })),
    url: `${o}/products/${p.slug}`,
  };
}

export async function appHome() {
  const [o, store, products, categories] = await Promise.all([origin(), getStore(), getAllProducts(), getCategories()]);
  const live = products.filter((p) => p.published !== false);
  const pick = (f: (p: Product) => boolean, n = 8) => live.filter(f).slice(0, n).map((p) => appProduct(p, o));
  return {
    store: { name: store.name, tagline: store.tagline, hero: store.heroHeading, logo: store.logoUrl ? abs(o, store.logoUrl) : "", accent: store.accent, dark: store.dark, light: store.light, text: store.text, url: o },
    categories: categories.map((c) => ({ slug: c.slug, name: c.name })),
    featured: pick((p) => p.isFeatured), newIn: pick((p) => p.isNew), bestSellers: pick((p) => !!p.bestSeller),
    all: live.length,
  };
}
