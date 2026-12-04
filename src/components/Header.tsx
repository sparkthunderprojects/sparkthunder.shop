import { FranchiseLogo } from "@/components/FranchiseLogo";
import Image from "next/image";
import Link from "@/components/LocaleLink";
import { HeaderTone } from "@/components/HeaderTone";
import { CatalogueMenu } from "@/components/CatalogueMenu";
import { AccountLink } from "@/components/AccountLink";
import { CompareLink } from "@/components/CompareLink";
import { CartLink } from "@/components/CartLink";
import { MobileMenu } from "@/components/MobileMenu";
import { MaisonMenuButton, MaisonNav } from "@/components/MaisonMenu";
import { RecentButton } from "@/components/RecentButton";
import { SearchTrigger } from "@/components/SearchTrigger";
import { WishlistLink } from "@/components/WishlistLink";
import { getAllProducts, getCategories, getFranchises } from "@/lib/catalog";
import { getStore } from "@/lib/store";
import { getTheme } from "@/lib/theme.server";
import { getT } from "@/lib/i18n/server";
import { Price, RegionFlag } from "@/components/Currency";
import type { Product } from "@/lib/types";

const topLink = "flex h-full items-center border-b-4 border-transparent px-1 font-bold group-hover:border-bolt group-focus-within:border-bolt";
const panel = "mega absolute inset-x-0 top-full hidden border-b border-ink/15 bg-paper group-hover:block group-focus-within:block";
const subLink = "block py-1.5 hover:underline hover:underline-offset-4";

function MiniProduct({ p }: { p: Product }) {
  return (
    <Link href={`/products/${p.slug}`} className="block">
      <div className="border border-ink/20 bg-paper-2">
        <Image src={p.images[0] ?? `/art/${p.slug}`} alt="" width={240} height={240} unoptimized={!p.images[0]} className="aspect-square w-full object-cover" />
      </div>
      <p className="mt-2 text-sm font-bold leading-snug hover:underline hover:underline-offset-4">{p.name}</p>
      <p className="text-sm text-muted"><Price pence={p.pricePence} /></p>
    </Link>
  );
}

export async function Header() {
  const [franchises, categories, products, store, theme, { t }] = await Promise.all([getFranchises(), getCategories(), getAllProducts(), getStore(), getTheme(), getT()]);
  if (theme.header === "maison") {
    // Luxe beauty header, built to the Miss Petty template: ticker, light bar with Menu (opens the dark Customer Care drawer), centred logo and tools, then a row of links whose Shop and Discover open mega menus.
    const ticker = store.announcements.map((a) => a.text);
    const m = theme.menu;
    const img = (p: Product) => p.images[0] ?? `/art/${p.slug}`;
    const card = (p: Product, tag: string) => ({ slug: p.slug, name: p.name, image: img(p), pricePence: p.pricePence, tag });
    const shopLinks = [{ label: t("nav.allMerch"), href: "/shop" }, ...categories.map((c) => ({ label: c.name, href: `/categories/${c.slug}` })), { label: t("nav.new"), href: "/new" }, { label: t("Best sellers"), href: m.bestSellersHref }, { label: t("Limited editions"), href: m.limitedHref }];
    const care0 = m.care[0]?.items.filter((i) => i.href !== "/track-order") ?? [];
    const mobileDiscover = [...m.discover, ...care0].filter((l, i, all) => all.findIndex((x) => x.label === l.label) === i);
    const data = {
      name: store.name, logo: { src: store.logoUrl, width: store.logoWidth, height: store.logoHeight },
      shopLinks, types: m.types, extra: m.extra, discover: m.discover,
      newItems: products.filter((p) => p.isNew).slice(0, 3).map((p) => card(p, t("New"))),
      bestItems: products.filter((p) => p.bestSeller || p.isFeatured).slice(0, 3).map((p) => card(p, t("Bestseller"))),
      bestHref: m.bestSellersHref, editorial: m.editorial, campaign: m.campaign, careTitle: m.careTitle, care: m.care,
      mobileShop: shopLinks, mobileDiscover,
    };
    return (
      <header className="sticky top-0 z-50 bg-paper text-ink" data-header="maison">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:bg-bolt focus:px-3 focus:py-2">{t("skip")}</a>
        {ticker.length > 0 && (
          <div className="theme-dark overflow-hidden border-b border-white/10 bg-(--store-dark) text-[11px] font-light uppercase tracking-[0.25em] text-white/85" aria-label={t("Announcements")}>
            <div className="ticker flex w-max whitespace-nowrap py-2.5">
              {[0, 1].map((k) => <div key={k} aria-hidden={k === 1} className="flex shrink-0 items-center">{ticker.map((x, i) => <span key={i} className="flex shrink-0 items-center"><span className="px-8">{x}</span><span className="text-bolt/60">•</span></span>)}</div>)}
            </div>
          </div>
        )}
        <div className="mx-auto max-w-[1600px] px-6 lg:px-10">
          <div className="relative flex h-20 items-center justify-between lg:h-24">
            <div className="flex flex-1 items-center"><MaisonMenuButton data={data} /></div>
            <Link href="/" className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center" aria-label={t("nav.home", { name: store.name })}>
              {store.logoUrl ? <Image src={store.logoUrl} alt={store.legalName} width={store.logoWidth} height={store.logoHeight} priority unoptimized className="h-12 w-auto object-contain sm:h-16 lg:h-20" /> : <span className="display text-3xl">{store.name}</span>}
            </Link>
            <div className="flex flex-1 items-center justify-end gap-1 lg:gap-2"><SearchTrigger icon /><AccountLink /><RecentButton /><CompareLink /><WishlistLink /><CartLink /></div>
          </div>
          <MaisonNav data={data} />
        </div>
      </header>
    );
  }
  if (theme.header === "slim") {
    // 46px light bar: small text links on the left, centred logo, text links and tool icons on the right (matches the reference catalogue header).
    const right = [...categories.slice(0, 4).map((c) => ({ label: c.name, href: `/categories/${c.slug}` })), { label: t("nav.new"), href: "/new" }].slice(0, 5);
    const lnk = "flex h-[46px] items-center px-3 text-xs hover:underline hover:underline-offset-4";
    return (
      <header className="sticky top-0 z-40 bg-paper text-ink" data-header="slim">
        <HeaderTone />
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:bg-bolt focus:px-3 focus:py-2">{t("skip")}</a>
        <div className="relative flex h-[46px] items-center justify-between">
          <div className="flex items-center pl-1">
            <MobileMenu franchises={franchises.map(({ slug, name }) => ({ slug, name }))} categories={categories.map(({ slug, name }) => ({ slug, name }))} />
            <CatalogueMenu name={store.name}
              features={[{ label: t("nav.new"), href: "/new" }, { label: t("nav.allMerch"), href: "/shop" }, { label: t("nav.giftCards"), href: "/gift-cards" }, { label: "Elixir Points", href: "/elixir-points" }]}
              sections={[
                { title: t("nav.shop"), items: categories.map((c) => ({ label: c.name, href: `/categories/${c.slug}` })) },
                { title: t("nav.franchises"), items: franchises.map((f) => ({ label: f.name, href: `/franchises/${f.slug}` })) },
                { title: t("footer.help"), items: [{ label: t("footer.help"), href: "/help" }, { label: t("footer.payment"), href: "/payment-options" }, { label: t("footer.balance"), href: "/gift-cards/balance" }, { label: t("Track your order"), href: "/track-order" }] },
              ]}
              promo={(theme.split[0] ?? theme.lookbook[0]) ? { image: (theme.split[0] ?? theme.lookbook[0]).image, title: (theme.split[0] as { title?: string } | undefined)?.title ?? store.name, href: "/new" } : undefined} />
          </div>
          <Link href="/" data-header-logo className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center" aria-label={t("nav.home", { name: store.name })}>
            {store.logoUrl ? <Image src={store.logoUrl} alt={store.legalName} width={store.logoWidth} height={store.logoHeight} priority unoptimized className={`w-auto brightness-0 ${store.logoWidth / store.logoHeight < 2.2 ? "h-9" : "h-4"}`} /> : <span className="text-lg font-extrabold uppercase tracking-tight">{store.name}</span>}
          </Link>
          <div className="flex items-center">
            <nav aria-label="Primary" className="mr-1 hidden items-center lg:flex">{right.map((l) => <Link key={l.href} href={l.href as never} className={lnk}>{l.label}</Link>)}</nav>
            <div className="flex items-center pr-2 text-xs [&>*]:!gap-0"><div className="hidden items-center md:flex"><RegionFlag /><RecentButton /><SearchTrigger icon /></div><AccountLink /><WishlistLink /><CartLink /></div>
          </div>
        </div>
      </header>
    );
  }
  if (theme.header === "market") {
    // Fast-fashion marketplace header: logo, wide search pill and icons on the first row, a centred row of links, then a black strip of offers.
    const links = [{ label: t("nav.new"), href: "/new" }, ...categories.slice(0, 9).map((c) => ({ label: c.name, href: `/categories/${c.slug}` })), ...(products.some((p) => p.comparePricePence) ? [{ label: t("Sale"), href: "/shop?sale=1", sale: true }] : [])] as { label: string; href: string; sale?: boolean }[];
    const offers = store.announcements.slice(0, 3);
    return (
      <header className="sticky top-0 z-40 bg-paper text-ink" data-header="market">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:bg-bolt focus:px-3 focus:py-2">{t("skip")}</a>
        <div className="mx-auto flex h-14 w-full max-w-[1348px] items-center gap-4 px-4 lg:h-[88px] lg:gap-10 lg:px-0 xl:max-w-[1334px]">
          <MobileMenu franchises={franchises.map(({ slug, name }) => ({ slug, name }))} categories={categories.map(({ slug, name }) => ({ slug, name }))} />
          <Link href="/" className="flex shrink-0 items-center lg:w-[141px]" aria-label={t("nav.home", { name: store.name })}>
            {store.logoUrl ? <Image src={store.logoUrl} alt={store.legalName} width={store.logoWidth} height={store.logoHeight} priority unoptimized className="h-6 w-auto lg:h-7" /> : <span className="text-[22px] font-extrabold leading-none tracking-tight">{store.name}</span>}
          </Link>
          <div className="mx-auto hidden w-full max-w-[800px] lg:block"><SearchTrigger wide /></div>
          <div className="ml-auto flex items-center gap-1 lg:ml-0 lg:gap-3"><div className="lg:hidden"><SearchTrigger icon /></div><div className="hidden lg:block"><RegionFlag /></div><AccountLink /><WishlistLink /><CartLink /></div>
        </div>
        <nav aria-label="Primary" className="hidden h-10 items-center justify-center gap-0 lg:flex">
          {links.map((l) => <Link key={l.href} href={l.href as never} className={`flex h-10 items-center px-3 text-[14px] font-normal uppercase hover:underline hover:underline-offset-4 ${l.sale ? "font-semibold text-[#d33f3f]" : ""}`}>{l.label}</Link>)}
        </nav>
        {offers.length > 0 && (
          <div className="theme-dark bg-black text-white" aria-label={t("Announcements")}>
            <ul className="mx-auto grid max-w-[1348px] gap-x-6 gap-y-1 px-4 py-2.5 text-center text-[12px] font-normal uppercase leading-snug md:grid-cols-3 md:py-3">
              {offers.map((a, i) => <li key={i} className={i > 0 ? "hidden md:block" : ""}>{a.href ? <Link href={a.href as never} className="hover:underline">{a.text}</Link> : a.text}</li>)}
            </ul>
          </div>
        )}
      </header>
    );
  }
  if (theme.header === "compact") {
    // One row: logo on the left, plain links in the middle, tools on the right. No mega menu.
    const links = [...franchises.map((f) => ({ label: f.name, href: `/franchises/${f.slug}` })), ...categories.slice(0, franchises.length ? 3 : 6).map((c) => ({ label: c.name, href: `/categories/${c.slug}` })), { label: t("nav.new"), href: "/new" }].slice(0, 7);
    return (
      <header className="theme-dark sticky top-0 z-40 border-b border-ink/15 bg-paper" data-header="compact">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:bg-bolt focus:px-3 focus:py-2">{t("skip")}</a>
        <div className="flex h-16 items-center gap-6 px-(--gutter)">
          <MobileMenu franchises={franchises.map(({ slug, name }) => ({ slug, name }))} categories={categories.map(({ slug, name }) => ({ slug, name }))} />
          <Link href="/" className="flex shrink-0 items-center" aria-label={t("nav.home", { name: store.name })}>
            {store.logoUrl ? <Image src={store.logoUrl} alt={store.legalName} width={store.logoWidth} height={store.logoHeight} priority unoptimized className={store.logoWidth / store.logoHeight < 2.2 ? "h-11 w-auto sm:h-12" : "h-6 w-auto sm:h-7"} /> : <span className="display text-2xl">{store.name}</span>}
          </Link>
          <nav aria-label="Primary" className="hidden flex-1 items-center gap-7 whitespace-nowrap font-bold lg:flex">
            {links.map((l) => <Link key={l.href} href={l.href as never} className="border-b-2 border-transparent py-1 hover:border-bolt focus-visible:border-bolt">{l.label}</Link>)}
          </nav>
          <div className="ml-auto flex items-center gap-2"><div className="hidden md:block"><SearchTrigger /></div><RegionFlag /><RecentButton /><AccountLink /><WishlistLink /><CartLink /></div>
        </div>
      </header>
    );
  }
  const newest = [...products].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3);

  return (
    <header className="theme-dark sticky top-0 z-40 border-b border-ink/15 bg-paper">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:bg-bolt focus:px-3 focus:py-2">{t("skip")}</a>
      <div className="grid h-[5rem] grid-cols-[1fr_auto_1fr] items-center gap-2 px-(--gutter)">
        <div className="flex items-center gap-3">
          <MobileMenu franchises={franchises.map(({ slug, name }) => ({ slug, name }))} categories={categories.map(({ slug, name }) => ({ slug, name }))} />
          <div className="hidden md:block"><SearchTrigger /></div>
        </div>
        <Link href="/" className="mx-auto flex flex-col items-center gap-1.5" aria-label={t("nav.home", { name: store.name })}>
          {store.logoUrl ? <Image src={store.logoUrl} alt={store.legalName} width={store.logoWidth} height={store.logoHeight} priority unoptimized className={store.logoWidth / store.logoHeight < 2.2 ? "h-11 w-auto sm:h-12" : "h-6 w-auto sm:h-8"} /> : <span className="display text-2xl sm:text-3xl">{store.name}</span>}
          {store.logoLabel ? (
            <span aria-hidden className="flex w-full items-center gap-2.5 text-bolt">
              <span className="h-px flex-1 bg-bolt/50" />
              <span className="logo-shop pl-[0.5em] text-[0.7rem] tracking-[0.5em] sm:text-[0.8rem]">{store.logoLabel}</span>
              <span className="h-px flex-1 bg-bolt/50" />
            </span>
          ) : null}
        </Link>
        <div className="flex items-center justify-end gap-2"><RegionFlag /><RecentButton /><AccountLink /><WishlistLink /><CartLink /></div>
      </div>

      <div className="hidden border-t border-ink/15 lg:block">
        <nav aria-label="Primary" className="flex h-12 items-stretch justify-center gap-9 whitespace-nowrap px-(--gutter) text-[0.95rem]">
          {franchises.map((f) => {
            const mine = products.filter((p) => p.franchiseSlug === f.slug);
            const picks = [...mine].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured)).slice(0, 3);
            const cats = categories.filter((c) => mine.some((p) => p.categorySlug === c.slug));
            return (
              <div key={f.slug} className="group static">
                <Link href={`/franchises/${f.slug}`} className={topLink}>{f.name}</Link>
                <div className={panel} style={{ ["--color-world" as string]: f.accent }}>
                  <div className="grid grid-cols-[minmax(16rem,1fr)_minmax(12rem,0.7fr)_repeat(3,minmax(0,1fr))] gap-8 px-(--gutter) py-8">
                    <div className="world -my-8 -ml-(--gutter) flex flex-col justify-end gap-3 py-8 pl-(--gutter) pr-8 whitespace-normal">
                      <FranchiseLogo slug={f.slug} name={f.name} className="h-12" textClassName="display text-3xl" />
                      <p className="serif" style={{ color: "var(--world-bright)" }}>{f.tagline}</p>
                      <Link href={`/franchises/${f.slug}`} className="btn btn-sm mt-2 w-fit">{t("nav.shopAll", { name: f.name })}</Link>
                    </div>
                    <div>
                      <p className="font-bold">{t("nav.shopByType")}</p>
                      <ul className="mt-2">
                        {cats.map((c) => <li key={c.slug}><Link rel="nofollow" href={`/categories/${c.slug}?franchise=${f.slug}`} className={subLink}>{c.name}</Link></li>)}
                      </ul>
                    </div>
                    {picks.map((p) => <MiniProduct key={p.slug} p={p} />)}
                  </div>
                </div>
              </div>
            );
          })}

          <div className="group static">
            <Link href="/shop" className={topLink}>{t("nav.shop")}</Link>
            <div className={panel}>
              <div className="grid grid-cols-[1fr_1fr_repeat(3,minmax(0,1fr))] gap-8 px-(--gutter) py-8">
                <div>
                  <p className="font-bold">{t("nav.shopByType")}</p>
                  <ul className="mt-2">
                    {categories.map((c) => <li key={c.slug}><Link href={`/categories/${c.slug}`} className={subLink}>{c.name}</Link></li>)}
                    <li><Link href="/shop" className={`${subLink} font-bold`}>{t("nav.allMerch")}</Link></li>
                  </ul>
                </div>
                <div>
                  <p className="font-bold">{t("nav.shopByFranchise")}</p>
                  <ul className="mt-2">
                    {franchises.map((f) => <li key={f.slug}><Link href={`/franchises/${f.slug}`} className={subLink}>{f.name}</Link></li>)}
                    <li><Link href="/franchises" className={`${subLink} font-bold`}>{t("nav.allFranchises")}</Link></li>
                  </ul>
                </div>
                {newest.map((p) => <MiniProduct key={p.slug} p={p} />)}
              </div>
            </div>
          </div>

          <div className="group static">
            <Link href="/gifts" className={topLink}>{t("nav.gifts")}</Link>
            <div className={panel}>
              <div className="grid grid-cols-[1fr_1fr_2fr] gap-8 px-(--gutter) py-8">
                <div>
                  <p className="font-bold">{t("nav.giftsByPrice")}</p>
                  <ul className="mt-2">
                    <li><Link href="/gifts#under-15" className={subLink}>{t("nav.under15")}</Link></li>
                    <li><Link href="/gifts#15-to-25" className={subLink}>{t("nav.15to25")}</Link></li>
                    <li><Link href="/gifts#25-to-50" className={subLink}>{t("nav.25to50")}</Link></li>
                    <li><Link href="/gift-cards" className={subLink}>{t("nav.giftCards")}</Link></li>
                    <li><Link href="/gifts" className={`${subLink} font-bold`}>{t("nav.allGifts")}</Link></li>
                  </ul>
                </div>
                <div>
                  <p className="font-bold">{t("nav.giftsByFranchise")}</p>
                  <ul className="mt-2 whitespace-normal">
                    {franchises.map((f) => <li key={f.slug}><Link href={`/franchises/${f.slug}`} className={subLink}>{t("nav.forFans", { name: f.name })}</Link></li>)}
                  </ul>
                </div>
                <p className="serif max-w-md self-center whitespace-normal text-lg leading-relaxed text-muted">{t("nav.giftBlurb")}</p>
              </div>
            </div>
          </div>

          <Link href="/gift-cards" className="group flex h-full items-center border-b-4 border-transparent px-1 font-bold hover:border-bolt focus-visible:border-bolt">{t("nav.giftCards")}</Link>

          <Link href="/elixir-points" className="group flex h-full items-center border-b-4 border-transparent px-1 font-bold hover:border-bolt focus-visible:border-bolt">Elixir Points</Link>

          <Link href="/new" className="flex h-full items-center border-b-4 border-bolt px-1 font-bold">{t("nav.new")}</Link>
        </nav>

      </div>
    </header>
  );
}
