"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import Link from "@/components/LocaleLink";
import { Price, useCurrency } from "@/components/Currency";
import { useLocale, useT } from "@/components/LocaleProvider";
import { LOCALE_INFO, localePath, splitLocale } from "@/lib/i18n/config";
import { usePathname } from "next/navigation";

type L = { label: string; href: string };
export type MaisonProduct = { slug: string; name: string; image: string; pricePence: number; tag: string };
export type MaisonData = {
  name: string; logo: { src: string; width: number; height: number };
  shopLinks: L[]; types: L[]; extra: L[]; discover: L[];
  newItems: MaisonProduct[]; bestItems: MaisonProduct[]; bestHref: string;
  editorial: { title: string; link: string; href: string; image: string }[];
  campaign: { title: string; text: string; label: string; href: string; image: string };
  careTitle: string; care: { title: string; items: { label: string; href: string; icon: string }[] }[];
  mobileShop: L[]; mobileDiscover: L[];
};

const eyebrow = "text-[11px] uppercase tracking-[0.25em] font-medium text-(--store-accent2)";
const serifLink = "serif text-lg text-ink transition-colors duration-300 hover:text-bolt text-left";
const unopt = (u: string) => u.startsWith("https://") || u.endsWith(".svg");

/** Line icons for the Customer Care drawer. */
function Icon({ name }: { name: string }) {
  const d: Record<string, string> = {
    package: "M16.5 9.4 7.5 4.2M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4a2 2 0 0 0 1-1.7zM3.3 7 12 12l8.7-5M12 22V12",
    mail: "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 7l-10 6L2 7",
    help: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01",
    truck: "M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.7a1 1 0 0 0-.2-.6l-3.4-4.3a1 1 0 0 0-.8-.4H14M17 18a2 2 0 1 0 4 0 2 2 0 0 0-4 0zM3 18a2 2 0 1 0 4 0 2 2 0 0 0-4 0z",
    leaf: "M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10zM2 21c0-3 1.9-5.4 5.1-6.6C9.4 13.5 12 13 12 13",
    pin: "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0zM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
    video: "M22 8l-6 4 6 4V8zM14 6H4a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2z",
    user: "M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
    list: "M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 3h6v4H9zM9 12h6M9 16h6",
    sparkles: "M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2zM19 3v4M21 5h-4",
  };
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0 text-white/40 transition-colors group-hover:text-bolt"><path d={d[name] ?? d.sparkles} /></svg>;
}

const Burger = ({ size = 22 }: { size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden><path d="M4 6h16M4 12h16M4 18h16" /></svg>;
const Close = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>;

function useLock(open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", key);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", key); document.body.style.overflow = prev; };
  }, [open, close]);
}

/** The pills at the foot of the Customer Care drawer: language and currency. */
function Pills() {
  const { locale, enabled } = useLocale();
  const { base, options, code, setCode } = useCurrency();
  const pathname = usePathname() || "/";
  const plain = splitLocale(pathname).path;
  const pill = "flex overflow-hidden rounded-full border border-white/20";
  const on = "bg-white px-3 py-1 text-[11px] uppercase tracking-[0.25em] text-neutral-950";
  const off = "px-3 py-1 text-[11px] uppercase tracking-[0.25em] text-white/60 hover:text-white";
  const codes = [base, ...options.map((o) => o.code)];
  const sym = (c: string) => { try { return new Intl.NumberFormat("en", { style: "currency", currency: c, currencyDisplay: "narrowSymbol" }).format(0).replace(/[\d.,\s]/g, "") || c; } catch { return c; } };
  return (
    <div className="mb-5 flex items-center justify-between">
      {enabled.length > 1 ? (
        <div className="flex items-center gap-2">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-white/40" aria-hidden><circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20" /></svg>
          <div className={pill}>{enabled.map((l) => (
            <a key={l} href={localePath(plain, l)} lang={LOCALE_INFO[l].html} onClick={(e) => { if (l !== locale) { e.preventDefault(); window.location.assign(localePath(plain, l) + window.location.search + window.location.hash); } }} className={l === locale ? on : off}>{l.toUpperCase()}</a>
          ))}</div>
        </div>
      ) : <span />}
      {codes.length > 1 && <div className={pill}>{codes.map((c) => <button key={c} type="button" onClick={() => setCode(c)} className={c === code ? on : off}>{sym(c)}</button>)}</div>}
    </div>
  );
}

const Social = () => (
  <div className="flex items-center gap-4">
    {[
      ["Instagram", "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM16 11.4a4 4 0 1 1-7.9 1.2 4 4 0 0 1 7.9-1.2zM17.5 6.5h.01"],
      ["Facebook", "M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"],
      ["Twitter", "M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"],
    ].map(([label, d]) => (
      <span key={label} role="img" aria-label={label} className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-white/60"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg></span>
    ))}
  </div>
);

/** The Menu button (left of the header), the dark Customer Care drawer it opens, and the small floating button with the light shop menu on phones. */
export function MaisonMenuButton({ data }: { data: MaisonData }) {
  const { t } = useT();
  const [care, setCare] = useState(false);
  const [mob, setMob] = useState(false);
  const pathname = usePathname();
  useEffect(() => { setCare(false); setMob(false); }, [pathname]);
  useLock(care, () => setCare(false)); useLock(mob, () => setMob(false));
  const logo = data.logo.src ? <Image src={data.logo.src} alt={data.name} width={data.logo.width} height={data.logo.height} unoptimized className="h-7 w-auto object-contain" /> : <span className="display text-xl">{data.name}</span>;
  return (
    <>
      <button type="button" onClick={() => setCare(true)} aria-label={t("Open customer care menu")} className="group flex items-center gap-2 text-ink transition-colors duration-300 hover:text-bolt">
        <Burger />
        <span className="hidden text-[12px] font-light uppercase tracking-[0.25em] sm:inline">{t("menu")}</span>
      </button>

      {care && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setCare(false)} />
          <div role="dialog" aria-modal="true" aria-label={data.careTitle} className="maison-slide absolute bottom-0 left-0 top-0 flex w-full max-w-sm flex-col bg-neutral-950 text-white">
            <div className="flex h-20 shrink-0 items-center justify-between border-b border-white/10 px-6">
              <span className="serif text-xl tracking-wide">{data.careTitle}</span>
              <button type="button" onClick={() => setCare(false)} aria-label={t("Close")} className="p-1 text-white/60 hover:text-white"><Close /></button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-8">
              {data.care.map((g) => (
                <section key={g.title} className="mb-8">
                  <h4 className="mb-4 text-[10px] uppercase tracking-[0.25em] font-medium text-bolt/80">{g.title}</h4>
                  <ul className="space-y-1">{g.items.map((it) => (
                    <li key={it.label}><Link href={it.href as never} className="group flex w-full items-center gap-3 py-2.5 text-left text-sm text-white/80 transition-colors hover:text-bolt"><Icon name={it.icon} />{it.label}</Link></li>
                  ))}</ul>
                </section>
              ))}
            </div>
            <div className="shrink-0 border-t border-white/10 px-6 py-5"><Pills /><Social /></div>
          </div>
        </div>
      )}

      <button type="button" onClick={() => setMob(true)} aria-label={t("Open menu")} className="fixed bottom-20 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-(--store-dark) text-white shadow-lg lg:hidden"><Burger size={20} /></button>
      {mob && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMob(false)} />
          <div className="maison-slide absolute bottom-0 left-0 top-0 flex w-[85%] max-w-sm flex-col bg-paper text-ink">
            <div className="flex h-20 items-center justify-between border-b border-ink/10 px-6">{logo}<button type="button" onClick={() => setMob(false)} aria-label={t("Close")} className="p-1"><Close /></button></div>
            <div className="flex-1 overflow-y-auto px-6 py-8">
              <h4 className={`${eyebrow} mb-4`}>{t("nav.shop")}</h4>
              <ul className="mb-8 space-y-3">{data.mobileShop.map((l) => <li key={l.label}><Link href={l.href as never} className="serif text-lg">{l.label}</Link></li>)}</ul>
              <h4 className={`${eyebrow} mb-4`}>{t("Discover")}</h4>
              <ul className="space-y-3">{data.mobileDiscover.map((l) => <li key={l.label}><Link href={l.href as never} className="serif text-lg">{l.label}</Link></li>)}</ul>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function ProductRow({ p }: { p: MaisonProduct }) {
  return (
    <Link href={`/products/${p.slug}`} className="group flex w-full items-center gap-4 text-left">
      <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-paper-2"><Image src={p.image} alt={p.name} fill sizes="64px" unoptimized={unopt(p.image) || p.image.startsWith("/art/")} className="object-cover transition-transform duration-700 group-hover:scale-105" /></div>
      <div className="min-w-0">
        <span className="mb-1 block text-[9px] uppercase tracking-[0.25em] text-bolt">{p.tag}</span>
        <p className="serif truncate text-base transition-colors duration-300 group-hover:text-bolt">{p.name}</p>
        <p className="mt-0.5 text-[12px] font-light text-ink/50"><Price pence={p.pricePence} /></p>
      </div>
    </Link>
  );
}

/** The row under the logo: Shop and Discover open full-width mega menus on hover (as in the Miss Petty template), then the direct links. */
export function MaisonNav({ data }: { data: MaisonData }) {
  const { t } = useT();
  const [active, setActive] = useState<"shop" | "discover" | null>(null);
  const [shown, setShown] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pathname = usePathname();
  useEffect(() => setActive(null), [pathname]);
  useEffect(() => {
    if (!active) { setShown(false); return; }
    const f = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(f);
  }, [active]);
  const enter = (k: "shop" | "discover") => { if (timer.current) clearTimeout(timer.current); setActive(k); };
  const leave = () => { timer.current = setTimeout(() => setActive(null), 150); };
  const item = (k: "shop" | "discover", label: string, href: string) => (
    <div key={k} onMouseEnter={() => enter(k)} onFocus={() => enter(k)} className="relative">
      <Link href={href as never} className={`py-2 text-[13px] font-light uppercase tracking-[0.25em] transition-colors duration-300 ${active === k ? "text-bolt" : "text-ink hover:text-bolt"}`}>{label}</Link>
      <span aria-hidden className={`absolute -bottom-0.5 left-0 h-px bg-bolt transition-all duration-500 ${active === k ? "w-full" : "w-0"}`} />
    </div>
  );
  return (
    <div onMouseLeave={leave} onKeyDown={(e) => { if (e.key === "Escape") setActive(null); }}>
      <nav aria-label="Primary" className="hidden h-12 items-center justify-center gap-10 border-t border-ink/10 lg:flex">
        {item("shop", t("nav.shop"), "/shop")}
        {item("discover", t("Discover"), data.discover[0]?.href ?? "/")}
        {data.extra.map((l) => <Link key={l.label} href={l.href as never} onMouseEnter={() => setActive(null)} className="py-2 text-[13px] font-light uppercase tracking-[0.25em] text-ink transition-colors duration-300 hover:text-bolt">{l.label}</Link>)}
      </nav>
      {active && (
        <div className={`absolute left-0 right-0 top-full hidden overflow-hidden transition-all duration-500 lg:block ${shown ? "max-h-[640px] opacity-100" : "max-h-0 opacity-0"}`}>
          <div className="border-t border-ink/10 bg-paper shadow-[0_20px_60px_-20px_rgba(26,20,16,0.15)]">
            <div className="mx-auto max-w-[1600px] px-(--gutter) py-10 lg:py-12">
              {active === "shop" ? (
                <div className="grid grid-cols-12 gap-8 lg:gap-12">
                  <div className="col-span-12 grid grid-cols-2 gap-8 lg:col-span-4">
                    <div><h4 className={`${eyebrow} mb-5`}>{t("nav.shop")}</h4><ul className="space-y-3.5">{data.shopLinks.map((l) => <li key={l.label}><Link href={l.href as never} className={serifLink}>{l.label}</Link></li>)}</ul></div>
                    <div><h4 className={`${eyebrow} mb-5`}>{t("By Type")}</h4><ul className="space-y-3.5">{data.types.map((l) => <li key={l.label}><Link href={l.href as never} className={serifLink}>{l.label}</Link></li>)}</ul></div>
                  </div>
                  <div className="col-span-12 grid grid-cols-2 gap-6 lg:col-span-5 lg:gap-8">
                    {[{ title: t("New arrivals"), items: data.newItems, href: "/new" }, { title: t("Best sellers"), items: data.bestItems, href: data.bestHref }].map((sec) => (
                      <div key={sec.title}>
                        <div className="mb-5 flex items-center justify-between"><h4 className={eyebrow}>{sec.title}</h4><Link href={sec.href as never} className="text-[10px] uppercase tracking-[0.25em] text-ink/50 hover:text-bolt">{t("View all")}</Link></div>
                        <div className="space-y-4">{sec.items.map((p) => <ProductRow key={p.slug} p={p} />)}</div>
                      </div>
                    ))}
                  </div>
                  {data.campaign.title && (
                    <div className="col-span-12 lg:col-span-3">
                      <Link href={data.campaign.href as never} className="group relative block h-full min-h-[360px] overflow-hidden rounded-2xl">
                        {data.campaign.image && <Image src={data.campaign.image} alt={data.campaign.title} fill sizes="25vw" unoptimized={unopt(data.campaign.image)} className="object-cover transition-transform duration-[1200ms] group-hover:scale-105" />}
                        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                        <div className="absolute inset-x-0 bottom-0 p-6 text-left text-white">
                          <h3 className="serif mb-2 text-2xl leading-tight">{data.campaign.title}</h3>
                          <p className="mb-4 line-clamp-2 text-[12px] font-light leading-relaxed text-white/80">{data.campaign.text}</p>
                          <span className="border-b border-white/60 pb-1 text-[10px] uppercase tracking-[0.25em] group-hover:border-bolt">{data.campaign.label}</span>
                        </div>
                      </Link>
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-12 gap-8 lg:gap-12">
                  <div className="col-span-12 lg:col-span-3"><h4 className={`${eyebrow} mb-5`}>{t("Discover")}</h4><ul className="space-y-3.5">{data.discover.map((l) => <li key={l.label}><Link href={l.href as never} className={serifLink}>{l.label}</Link></li>)}</ul></div>
                  <div className="col-span-12 grid grid-cols-3 gap-6 lg:col-span-9">
                    {data.editorial.map((ed) => (
                      <Link key={ed.title} href={ed.href as never} className="group relative block aspect-[3/4] overflow-hidden rounded-2xl">
                        {ed.image && <Image src={ed.image} alt={ed.title} fill sizes="25vw" unoptimized={unopt(ed.image)} className="object-cover transition-transform duration-[1200ms] group-hover:scale-105" />}
                        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                        <div className="absolute inset-x-0 bottom-0 p-5 text-left text-white"><h3 className="serif mb-1.5 text-xl leading-tight">{ed.title}</h3><span className="text-[10px] uppercase tracking-[0.25em] text-white/80 group-hover:text-bolt">{ed.link}</span></div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
