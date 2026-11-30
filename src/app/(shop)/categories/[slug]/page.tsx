import { getT } from "@/lib/i18n/server";
import { categorySeo } from "@/lib/seo/effective";
import Link from "@/components/LocaleLink";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { getStore } from "@/lib/store";
import { currentStoreId, DEFAULT_STORE_ID } from "@/lib/db/stores";
import { clip } from "@/lib/seo";
import { Listing } from "@/components/Listing";
import { MaisonListing } from "@/components/MaisonListing";
import { CatalogueHead } from "@/components/CatalogueHead";
import { getTheme } from "@/lib/theme.server";
import { getCategory, getFranchises, getProducts } from "@/lib/catalog";
import { breadcrumbLd, itemListLd } from "@/lib/seo";
import { buildMetadata } from "@/lib/seo-metadata";

export async function generateMetadata(props: PageProps<"/categories/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const { franchise } = await props.searchParams;
  const c = await getCategory(slug);
  const { t } = await getT();
  if (!c) return { title: t("Category not found"), robots: { index: false } };
  // Filtered views are a faceted-navigation duplicate: canonical to the base page, keep out of the index.
  const seo = categorySeo(c);
  // Other stores must not carry the default store's wording.
  if ((await currentStoreId()) !== DEFAULT_STORE_ID) { const st = await getStore(); if (!c.seoTitle?.trim()) seo.title = c.name; if (!c.seoDescription?.trim()) seo.description = clip(`${c.description || st.description}`); }
  return buildMetadata({ title: seo.title, description: seo.description, path: seo.path, image: seo.image, noindex: seo.noindex || Boolean(franchise) });
}

export default async function CategoryPage(props: PageProps<"/categories/[slug]">) {
  const { slug } = await props.params;
  const sp = await props.searchParams;
  const franchiseFilter = typeof sp.franchise === "string" ? sp.franchise : undefined;

  const { t } = await getT();
  const category = await getCategory(slug);
  if (!category) notFound();
  const [franchises, products, theme] = await Promise.all([getFranchises(), getProducts({ category: slug, franchise: franchiseFilter }), getTheme()]);
  const nameBySlug = Object.fromEntries(franchises.map((f) => [f.slug, f.name]));
  const path = `/categories/${slug}`;
  if (theme.header === "maison") {
    return (
      <>
        <JsonLd data={[breadcrumbLd([{ name: "Home", path: "/" }, { name: category.name, path }]), itemListLd(category.name, path, products)]} />
        <MaisonListing products={products} categoryNames={{ [slug]: category.name }} title={category.name} crumbs={[{ label: t("Home"), href: "/" }, { label: t("Shop"), href: "/shop" }, { label: category.name }]} />
      </>
    );
  }

  return (
    <>
      <JsonLd data={[
        breadcrumbLd([{ name: "Home", path: "/" }, { name: category.name, path }]),
        itemListLd(category.name, path, products),
      ]} />
      {theme.card === "catalogue" ? (
        <>
          <CatalogueHead title={category.name} count={products.length} description={category.description} links={[{ label: t("View All"), href: path, active: !franchiseFilter }, ...franchises.map((f) => ({ label: f.name, href: `${path}?franchise=${f.slug}`, active: franchiseFilter === f.slug }))]} />
          {products.length === 0 ? <p className="mt-10 text-xs text-[#737373]">{t("Nothing here yet. New merchandise is added regularly.")}</p> : <Listing products={products} franchiseNames={nameBySlug} flush />}
        </>
      ) : (<>
      <div className="pt-8"><Breadcrumbs items={[{ name: "Home", href: "/" }, { name: category.name }]} /></div>
      <h1 className="display mt-6 text-[clamp(2rem,4.2vw,3.25rem)]">{category.name}</h1>
      <p className="prose-lore mt-6 text-muted">{category.description}</p>

      <ul className="mt-10 flex flex-wrap gap-x-7 gap-y-2 border-y border-ink/15 py-4" aria-label={t("Filter by franchise")}>
        <li><Link href={path} aria-current={!franchiseFilter ? "page" : undefined} className={`font-bold ${!franchiseFilter ? "link-line" : "text-muted hover:text-ink"}`}>{t("All franchises")}</Link></li>
        {franchises.map((f) => (
          <li key={f.slug}>
            <Link href={`${path}?franchise=${f.slug}`} rel="nofollow" aria-current={franchiseFilter === f.slug ? "page" : undefined} className={`font-bold ${franchiseFilter === f.slug ? "link-line" : "text-muted hover:text-ink"}`}>{f.name}</Link>
          </li>
        ))}
      </ul>

      {products.length === 0 ? (
        <p className="serif mt-10 text-xl text-muted">{t("Nothing here yet. New merchandise is added regularly.")}</p>
      ) : (
        <div className="mt-10"><Listing products={products} franchiseNames={nameBySlug} flush /></div>
      )}
      </>)}
    </>
  );
}
