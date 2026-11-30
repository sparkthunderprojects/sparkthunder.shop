import { getT } from "@/lib/i18n/server";
import Image from "next/image";
import Link from "@/components/LocaleLink";
import { CharacterCarousel } from "@/components/CharacterCarousel";
import type { CharacterEntry } from "@/lib/character-config";
import { homeList } from "@/lib/character-config";
import { HeroSlider } from "@/components/HeroSlider";
import { ProductCard } from "@/components/ProductCard";
import { productImagePath, isPlaceholderArt, toQuick } from "@/lib/card";
import { CardActions } from "@/components/CardActions";
import { Price } from "@/components/Currency";
import type { StoreSettings } from "@/lib/store-config";
import { DEFAULT_THEME, type HomeSectionId, type ThemeLayout } from "@/lib/theme-config";
import type { Category, Product } from "@/lib/types";

const FLUSH = "pgrid -mx-(--gutter) grid grid-cols-2 border-l border-t border-ink/15 md:grid-cols-3 xl:grid-cols-5";
const H2 = "display text-2xl sm:text-3xl";

/** The home page for any store other than the original Sparkthunder one: built entirely from the store's own settings, categories and products. */
export async function StoreHome({ store, products, categories, theme = DEFAULT_THEME, characters = [], franchiseNames = {} }: { store: StoreSettings; products: Product[]; categories: Category[]; theme?: ThemeLayout; characters?: CharacterEntry[]; franchiseNames?: Record<string, string> }) {
  const { t } = await getT();
  const featured = products.filter((p) => p.isFeatured).concat(products.filter((p) => !p.isFeatured)).slice(0, 3);
  const fresh = products.filter((p) => p.isNew).slice(0, 5);
  const picks = products.filter((p) => p.isFeatured).slice(0, 5);
  const luxe = theme.header === "maison";
  const unopt = (u: string) => u.startsWith("https://") || u.endsWith(".svg");
  const eyebrow = "text-[11px] uppercase tracking-[0.3em] text-(--store-accent2)";
  const outline = "inline-flex items-center gap-2 border border-ink/30 px-10 py-4 text-[11px] uppercase tracking-[0.25em] transition-colors hover:border-ink hover:bg-ink hover:text-paper";
  const solid = "inline-flex items-center gap-3 bg-white px-10 py-4 text-[11px] uppercase tracking-[0.25em] text-black transition-colors duration-500 hover:bg-bolt hover:text-white";
  const catName = (slug: string) => categories.find((c) => c.slug === slug)?.name ?? "";
  const luxeGrid = (list: Product[]) => (
    <div className="mt-12 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-14">
      {list.map((p) => (
        <article key={p.slug} className="group relative">
          <Link href={`/products/${p.slug}`} className="block">
            <div className="relative aspect-[4/5] overflow-hidden bg-paper-2">
              <Image src={productImagePath(p)} alt={p.name} fill sizes="(min-width:1024px) 33vw, 50vw" unoptimized={isPlaceholderArt(productImagePath(p)) || unopt(productImagePath(p))} className="object-cover transition-transform duration-[1200ms] group-hover:scale-105" />
              {(p.isNew || p.bestSeller) && <span className="absolute left-3 top-3 bg-paper px-2.5 py-1 text-[9px] uppercase tracking-[0.2em]">{p.bestSeller ? t("Best seller") : t("New")}</span>}
            </div>
            <p className="mt-4 text-[10px] uppercase tracking-[0.2em] text-muted">{catName(p.categorySlug)}</p>
            <h3 className="serif mt-1 text-lg">{p.name}</h3>
            <p className="mt-1 text-sm"><Price pence={p.pricePence} /></p>
          </Link>
          <CardActions quick={toQuick(p, "")} />
        </article>
      ))}
    </div>
  );
  const luxeHead = (id: string, eb: string, title: string) => (
    <div className="text-center">{eb && <p className={`${eyebrow} mb-3`}>{eb}</p>}<h2 id={id} className="display text-4xl normal-case sm:text-5xl">{title}</h2></div>
  );
  const wrap = (id: string, node: React.ReactNode) => (node ? <div key={id} id={id} className="px-(--gutter) scroll-mt-40" data-home-section={id}>{node}</div> : null);

  const sections: Record<HomeSectionId, () => React.ReactNode> = {
    hero: () => (
      <section key="hero" className="theme-dark px-(--gutter)" data-home-section="hero">
        <div className="grid min-h-[min(70vh,40rem)] items-center gap-12 pb-16 pt-14 md:grid-cols-[0.9fr_1.1fr]">
          <div>
            <h1 className="display text-[clamp(2.5rem,5.2vw,4.5rem)]">{store.heroHeading}</h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink/75">{store.description}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/new" className="btn">{t("Shop new arrivals")}</Link>
              <Link href="/shop" className="btn btn-ink">{t("Browse everything")}</Link>
            </div>
          </div>
          {featured.length > 0 && (
            <ul className="hidden grid-cols-3 gap-3 md:grid" aria-label={t("Featured products")}>
              {featured.map((p, i) => (
                <li key={p.slug} className={i === 1 ? "mt-14" : i === 2 ? "mt-6" : ""}>
                  <Link href={`/products/${p.slug}`} className="block overflow-hidden bg-paper-2">
                    <Image src={productImagePath(p)} alt={p.name} width={900} height={1200} priority sizes="22vw" unoptimized={isPlaceholderArt(productImagePath(p))} className="aspect-[3/4] w-full object-cover transition-transform duration-500 hover:scale-[1.03]" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    ),
    // Two full-screen photos side by side, the first thing on the page. The header sits transparent on top of it (see globals.css).
    split: () => theme.split.length === 0 ? null : (
      <div key="split" data-home-section="split" data-home-split className="grid md:grid-cols-2">
        {theme.split.map((b, i) => (
          <section key={i} aria-label={b.title || b.label} className="theme-dark relative h-[80svh] overflow-hidden bg-(--store-dark) md:h-[100svh]">
            <Image src={b.image} alt="" fill priority sizes="(min-width: 768px) 50vw, 100vw" unoptimized={b.image.startsWith("https://") || b.image.endsWith(".svg")} className="object-cover object-top" />
            <div aria-hidden className="absolute inset-0 bg-black/25" />
            <div className="absolute inset-x-0 top-[40%] px-[4.5vw] text-white">
              {b.label && <p className="text-xs font-light uppercase">{b.label}</p>}
              {i === 0 ? <h1 className="mt-1 text-2xl font-medium">{b.title}</h1> : <h2 className="mt-1 text-2xl font-medium">{b.title}</h2>}
              <div className="mt-5 flex flex-wrap gap-2">
                {b.label1 && b.href1 && <Link href={b.href1 as never} className="inline-flex h-[30px] items-center border border-white/60 bg-black/40 px-6 text-[10px] font-bold uppercase text-white backdrop-blur-sm hover:bg-white hover:text-black">{b.label1}</Link>}
                {b.label2 && b.href2 && <Link href={b.href2 as never} className="inline-flex h-[30px] items-center border border-white/60 bg-black/40 px-6 text-[10px] font-bold uppercase text-white backdrop-blur-sm hover:bg-white hover:text-black">{b.label2}</Link>}
              </div>
            </div>
          </section>
        ))}
      </div>
    ),
    slides: () => theme.slides.length === 0 ? null : luxe ? (
      <section key="slides" data-home-section="slides" className="theme-dark relative flex h-[85svh] min-h-[600px] items-center justify-center overflow-hidden bg-(--store-dark)">
        {theme.slides[0].image && <Image src={theme.slides[0].image} alt="" fill priority sizes="100vw" unoptimized={unopt(theme.slides[0].image)} className="object-cover" />}
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/20 to-black/60" />
        <div className="relative max-w-2xl px-6 text-center text-white">
          {theme.slides[0].eyebrow && <p className="mb-6 text-[11px] uppercase tracking-[0.4em] text-white/80">{theme.slides[0].eyebrow}</p>}
          <h1 className="display text-5xl normal-case leading-tight sm:text-7xl">{theme.slides[0].headline}</h1>
          {theme.slides[0].text && <p className="mx-auto mt-6 max-w-lg text-lg font-light text-white/80">{theme.slides[0].text}</p>}
          {theme.slides[0].label1 && theme.slides[0].href1 && <Link href={theme.slides[0].href1 as never} className={`${solid} mt-10`}>{theme.slides[0].label1} <span aria-hidden>→</span></Link>}
        </div>
      </section>
    ) : (
      <div key="slides" data-home-section="slides" className="theme-dark [&>section]:mx-0">
        <HeroSlider slides={theme.slides.map((b, i) => ({
          id: `b${i}`, label: b.headline || store.name, background: "var(--store-dark)",
          children: (
            <div className="theme-dark relative -mx-(--gutter) flex min-h-[min(78vh,44rem)] items-end overflow-hidden px-(--gutter) pb-20 pt-24">
              {b.image && <Image src={b.image} alt="" fill priority={i === 0} sizes="100vw" unoptimized={b.image.startsWith("https://") || b.image.endsWith(".svg")} className="object-cover" />}
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
              <div className="relative max-w-3xl text-white">
                {i === 0 ? <h1 className="display text-[clamp(2.4rem,6vw,5.5rem)] uppercase leading-[0.95]">{b.headline}</h1> : <h2 className="display text-[clamp(2.4rem,6vw,5.5rem)] uppercase leading-[0.95]">{b.headline}</h2>}
                {b.text && <p className="mt-4 max-w-xl text-lg text-white/85">{b.text}</p>}
                <div className="mt-7 flex flex-wrap gap-3">
                  {b.label1 && b.href1 && <Link href={b.href1 as never} className="btn">{b.label1}</Link>}
                  {b.label2 && b.href2 && <Link href={b.href2 as never} className="btn btn-ink">{b.label2}</Link>}
                </div>
              </div>
            </div>
          ),
        }))} />
      </div>
    ),
    loyalty: () => !theme.loyalty.title ? null : wrap("loyalty", (
      <section aria-labelledby="loy-h" className="theme-dark relative mt-16 overflow-hidden bg-(--store-dark)">
        {theme.loyalty.image && <Image src={theme.loyalty.image} alt="" fill sizes="100vw" unoptimized={theme.loyalty.image.startsWith("https://") || theme.loyalty.image.endsWith(".svg")} className="object-cover opacity-40" />}
        <div className="relative grid gap-8 p-8 sm:p-12 md:grid-cols-[1.2fr_1fr] md:items-center">
          <div>
            <h2 id="loy-h" className="display text-3xl uppercase sm:text-5xl">{theme.loyalty.title}</h2>
            {theme.loyalty.text && <p className="mt-3 max-w-xl text-ink/80">{theme.loyalty.text}</p>}
          </div>
          <div>
            {theme.loyalty.bullets.length > 0 && <ul className="space-y-2 text-ink/90">{theme.loyalty.bullets.map((b) => <li key={b} className="flex gap-3"><span aria-hidden className="mt-2 h-2 w-2 shrink-0 bg-bolt" />{b}</li>)}</ul>}
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={theme.loyalty.joinHref as never} className="btn">{theme.loyalty.joinLabel}</Link>
              <Link href="/account" className="btn btn-ink">{t("Sign in")}</Link>
            </div>
          </div>
        </div>
      </section>
    )),
    characters: () => {
      const list = homeList(characters);
      return list.length ? <div key="characters" className="px-(--gutter)" data-home-section="characters"><CharacterCarousel id="home-characters" title={t("Shop by character")} viewAllHref="/characters" items={list.map((c) => ({ slug: c.slug, name: c.name, image: c.image, franchise: franchiseNames[c.franchiseSlug] }))} /></div> : null;
    },
    categories: () => wrap("categories", categories.length > 0 && (
      <section aria-labelledby="types-h" className="mt-14">
        <h2 id="types-h" className={H2}>{t("Shop by category")}</h2>
        <ul className="mt-5 grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-5">
          {categories.map((c) => {
            const first = products.find((p) => p.categorySlug === c.slug);
            return (
              <li key={c.slug}>
                <Link href={`/categories/${c.slug}`} className="group relative block overflow-hidden bg-paper-2">
                  {first && <Image src={productImagePath(first)} alt="" width={600} height={750} sizes="(min-width:1280px) 20vw, 50vw" unoptimized={isPlaceholderArt(productImagePath(first))} className="aspect-[4/5] w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />}
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-4 pb-4 pt-12 text-sm font-semibold text-white">{c.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    )),
    featured: () => wrap("featured", picks.length > 0 && (luxe ? (
      <section aria-labelledby="feat-h" className="mx-auto mt-8 max-w-[1600px] py-16 lg:py-24">
        {luxeHead("feat-h", theme.featuredEyebrow, theme.featuredTitle || t("Featured"))}
        {luxeGrid(picks.slice(0, 3))}
        <div className="mt-14 text-center"><Link href="/shop" className={outline}>{t("View all")} <span aria-hidden>→</span></Link></div>
      </section>
    ) : (
      <section aria-labelledby="feat-h" className="mt-16">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="feat-h" className={H2}>{t("Featured")}</h2>
          <Link href="/shop" className="link-line text-sm font-semibold">{t("Shop all")}</Link>
        </div>
        <div className={`mt-5 ${FLUSH}`}>{picks.map((p) => <ProductCard key={p.slug} variant="flush" product={p} franchiseName="" />)}</div>
      </section>
    ))),
    new: () => wrap("new", fresh.length > 0 && (luxe ? (
      <section aria-labelledby="new-h" className="mx-auto max-w-[1600px] py-16 lg:py-24">
        {luxeHead("new-h", theme.newEyebrow, theme.newTitle || t("New arrivals"))}
        {luxeGrid(fresh.slice(0, 3))}
        <div className="mt-14 text-center"><Link href="/new" className={outline}>{t("View all")} <span aria-hidden>→</span></Link></div>
      </section>
    ) : (
      <section aria-labelledby="new-h" className="mt-16">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="new-h" className={H2}>{t("New arrivals")}</h2>
          <Link href="/new" className="link-line text-sm font-semibold">{t("View all")}</Link>
        </div>
        <div className={`mt-5 ${FLUSH}`}>{fresh.map((p) => <ProductCard key={p.slug} variant="flush" product={p} franchiseName="" />)}</div>
      </section>
    ))),
    story: () => wrap("story", theme.storyText && (theme.storyImage ? (
      <section aria-labelledby="story-h" className="mx-auto grid max-w-[1600px] items-center gap-10 py-16 lg:grid-cols-2 lg:gap-16 lg:py-24">
        <div className="relative order-2 aspect-[4/5] overflow-hidden lg:order-1">
          <Image src={theme.storyImage} alt={theme.storyTitle} fill sizes="(min-width:1024px) 50vw, 100vw" unoptimized={unopt(theme.storyImage)} className="object-cover transition-transform duration-[1500ms] hover:scale-105" />
        </div>
        <div className="order-1 lg:order-2 lg:pl-8">
          {theme.storyEyebrow && <p className={`${eyebrow} mb-5`}>{theme.storyEyebrow}</p>}
          <h2 id="story-h" className="display text-4xl normal-case leading-tight sm:text-5xl">{theme.storyTitle}</h2>
          <p className="mt-6 whitespace-pre-line text-base font-light leading-relaxed text-ink/70">{theme.storyText}</p>
          {theme.storyLabel && theme.storyHref && <Link href={theme.storyHref as never} className="mt-8 inline-flex items-center gap-2 border-b border-ink/30 pb-1 text-[11px] uppercase tracking-[0.25em] hover:border-bolt hover:text-bolt">{theme.storyLabel} <span aria-hidden>→</span></Link>}
        </div>
      </section>
    ) : (
      <section aria-labelledby="story-h" className="mx-auto mt-16 max-w-3xl text-center">
        <h2 id="story-h" className={H2}>{theme.storyTitle || t("Our story")}</h2>
        <p className="serif mt-5 whitespace-pre-line text-lg leading-relaxed text-ink/80">{theme.storyText}</p>
      </section>
    ))),
    campaign: () => !theme.campaign.title ? null : (
      <section key="campaign" data-home-section="campaign" aria-labelledby="camp-h" className="theme-dark relative my-8 flex h-[60svh] min-h-[400px] items-center justify-center overflow-hidden bg-(--store-dark)">
        {theme.campaign.image && <Image src={theme.campaign.image} alt="" fill sizes="100vw" unoptimized={unopt(theme.campaign.image)} className="object-cover" />}
        <div aria-hidden className="absolute inset-0 bg-black/40" />
        <div className="relative max-w-xl px-6 text-center text-white">
          {theme.campaign.eyebrow && <p className="mb-5 text-[11px] uppercase tracking-[0.4em] text-white/80">{theme.campaign.eyebrow}</p>}
          <h2 id="camp-h" className="display text-4xl normal-case leading-tight sm:text-6xl">{theme.campaign.title}</h2>
          {theme.campaign.text && <p className="mx-auto mt-6 max-w-md font-light text-white/80">{theme.campaign.text}</p>}
          {theme.campaign.label && <Link href={theme.campaign.href as never} className={`${solid} mt-8`}>{theme.campaign.label} <span aria-hidden>→</span></Link>}
        </div>
      </section>
    ),
    journal: () => theme.journal.items.length === 0 ? null : wrap("journal", (
      <section aria-labelledby="jr-h" className="mx-auto max-w-[1600px] py-16 lg:py-24">
        {luxeHead("jr-h", theme.journal.eyebrow, theme.journal.title)}
        <div className="mt-12 grid gap-8 lg:grid-cols-3">
          {theme.journal.items.map((it) => (
            <Link key={it.title} href={it.href as never} className="group block">
              <div className="relative mb-5 aspect-[4/5] overflow-hidden bg-paper-2">{it.image && <Image src={it.image} alt={it.title} fill sizes="(min-width:1024px) 33vw, 100vw" unoptimized={unopt(it.image)} className="object-cover transition-transform duration-[1200ms] group-hover:scale-105" />}</div>
              <h3 className="serif text-2xl group-hover:text-bolt">{it.title}</h3>
              <p className="mt-2 text-sm font-light leading-relaxed text-ink/60">{it.text}</p>
              <span className="mt-3 inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.25em] text-ink/70 group-hover:text-bolt">{t("Read more")} <span aria-hidden>→</span></span>
            </Link>
          ))}
        </div>
      </section>
    )),
    rewards: () => !theme.loyalty.title && theme.payments.items.length === 0 ? null : wrap("rewards", (
      <section aria-labelledby="rw-h" className="mx-auto grid max-w-[1600px] gap-8 py-16 lg:grid-cols-2 lg:gap-12 lg:py-20">
        <div>
          <div className="text-center">{<p className={`${eyebrow} mb-3`}>{t("Rewards")}</p>}<h2 id="rw-h" className="display text-3xl normal-case sm:text-4xl">{theme.loyalty.title}</h2></div>
          <div className="mt-6 border border-ink/15 p-8">
            {theme.loyalty.text && <p className="font-light text-ink/70">{theme.loyalty.text}</p>}
            {theme.loyalty.bullets.length > 0 && <ul className="mt-4 space-y-2 text-sm">{theme.loyalty.bullets.map((b) => <li key={b} className="flex gap-3"><span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 bg-bolt" />{b}</li>)}</ul>}
          </div>
          <div className="mt-4 text-center"><Link href={theme.loyalty.joinHref as never} className="inline-flex items-center gap-2 border-b border-ink/30 pb-1 text-[11px] uppercase tracking-[0.25em] hover:border-bolt hover:text-bolt">{theme.loyalty.joinLabel} <span aria-hidden>→</span></Link></div>
        </div>
        <div>
          <div className="text-center">{theme.payments.eyebrow && <p className={`${eyebrow} mb-3`}>{theme.payments.eyebrow}</p>}<h2 className="display text-3xl normal-case sm:text-4xl">{theme.payments.title}</h2></div>
          <ul className="mt-6 divide-y divide-ink/10 border border-ink/15">
            {theme.payments.items.map((it) => (
              <li key={it.name} className="flex items-center justify-between gap-4 p-5">
                <span><span className="serif block text-lg">{it.name}</span><span className="block text-xs font-light text-ink/60">{it.text}</span></span>
                {it.href && <Link href={it.href as never} className="text-[10px] uppercase tracking-[0.25em] hover:text-bolt">{t("Learn more")} →</Link>}
              </li>
            ))}
          </ul>
        </div>
      </section>
    )),
    "gift-cards": () => wrap("gift-cards", (
      <section aria-labelledby="gc-h" className="mt-16">
        <Link href="/gift-cards" className="flex flex-col gap-3 bg-paper-2 p-8 transition-colors hover:bg-ink/15 sm:flex-row sm:items-center sm:justify-between sm:p-10">
          <span><span id="gc-h" className="display block text-3xl">{t("Give them the choice")}</span><span className="mt-1 block text-muted">{t("Gift cards delivered by email in minutes.")}</span></span>
          <span className="btn self-start sm:self-center">{t("Send a gift card")}</span>
        </Link>
      </section>
    )),
  };

  return (
    <div className="-mx-(--gutter) -mb-24 pb-24">
      {theme.home.filter((x) => x.on).map((x) => sections[x.id]())}
      {products.length === 0 && <p className="mt-16 px-(--gutter) text-muted">{t("This store has no products yet. Add some in the admin and they will appear here.")}</p>}
    </div>
  );
}
