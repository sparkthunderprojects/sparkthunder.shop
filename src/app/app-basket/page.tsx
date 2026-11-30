import type { Metadata } from "next";
import { getAllProducts } from "@/lib/catalog";
import { BasketHandoff } from "./BasketHandoff";

export const metadata: Metadata = { title: "Your basket", robots: { index: false, follow: false } };

/**
 * The mobile app sends its basket here as ?items=slug::Variant~qty,slug~qty. Names, prices and images are read from the catalogue
 * (never from the link), the basket is filled, and the shopper lands on the normal basket page to check out.
 */
export default async function AppBasket({ searchParams }: { searchParams: Promise<{ items?: string }> }) {
  const { items = "" } = await searchParams;
  const catalogue = new Map((await getAllProducts()).filter((p) => p.published !== false && p.inStock).map((p) => [p.slug, p]));
  const lines = items.split(",").slice(0, 20).flatMap((part) => {
    const [key, q] = part.split("~");
    const [slug, variant] = decodeURIComponent(key ?? "").split("::");
    const p = catalogue.get(slug);
    if (!p) return [];
    const v = variant ? (p.variants ?? []).find((x) => x.name === variant) : undefined;
    if (variant && !v) return [];
    return [{ slug: v ? `${p.slug}::${v.name}` : p.slug, name: v ? `${p.name} - ${v.name}` : p.name, pricePence: v?.pricePence ?? p.pricePence, image: v?.image || p.images[0] || `/art/${p.slug}`, qty: Math.min(20, Math.max(1, Math.floor(Number(q) || 1))), variant: v?.name }];
  });
  return <BasketHandoff lines={lines} />;
}
