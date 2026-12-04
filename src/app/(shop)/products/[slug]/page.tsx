import { getT } from "@/lib/i18n/server";
import { regionFor } from "@/lib/tryon/geometry";
import { productSeo } from "@/lib/seo/effective";
import { GRID, nb } from "@/lib/ui";
import Link from "@/components/LocaleLink";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BuyBox } from "@/components/BuyBox";
import { discountPercent, toQuick } from "@/lib/card";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { ProductCard } from "@/components/ProductCard";
import { ProductGallery } from "@/components/ProductGallery";
import { RecentTracker, RecentlyViewed } from "@/components/Recent";
import { ShareButton } from "@/components/ShareButton";
import { StickyBuyBar } from "@/components/StickyBuyBar";
import { productImagePath } from "@/lib/card";
import { getAllProducts, getCategory, getCompleteTheSet, getFranchise, getFranchises, getProduct, getRelatedProducts } from "@/lib/catalog";
import { getStore } from "@/lib/store";
import { characterName, characterSlugs } from "@/lib/characters";
import { FrequentlyBought } from "@/components/FrequentlyBought";
import { getSalesStats } from "@/lib/sales";
import { isUpcoming } from "@/lib/launch";
import { QuestionsSection } from "@/components/QuestionsSection";
import { getQuestions } from "@/lib/questions";
import { ReviewsSection } from "@/components/ReviewsSection";
import { getReviews } from "@/lib/reviews";
import { breadcrumbLd, productLd } from "@/lib/seo";
import { autoLink } from "@/lib/seo/autolink";
import { buildMetadata } from "@/lib/seo-metadata";
import { Price } from "@/components/Currency";
import { worldStyle } from "@/lib/theme";
import { getTheme } from "@/lib/theme.server";
import { MaisonProduct } from "@/components/MaisonProduct";
import { MaisonCard } from "@/components/MaisonListing";

export const revalidate = 300;
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await getAllProducts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(props: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const p = await getProduct(slug);
  if (!p) return { title: "Product not found", robots: { index: false } };
  const [f0, st] = await Promise.all([getFranchise(p.franchiseSlug), getStore()]);
  // A product line named after the store itself would repeat the brand in the title ("... - Miss Petty | £42 | Miss Petty").
  const f = f0 && f0.name.trim().toLowerCase() === st.name.trim().toLowerCase() ? null : f0;
  const seo = productSeo(p, f);
  return buildMetadata({ title: seo.title, description: seo.description, path: seo.path, image: seo.image, noindex: seo.noindex, canonical: seo.canonical });
}

export default async function ProductPage(props: PageProps<"/products/[slug]">) {
  const { slug } = await props.params;
  const { t } = await getT();
  const product = await getProduct(slug);
  if (!product) notFound();

  const [franchise, category, relatedAll, completeSet, franchises, allProducts, reviews, questions] = await Promise.all([
    getFranchise(product.franchiseSlug),
    getCategory(product.categorySlug),
    getRelatedProducts(product, 8),
    getCompleteTheSet(product),
    getFranchises(),
    getAllProducts(),
    getReviews(slug),
    getQuestions(slug),
  ]);
  const theme = await getTheme();
  if (theme.header === "maison") {
    const sameCat = relatedAll.filter((p) => p.categorySlug === product.categorySlug);
    const rel = (sameCat.length >= 3 ? sameCat : [...sameCat, ...relatedAll.filter((p) => p.categorySlug !== product.categorySlug)]).slice(0, 3);
    const ing = (product.details.find((d) => d.startsWith("Key ingredients:")) ?? "").replace("Key ingredients:", "").split(",").map((x) => x.trim()).filter(Boolean);
    const pp = theme.product;
    return (
      <div>
        <JsonLd data={[
          productLd(product, franchise, category, reviews),
          breadcrumbLd([{ name: "Home", path: "/" }, ...(category ? [{ name: category.name, path: `/categories/${category.slug}` }] : []), { name: product.name, path: `/products/${product.slug}` }]),
        ]} />
        <div className="pt-6">
          <Breadcrumbs items={[{ name: t("Home"), href: "/" }, ...(category ? [{ name: category.name, href: `/categories/${category.slug}` }] : []), { name: product.name }]} />
        </div>
        <div className="mt-4 pb-16">
          <MaisonProduct
            product={toQuick(product, "")}
            category={category ? { name: category.name, href: `/categories/${category.slug}` } : null}
            description={product.description}
            ingredients={ing}
            rating={{ average: reviews.average, count: reviews.count }}
            reviews={reviews.reviews}
            questions={questions}
            trust={pp.trust}
            benefits={pp.benefits}
            ingredientsNote={pp.ingredientsNote}
            bagLabel={pp.bagLabel}
          />
        </div>
        {regionFor(product.categorySlug, product.name) && product.inStock ? (
          <p className="pb-10 text-center"><Link href={`/try-on?product=${encodeURIComponent(product.slug)}`} className="text-sm uppercase tracking-[0.2em] underline underline-offset-4">{t("Try it on")}</Link></p>
        ) : null}
        <RecentTracker slug={product.slug} />
        {rel.length > 0 && (
          <section className="border-t border-ink/10 py-16 lg:py-20" aria-labelledby="related-h">
            <div className="mb-10 text-center">
              <p className="mb-3 text-[11px] uppercase tracking-[0.25em] text-(--store-accent2)">{pp.relatedEyebrow || t("You may also like")}</p>
              <h2 id="related-h" className="serif text-3xl lg:text-4xl">{pp.relatedTitle || t("Related Products")}</h2>
            </div>
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-14">
              {rel.map((p, i) => <MaisonCard key={p.slug} product={p} category={category?.name ?? ""} index={i} />)}
            </div>
          </section>
        )}
      </div>
    );
  }

  const stacked = theme.productPage === "stacked";
  const mk = theme.card === "market";
  const store = await getStore();
  const pct = discountPercent(product);
  const cat = theme.card === "catalogue"; // the reference layout: full-height gallery left, narrow details column right
  const stats = await getSalesStats();
  const partners = (stats.together[product.slug] ?? [])
    .map((s) => allProducts.find((x) => x.slug === s))
    .filter((x): x is NonNullable<typeof x> => Boolean(x) && x!.inStock && !(x!.variants ?? []).length && !isUpcoming(x!.launchAt) && !x!.bundleItems?.length)
    .slice(0, 2)
    .map((x) => ({ slug: x.slug, name: x.name, pricePence: x.pricePence, image: productImagePath(x) }));
  const canGroup = partners.length > 0 && product.inStock && !(product.variants ?? []).length && !isUpcoming(product.launchAt) && !product.bundleItems?.length;
  const inSet = new Set(completeSet.map((p) => p.slug));
  const related = relatedAll.filter((p) => !inSet.has(p.slug)).slice(0, 4);
  const nameBySlug = Object.fromEntries(franchises.map((f) => [f.slug, f.name]));
  const total = product.trackStock ? (product.variants?.length ? product.variants.reduce((n, v) => n + v.stockQty, 0) : product.stockQty ?? 0) : null;
  const lowCount = product.inStock && total !== null && total > 0 && total <= (product.lowStockThreshold ?? 3) ? total : null;
  const bundleParts = (product.bundleItems ?? []).flatMap((b) => { const part = allProducts.find((x) => x.slug === b.slug); return part ? [{ part, qty: b.qty }] : []; });
  const separatePence = bundleParts.reduce((n, b) => n + b.part.pricePence * b.qty, 0);
  const bundleSaving = bundleParts.length ? separatePence - product.pricePence : 0;
  const path = `/products/${product.slug}`;
  const cartItem = { slug: product.slug, name: product.name, pricePence: product.pricePence, image: productImagePath(product) };
  const gallery = product.images.length ? product.images : [productImagePath(product)];

  return (
    <div style={worldStyle(franchise?.accent)}>
      <JsonLd data={[
        productLd(product, franchise, category, reviews),
        ...(questions.length ? [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: questions.slice(0, 10).map((q) => ({ "@type": "Question", name: q.question, acceptedAnswer: { "@type": "Answer", text: q.answer } })) }] : []),
        breadcrumbLd([
          { name: "Home", path: "/" },
          ...(franchise ? [{ name: franchise.name, path: `/franchises/${franchise.slug}` }] : []),
          ...(category ? [{ name: category.name, path: `/categories/${category.slug}` }] : []),
          { name: product.name, path },
        ]),
      ]} />
      {cat ? null : <div className="pt-8">
        <Breadcrumbs items={[
          { name: "Home", href: "/" },
          ...(franchise ? [{ name: franchise.name, href: `/franchises/${franchise.slug}` }] : []),
          ...(category ? [{ name: category.name, href: `/categories/${category.slug}` }] : []),
          { name: product.name },
        ]} />
      </div>}

      <div className={cat ? "-mx-(--gutter) -mt-[46px] grid lg:grid-cols-2" : mk ? "mt-6 grid gap-8 lg:grid-cols-[minmax(0,600px)_446px] lg:justify-center lg:gap-12" : stacked ? "mx-auto mt-8 grid max-w-3xl gap-10" : "mt-8 grid gap-12 lg:grid-cols-[1.1fr_1fr]"} data-pdp={cat ? "catalogue" : theme.productPage}>
        {cat ? (
          <div className="relative h-[125vw] max-h-[100svh] lg:sticky lg:top-0 lg:h-[100svh] lg:max-h-none">
            <ProductGallery images={gallery} alts={product.imageAlts} name={product.name} sizes="(min-width:1024px) 50vw, 100vw" />
          </div>
        ) : <ProductGallery images={gallery} alts={product.imageAlts} name={product.name} sizes={stacked ? "(min-width:768px) 48rem, 100vw" : "(min-width:1024px) 55vw, 100vw"} />}

        <div className={mk ? "lg:pt-0" : cat ? "px-(--gutter) pb-16 pt-8 lg:mx-auto lg:w-[472px] lg:max-w-full lg:px-0 lg:pt-[95px]" : stacked ? "" : "lg:pt-2"}>
          {!cat && !mk && franchise && (
            <Link href={`/franchises/${franchise.slug}`} className="inline-flex items-center gap-2 font-bold hover:underline hover:underline-offset-4">
              <span className="inline-block h-3 w-3" style={{ background: "var(--color-world)" }} aria-hidden />
              {franchise.name}
            </Link>
          )}
          {mk ? (
            <>
              <p className="text-sm font-bold">{store.name}</p>
              <h1 className="mt-1 text-xl font-medium leading-snug">{nb(product.name)}</h1>
              <p className="mt-3 flex flex-wrap items-baseline gap-2.5">
                <span className={`text-lg font-semibold ${product.comparePricePence ? "text-[#d33f3f]" : ""}`}><Price pence={product.pricePence} /></span>
                {product.comparePricePence && <s className="text-sm text-muted"><Price pence={product.comparePricePence} /></s>}
                {pct ? <span className="text-sm font-semibold text-[#d33f3f]">-{pct}%</span> : null}
              </p>
              {reviews.count > 0 && <p className="mt-2 text-xs text-muted"><a href="#reviews" className="inline-flex items-center gap-1.5"><span aria-hidden className="text-sm tracking-[0.1em] text-ink">{"★".repeat(Math.round(reviews.average))}</span>{reviews.count} {t("Reviews").toLowerCase()}</a></p>}
            </>
          ) : cat ? (
            <>
              <div className="flex items-baseline justify-between gap-6 text-xs">
                <h1 className="font-medium">{nb(product.name)}</h1>
                <p className="flex items-baseline gap-2"><span><Price pence={product.pricePence} whole /></span>{product.comparePricePence && <s className="text-muted"><Price pence={product.comparePricePence} whole /></s>}</p>
              </div>
              {reviews.count > 0 && <p className="mt-3 text-[10px] text-muted"><a href="#reviews" className="inline-flex items-center gap-1.5"><span aria-hidden className="text-xs tracking-[0.1em] text-ink">{"★".repeat(Math.round(reviews.average))}</span>{reviews.count} {t("Reviews").toLowerCase()}</a></p>}
              {franchise && <p className="mt-3 text-xs text-muted"><Link href={`/franchises/${franchise.slug}`} className="hover:underline">{franchise.name}</Link></p>}
            </>
          ) : (
            <>
          <h1 className="display mt-3 text-[clamp(2rem,3.4vw,2.75rem)]">{nb(product.name)}</h1>
          <p className="mt-6 flex items-baseline gap-3">
            <span className="display text-3xl"><Price pence={product.pricePence} /></span>
            {product.comparePricePence && <s className="text-lg text-muted"><Price pence={product.comparePricePence} /></s>}
          </p>
            </>
          )}
          <p className={cat ? "mt-1 text-xs text-muted" : "mt-1 text-sm text-muted"}>
            {product.bestSeller ? <b className="mr-2 bg-bolt px-2 py-0.5 text-(--color-on-accent)">{t("Best seller")}</b> : null}{!product.inStock ? t("Currently sold out") : lowCount !== null ? <b className="text-amber-600">{t("Only {n} left", { n: lowCount })}</b> : t("In stock")} · {t("SKU {sku}", { sku: product.sku })}
          </p>
          {characterSlugs(product).length > 0 && (
            <p className="mt-2 text-sm">{t("Featuring")} {characterSlugs(product).map((c, i) => <span key={c}>{i > 0 ? ", " : ""}<Link href={`/characters/${c}`} className="font-bold underline underline-offset-4">{characterName(c)}</Link></span>)}</p>
          )}

          <div id="buy-box" className={cat ? "mt-6 text-xs" : "mt-8"}><BuyBox product={toQuick(product, franchise?.name)} /></div>
          <p className="mt-4"><ShareButton title={product.name} path={path} /></p>

          {bundleParts.length > 0 && (
            <section className="mt-10 border border-ink/20 bg-paper-2 p-5" aria-labelledby="bundle-h">
              <h2 id="bundle-h" className="display text-3xl">{t("What’s in the bundle")}</h2>
              {bundleSaving > 0 && <p className="mt-1 font-bold">{t("Buying these separately costs {price}. Save {save}.", { price: "{p}", save: "{s}" }).split(/(\{p\}|\{s\})/).map((x, i) => x === "{p}" ? <Price key={i} pence={separatePence} /> : x === "{s}" ? <Price key={i} pence={bundleSaving} /> : x)}</p>}
              <ul className="mt-4 divide-y divide-ink/15">
                {bundleParts.map(({ part, qty }) => (
                  <li key={part.slug}>
                    <Link href={`/products/${part.slug}`} className="flex items-center gap-4 py-3 hover:underline hover:underline-offset-4">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={productImagePath(part)} alt="" width={56} height={56} className="h-14 w-14 border border-ink/20 object-cover" />
                      <span className="flex-1 font-bold">{part.name}{qty > 1 ? ` × ${qty}` : ""}</span>
                      <span className="text-muted"><Price pence={part.pricePence * qty} /></span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <p className={cat ? "mt-10 text-xs leading-[17px]" : "prose-lore mt-10"}>{autoLink(product.description, [...allProducts.map((x) => ({ name: x.name, href: `/products/${x.slug}` })), ...franchises.map((f) => ({ name: f.name, href: `/franchises/${f.slug}` }))], { selfHref: `/products/${product.slug}` }).map((piece, i) => piece.href ? <Link key={i} href={piece.href as never} className="underline underline-offset-4">{piece.text}</Link> : <span key={i}>{piece.text}</span>)}</p>

          {product.details.length > 0 && (
            <section className="mt-10" aria-labelledby="details-h">
              <h2 id="details-h" className={cat ? "text-xs font-bold" : "display text-3xl"}>{t("Product details")}</h2>
              <ul className="mt-4 border-b border-ink/25">
                {product.details.map((d) => <li key={d} className={cat ? "border-t border-ink/25 py-2 text-xs" : "border-t border-ink/25 py-2.5"}>{d}</li>)}
              </ul>
            </section>
          )}
        </div>
      </div>

      <RecentTracker slug={product.slug} />
      <StickyBuyBar targetId="buy-box" item={cartItem} inStock={product.inStock} hasOptions={(product.variants ?? []).length > 0} launchAt={product.launchAt} />

      {canGroup ? <FrequentlyBought main={{ slug: product.slug, name: product.name, pricePence: product.pricePence, image: productImagePath(product) }} partners={partners} /> : null}

      <ReviewsSection slug={product.slug} summary={reviews} />

      <QuestionsSection slug={product.slug} questions={questions} />

      {completeSet.length > 0 && (
        <section className="mt-24" aria-labelledby="set-h">
          <h2 id="set-h" className="display text-2xl sm:text-3xl">{t("Complete the set")}</h2>
          <p className="mt-2 text-muted">{t("More official {name} merch to go with it.", { name: franchise?.name ?? "" })}</p>
          <div className={`mt-8 ${GRID}`}>
            {completeSet.map((p) => <ProductCard key={p.slug} product={p} franchiseName={nameBySlug[p.franchiseSlug]} />)}
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="mt-24" aria-labelledby="related-h">
          <h2 id="related-h" className="display text-2xl sm:text-3xl">{t("More from the universe")}</h2>
          <div className={`mt-8 ${GRID}`}>
            {related.map((p) => <ProductCard key={p.slug} product={p} franchiseName={nameBySlug[p.franchiseSlug]} />)}
          </div>
        </section>
      )}
      <RecentlyViewed products={allProducts} franchiseNames={nameBySlug} excludeSlug={product.slug} />
    </div>
  );
}
