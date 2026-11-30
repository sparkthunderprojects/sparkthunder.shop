import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TryOn, type TryOnProduct } from "@/components/TryOn";
import { getAllProducts } from "@/lib/catalog";
import { getTheme } from "@/lib/theme.server";
import { getStore } from "@/lib/store";
import { buildMetadata } from "@/lib/seo-metadata";
import { getT } from "@/lib/i18n/server";
import { productImagePath } from "@/lib/card";
import { hexToRgb, regionFor } from "@/lib/tryon/geometry";

/** Only stores with the Maison layout have the try-on, like their other beauty pages; every other store gets a 404. */
export async function generateMetadata(): Promise<Metadata> {
  const [theme, store, { t }] = await Promise.all([getTheme(), getStore(), getT()]);
  if (theme.header !== "maison") return { title: "Not found", robots: { index: false } };
  return buildMetadata({ title: t("Virtual try-on"), description: t("Try {name} lipstick, blush and eyeshadow shades on your own face with your camera, before you buy.", { name: store.name }), path: "/try-on" });
}

export default async function TryOnPage({ searchParams }: { searchParams: Promise<{ product?: string; shade?: string }> }) {
  const [theme, products, sp] = await Promise.all([getTheme(), getAllProducts(), searchParams]);
  if (theme.header !== "maison") notFound();
  const items: TryOnProduct[] = products.flatMap((p) => {
    const region = regionFor(p.categorySlug, p.name);
    if (!region || p.published === false || !p.inStock) return [];
    const shades = (p.variants ?? []).flatMap((v) => {
      const hex = p.swatches?.[v.name];
      return hex && hexToRgb(hex) && v.stockQty > 0 ? [{ name: v.name, hex, pricePence: v.pricePence ?? p.pricePence }] : [];
    });
    return shades.length ? [{ slug: p.slug, name: p.name, region, image: productImagePath(p), pricePence: p.pricePence, shades }] : [];
  });
  return <TryOn products={items} initialProduct={sp.product ?? ""} initialShade={sp.shade ?? ""} />;
}
