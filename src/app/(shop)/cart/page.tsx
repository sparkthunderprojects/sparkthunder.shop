import { getT } from "@/lib/i18n/server";
import type { Metadata } from "next";
import { CartView } from "@/components/CartView";
import { RecentlyViewed } from "@/components/Recent";
import { getAllProducts, getFranchises } from "@/lib/catalog";
import { getTheme } from "@/lib/theme.server";
import { getElixirRate } from "@/lib/elixir";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("Your basket"), robots: { index: false, follow: false } };
}

export default async function CartPage() {
  const { t } = await getT();
  const [products, franchises, elixir] = await Promise.all([getAllProducts(), getFranchises(), getElixirRate()]);
  const theme = await getTheme();
  if (theme.header === "maison") return <CartView elixir={elixir} luxe recommended={products.filter((p) => p.bestSeller && p.inStock).slice(0, 6)} />;
  return (
    <>
      <h1 className="display pt-10 text-[clamp(2rem,4.2vw,3.25rem)]">{t("Your basket")}</h1>
      <CartView elixir={elixir} />
      <RecentlyViewed products={products} franchiseNames={Object.fromEntries(franchises.map((f) => [f.slug, f.name]))} />
    </>
  );
}
