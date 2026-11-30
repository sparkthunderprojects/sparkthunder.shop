import { currentStoreId, DEFAULT_STORE_ID } from "@/lib/db/stores";
import Link from "@/components/LocaleLink";
import Image from "next/image";
import { RegionSwitcher } from "@/components/Currency";
import { PaymentBadges } from "@/components/PaymentBadges";
import { getCategories, getFranchises } from "@/lib/catalog";
import { getStore } from "@/lib/store";
import { getCommerce } from "@/lib/commerce";
import { enabledMethods } from "@/lib/pay-later";
import { getTheme } from "@/lib/theme.server";
import { getT } from "@/lib/i18n/server";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { LEGAL_PAGES, outbound } from "@/lib/site";
import { CookieSettingsLink } from "@/components/CookieSettingsLink";
import { SubscribeForm } from "@/components/SubscribeForm";

export async function Footer({ blurb = "" }: { blurb?: string }) {
  const [franchises, categories, store, storeId, theme, commerce, { t }] = await Promise.all([getFranchises(), getCategories(), getStore(), currentStoreId(), getTheme(), getCommerce(), getT()]);
  const legal: Record<string, Parameters<typeof t>[0]> = { "/terms": "legal.terms", "/delivery-returns": "legal.delivery", "/privacy": "legal.privacy", "/cookies": "legal.cookiePolicy", "/accessibility": "legal.accessibility" };
  const legalLabel = (l: { href: string; label: string }) => (legal[l.href] ? t(legal[l.href]) : l.label);
  const pay = enabledMethods(commerce.payLater);
  const original = storeId === DEFAULT_STORE_ID;
  const col = "mt-4 space-y-2.5 text-[0.95rem] text-ink/75";
  const lnk = "hover:text-bolt hover:underline hover:underline-offset-4";
  if (theme.header === "maison") {
    const hasPage = (k: "about" | "discover" | "contact") => Object.keys(theme.pages[k]).length > 0;
    const cols: { title: string; links: { label: string; href: string }[] }[] = [
      { title: t("Shop"), links: [{ label: t("All Products"), href: "/shop" }, ...categories.slice(0, 4).map((c) => ({ label: c.name, href: `/categories/${c.slug}` })), { label: t("Limited Editions"), href: "/shop?filter=limited" }] },
      { title: t("Discover"), links: [
        ...(hasPage("about") ? [{ label: `${t("About")} ${store.name}`, href: "/about" }] : []),
        ...(hasPage("discover") ? [{ label: t("Beauty Journal"), href: "/discover" }] : []),
        { label: "Elixir Points", href: "/elixir-points" },
        ...pay.filter((m) => m === "klarna" || m === "clearpay" || m === "paypal").map((m) => ({ label: m === "klarna" ? "Klarna" : m === "clearpay" ? "Clearpay" : "PayPal Pay in 3", href: `/payment-options/${m}` })),
        { label: t("footer.help"), href: "/help" },
      ] },
      { title: t("Client Care"), links: [
        ...(hasPage("contact") ? [{ label: t("Contact"), href: "/contact" }] : []),
        { label: t("My Bag"), href: "/cart" },
        { label: t("Track your order"), href: "/track-order" },
        { label: t("nav.giftCards"), href: "/gift-cards" },
        { label: t("footer.balance"), href: "/gift-cards/balance" },
      ] },
    ];
    return (
      <footer className="bg-ink px-6 py-16 text-paper/60 lg:px-10" data-footer="maison">
        <div className="mx-auto max-w-[1600px]">
          <div className="mb-12 grid grid-cols-2 gap-10 lg:grid-cols-4 lg:gap-16">
            <div className="col-span-2 lg:col-span-1">
              <h3 className="serif mb-4 text-2xl text-paper">{store.name}</h3>
              <p className="text-sm font-light leading-relaxed">{store.description}</p>
            </div>
            {cols.map((c) => (
              <div key={c.title}>
                <h4 className="mb-5 text-[11px] uppercase tracking-[0.25em] text-paper">{c.title}</h4>
                <ul className="space-y-3">{c.links.map((l) => <li key={l.label + l.href}><Link href={l.href as never} className="text-left text-sm font-light transition-colors hover:text-paper">{l.label}</Link></li>)}</ul>
              </div>
            ))}
          </div>
          <div className="flex flex-col items-center justify-between gap-4 border-t border-paper/10 pt-8 sm:flex-row">
            <p className="text-xs font-light">© {new Date().getFullYear()} {store.legalName || store.name}. {t("All rights reserved.")}</p>
            <div className="flex flex-wrap gap-6 text-xs font-light">
              <Link href="/privacy" className="hover:text-paper">{t("Privacy Policy")}</Link>
              <Link href="/terms" className="hover:text-paper">{t("Terms of Service")}</Link>
              <CookieSettingsLink className="hover:text-paper" />
            </div>
          </div>
        </div>
      </footer>
    );
  }
  if (theme.card === "catalogue" && theme.footer === "full") {
    // Catalogue stores: a white footer in the reference's grid (sign-up left, four link columns, legal row at the foot). Same links and features as the full footer.
    const h = "h-8 text-xs font-medium capitalize leading-8";
    const ul = "mt-5";
    const a = "block h-[25px] text-xs capitalize leading-[25px] tracking-[0.36px] hover:underline hover:underline-offset-4";
    return (
      <footer className="flex min-h-[387px] flex-col bg-paper px-8 pb-4 pt-[52px] text-ink" data-footer="catalogue">
        <div className="grid gap-x-20 gap-y-10 md:grid-cols-2 xl:grid-cols-[minmax(0,549px)_repeat(4,minmax(0,235px))]">
          <div id="newsletter" className="max-w-[549px]">
            <h2 className={h}>{t("First access to every drop")}</h2>
            <p className="mb-6 mt-5 max-w-[394px] text-xs leading-4">{blurb}</p>
            <SubscribeForm idPrefix="nl" inline />
          </div>
          <div>
            <h2 className={h}>{t("footer.help")}</h2>
            <ul className={ul}>
              <li><Link className={a} href="/help">{t("footer.help")}</Link></li>
              <li><Link className={a} href="/payment-options">{t("footer.payment")}</Link></li>
              <li><Link className={a} href="/gift-cards">{t("nav.giftCards")}</Link></li>
              <li><Link className={a} href="/elixir-points">Elixir Points</Link></li>
              <li><Link className={a} href="/gift-cards/balance">{t("footer.balance")}</Link></li>
              <li><Link className={a} href="/track-order">{t("Track your order")}</Link></li>
            </ul>
          </div>
          <div>
            <h2 className={h}>{t("nav.shop")}</h2>
            <ul className={ul}>
              {categories.map((c) => <li key={c.slug}><Link className={a} href={`/categories/${c.slug}`}>{c.name}</Link></li>)}
              <li><Link className={a} href="/new">{t("nav.new")}</Link></li>
              <li><Link className={a} href="/shop">{t("nav.allMerch")}</Link></li>
            </ul>
          </div>
          <div>
            <h2 className={h}>{t("nav.franchises")}</h2>
            <ul className={ul}>
              {franchises.map((f) => <li key={f.slug}><Link className={a} href={`/franchises/${f.slug}`}>{f.name}</Link></li>)}
              {franchises.filter((f) => f.siteUrl).map((f) => <li key={`site-${f.slug}`}><a className={a} href={outbound(f.siteUrl!, "footer")} rel="noopener">{t("footer.site", { name: f.name })}</a></li>)}
            </ul>
          </div>
          <div>
            <h2 className={h}>{t("Select your region")}</h2>
            <div className="mt-5 flex flex-col items-start gap-4 text-xs"><RegionSwitcher /><LanguageSwitcher /><PaymentBadges className="" methods={pay} /></div>
          </div>
        </div>
        <nav aria-label="Legal" className="mt-auto pt-10">
          <ul className="flex flex-wrap gap-x-6 gap-y-1 text-xs leading-4 tracking-[0.36px] text-[rgba(87,87,87,0.8)]">
            {LEGAL_PAGES.map((l) => <li key={l.href}><Link className="hover:underline" href={l.href}>{legalLabel(l)}</Link></li>)}
            <li><CookieSettingsLink className="hover:underline">{t("legal.cookies")}</CookieSettingsLink></li>
            <li>© {new Date().getFullYear()} {store.legalName}</li>
          </ul>
        </nav>
      </footer>
    );
  }
  if (theme.footer === "compact") {
    return (
      <footer className="theme-dark border-t border-ink/15" data-footer="compact">
        <div className="flex flex-col gap-5 px-(--gutter) py-8 text-sm text-ink/70 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="/" className="display text-lg text-ink">{store.name}</Link>
            <span>© {new Date().getFullYear()} {store.legalName}.{original ? ` ${t("footer.rights")}` : ""}</span>
          </div>
          <nav aria-label="Legal"><ul className="flex flex-wrap gap-x-6 gap-y-2 font-semibold text-ink/80">
            <li><Link className={lnk} href="/help">{t("footer.help")}</Link></li>
            <li><Link className={lnk} href="/payment-options">{t("footer.payment")}</Link></li>
            <li><Link className={lnk} href="/track-order">{t("Track your order")}</Link></li>
            {LEGAL_PAGES.map((l) => <li key={l.href}><Link className={lnk} href={l.href}>{legalLabel(l)}</Link></li>)}
            <li><CookieSettingsLink className={lnk}>{t("legal.cookies")}</CookieSettingsLink></li>
          </ul></nav>
        </div>
        <div className="flex flex-col items-center gap-5 px-(--gutter) pb-8"><PaymentBadges className="" methods={pay} centered /><RegionSwitcher /><LanguageSwitcher /></div>
      </footer>
    );
  }
  return (
    <footer className="theme-dark border-t border-ink/15">
      <div className="px-(--gutter) pb-10 pt-14">
        <div className="flex w-[min(34rem,100%)] flex-col items-center gap-3">
          {store.logoUrl ? <Image src={store.logoUrl} alt={store.legalName} width={store.logoWidth} height={store.logoHeight} unoptimized className={store.logoWidth / store.logoHeight < 2.2 ? "h-auto w-32" : "h-auto w-full"} /> : <span className="display text-4xl">{store.name}</span>}
          {store.logoLabel ? (
            <span className="flex w-full items-center gap-4 text-bolt">
              <span className="h-px flex-1 bg-bolt/50" />
              <span className="logo-shop pl-[0.6em] text-[clamp(0.9rem,2.6vw,1.4rem)] tracking-[0.6em]">{store.logoLabel}</span>
              <span className="h-px flex-1 bg-bolt/50" />
            </span>
          ) : null}
        </div>
        <div className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
          <p className="serif max-w-sm text-lg leading-relaxed text-ink/80">{store.description}</p>
          <div>
            <h2 className="font-bold">{t("nav.franchises")}</h2>
            <ul className={col}>
              {franchises.map((f) => <li key={f.slug}><Link className={lnk} href={`/franchises/${f.slug}`}>{f.name}</Link></li>)}
              <li><Link className={lnk} href="/franchises">{t("nav.allFranchises")}</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="font-bold">{t("nav.shop")}</h2>
            <ul className={col}>
              {categories.map((c) => <li key={c.slug}><Link className={lnk} href={`/categories/${c.slug}`}>{c.name}</Link></li>)}
              <li><Link className={lnk} href="/new">{t("nav.new")}</Link></li>
              <li><Link className={lnk} href="/gifts">{t("nav.gifts")}</Link></li>
              <li><Link className={lnk} href="/gift-cards">{t("nav.giftCards")}</Link></li>
              <li><Link className={lnk} href="/elixir-points">Elixir Points</Link></li>
              <li><Link className={lnk} href="/gift-cards/balance">{t("footer.balance")}</Link></li>
              <li><Link className={lnk} href="/track-order">{t("Track your order")}</Link></li>
              <li><Link className={lnk} href="/help">{t("footer.help")}</Link></li>
              <li><Link className={lnk} href="/payment-options">{t("footer.payment")}</Link></li>
              <li><Link className={lnk} href="/shop">{t("nav.allMerch")}</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="font-bold">{t("nav.universes")}</h2>
            <ul className={col}>
              {franchises.filter((f) => f.siteUrl).map((f) => (
                <li key={f.slug}><a className={lnk} href={outbound(f.siteUrl!, "footer")} rel="noopener">{t("footer.site", { name: f.name })}</a></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-14 flex flex-col gap-5 border-t border-ink/15 pt-6 text-sm text-ink/60 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} {store.legalName}.{original ? ` ${t("footer.rights")}` : ""}</p>
          <nav aria-label="Legal">
            <ul className="flex flex-wrap gap-x-7 gap-y-2 font-semibold text-ink/75">
              {LEGAL_PAGES.map((l) => <li key={l.href}><Link className={lnk} href={l.href}>{legalLabel(l)}</Link></li>)}
              <li><CookieSettingsLink className={lnk}>{t("legal.cookies")}</CookieSettingsLink></li>
            </ul>
          </nav>
        </div>
        <div className="mt-8 flex flex-col items-center gap-5"><PaymentBadges className="" methods={pay} centered /><RegionSwitcher /><LanguageSwitcher /></div>
      </div>
    </footer>
  );
}
