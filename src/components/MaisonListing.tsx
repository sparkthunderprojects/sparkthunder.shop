"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "@/components/LocaleLink";
import { Price } from "@/components/Currency";
import { useCart } from "@/components/CartProvider";
import { HeartButton } from "@/components/HeartButton";
import { useShopUi } from "@/components/ShopUi";
import { useT } from "@/components/LocaleProvider";
import { toQuick, productImagePath, isPlaceholderArt } from "@/lib/card";
import type { Product } from "@/lib/types";

const unopt = (u: string) => u.startsWith("https://") || u.endsWith(".svg") || isPlaceholderArt(u);
const eyebrow = "text-[10px] uppercase tracking-[0.25em] text-ink/50";
const detail = (p: Product, key: string) => p.details.find((d) => d.startsWith(key + ":"))?.slice(key.length + 1).trim() ?? "";
const typeOf = (p: Product) => p.shortDescription.split("·")[0].trim();
const isLimited = (p: Product) => (p.tags ?? []).includes("limited-edition");

/** One product card, as in the Miss Petty template: soft square image with a second image on hover, badges, favourite / compare / quick view, shade dots and a pill "Add to cart". */
export function MaisonCard({ product: p, category, index = 0, variant = "grid", priority = false }: { product: Product; category: string; index?: number; variant?: "grid" | "list"; priority?: boolean }) {
  const { t } = useT();
  const { add } = useCart();
  const { openQuick, inCompare, toggleCompare } = useShopUi();
  const quick = useMemo(() => toQuick(p, ""), [p]);
  const shades = (p.variants ?? []).map((v) => v.name);
  const [shade, setShade] = useState(0);
  const [hover, setHover] = useState(false);
  const [added, setAdded] = useState(false);
  const first = productImagePath(p), second = p.images[1] ?? first;
  const compared = inCompare(p.slug);
  const canBuy = p.inStock;
  const buy = () => {
    const v = shades[shade];
    add(v ? { slug: `${p.slug}::${v}`, name: `${p.name} - ${v}`, pricePence: p.pricePence, image: first, href: `/products/${p.slug}`, variant: v } : { slug: p.slug, name: p.name, pricePence: p.pricePence, image: first, href: `/products/${p.slug}` }, 1);
    setAdded(true); setTimeout(() => setAdded(false), 1500);
  };
  const dots = (n: number, size = "h-3.5 w-3.5") => (
    <div className="mb-3 flex items-center gap-1.5">
      {shades.slice(0, n).map((s, i) => (
        <button key={s} type="button" title={s} aria-label={t("Shade {name}", { name: s })} onClick={() => setShade(i)} className={`${size} rounded-full border transition-all duration-300 ${shade === i ? "ring-1 ring-ink/40 ring-offset-1 ring-offset-paper border-transparent" : "border-ink/20 hover:scale-110"}`} style={{ background: p.swatches?.[s] ?? "#999" }} />
      ))}
      {shades.length > n && <span className="ml-1 text-[10px] text-ink/50">+{shades.length - n}</span>}
    </div>
  );
  const pill = "flex w-full items-center justify-center gap-2 rounded-full bg-paper-2 py-2.5 text-xs font-medium transition-colors duration-300 hover:bg-ink/10 disabled:cursor-not-allowed disabled:opacity-40";
  const label = added ? t("Added to cart") : canBuy ? <><span aria-hidden>＋</span> {t("Add to cart")}</> : t("Sold out");

  if (variant === "list") {
    return (
      <article className="group flex gap-6 rounded-2xl border border-ink/10 bg-white p-4">
        <Link href={`/products/${p.slug}`} className="relative block h-40 w-40 shrink-0 overflow-hidden rounded-xl bg-paper-2"><Image src={first} alt={p.name} fill sizes="160px" unoptimized={unopt(first)} className="object-cover transition-transform duration-700 group-hover:scale-105" /></Link>
        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            <p className={`${eyebrow} mb-1`}>{category}</p>
            <h3 className="serif mb-1 text-lg leading-tight"><Link href={`/products/${p.slug}`}>{p.name}</Link></h3>
            <p className="mb-2 text-xs font-light text-ink/50">{shades[shade] ? `${shades[shade]} · ` : ""}{detail(p, "Finish")}</p>
            {dots(6, "h-3.5 w-3.5")}
          </div>
          <div className="flex items-center justify-between"><p className="serif text-lg"><Price pence={p.pricePence} /></p><button type="button" onClick={buy} disabled={!canBuy} className="flex items-center gap-2 rounded-full bg-paper-2 px-6 py-2.5 text-xs font-medium hover:bg-ink/10 disabled:opacity-40">{label}</button></div>
        </div>
      </article>
    );
  }

  const round = "flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-ink/70 backdrop-blur-sm transition-all duration-300 hover:bg-white";
  return (
    <article className="group maison-up" style={{ animationDelay: `${Math.min(index * 60, 600)}ms` }} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <div className="relative mb-4 aspect-square overflow-hidden rounded-2xl bg-paper-2">
        <Link href={`/products/${p.slug}`} aria-label={p.name} className="absolute inset-0">
          <Image src={first} alt={p.name} fill priority={priority} sizes="(min-width:1280px) 25vw, (min-width:640px) 50vw, 100vw" unoptimized={unopt(first)} className={`object-cover transition-all duration-700 ${hover ? "scale-105 opacity-0" : "opacity-100"}`} />
          <Image src={second} alt="" fill sizes="(min-width:1280px) 25vw, (min-width:640px) 50vw, 100vw" unoptimized={unopt(second)} className={`object-cover transition-all duration-700 ${hover ? "scale-105 opacity-100" : "opacity-0"}`} />
        </Link>
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1.5">
          {p.isNew && <span className="rounded-full bg-white/90 px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.2em] text-ink/80 backdrop-blur-sm">{t("New")}</span>}
          {(p.bestSeller || p.isFeatured) && <span className="rounded-full bg-white/90 px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.2em] text-bolt backdrop-blur-sm">{t("Bestseller")}</span>}
          {isLimited(p) && <span className="rounded-full bg-white/90 px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.2em] text-(--store-accent2) backdrop-blur-sm">{t("Limited")}</span>}
        </div>
        <div className={`absolute right-3 top-3 flex flex-col gap-2 transition-opacity duration-300 ${hover ? "opacity-100" : "opacity-0 focus-within:opacity-100"}`}>
          <HeartButton slug={p.slug} name={p.name} className={`!h-8 !w-8 !rounded-full !border-0 !bg-white/90 ${round}`} />
          <button type="button" onClick={() => toggleCompare({ slug: p.slug, name: p.name, image: first })} aria-pressed={compared} aria-label={t("Compare {name}", { name: p.name })} className={`${round} ${compared ? "!text-(--store-accent2)" : ""}`}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5" /></svg>
          </button>
        </div>
        <button type="button" onClick={() => openQuick(quick)} aria-label={t("Quick view {name}", { name: p.name })} className={`absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink/80 backdrop-blur-sm transition-all duration-500 ${hover ? "scale-100 opacity-100" : "scale-75 opacity-0 focus:scale-100 focus:opacity-100"}`}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
        </button>
      </div>
      <div>
        <p className={`${eyebrow} mb-1.5`}>{category}</p>
        <h3 className="mb-1 text-sm font-medium leading-tight transition-colors duration-300 group-hover:text-bolt"><Link href={`/products/${p.slug}`}>{p.name}</Link></h3>
        {dots(5)}
        <p className="mb-3 text-sm font-medium"><Price pence={p.pricePence} /></p>
        <button type="button" onClick={buy} disabled={!canBuy} className={`${pill} ${added ? "!text-green-700" : ""}`}>{label}</button>
      </div>
    </article>
  );
}

type Filters = { categories: string[]; types: string[]; finishes: string[]; skinTones: string[]; ingredients: string[]; price: [number, number]; inStock: boolean; flags: ("new" | "best" | "limited")[] };
const sort = { featured: "Default sorting", newest: "Newest", "price-asc": "Price: Low to High", "price-desc": "Price: High to Low" } as const;
type Sort = keyof typeof sort;
const unique = (a: string[]) => [...new Set(a.filter(Boolean))];

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="border-b border-white/10 pb-5">
      <button type="button" onClick={() => setOpen(!open)} className="mb-3 flex w-full items-center justify-between"><span className="text-[11px] font-medium uppercase tracking-[0.25em] text-bolt">{title}</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={`text-white/40 transition-transform duration-300 ${open ? "" : "-rotate-90"}`} aria-hidden><path d="M6 9l6 6 6-6" /></svg></button>
      <div className={`space-y-2.5 overflow-hidden transition-all duration-300 ${open ? "max-h-96 opacity-100" : "max-h-0 opacity-0"}`}>{children}</div>
    </div>
  );
}
function Check({ label, on, onChange }: { label: string; on: boolean; onChange: () => void }) {
  return (
    <button type="button" onClick={onChange} aria-pressed={on} className="group flex w-full items-center gap-3 text-left">
      <span className={`flex h-4 w-4 shrink-0 items-center justify-center border transition-all duration-300 ${on ? "border-bolt bg-bolt" : "border-white/20 group-hover:border-white/40"}`}>{on && <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" aria-hidden><path d="M5 12l5 5L20 7" /></svg>}</span>
      <span className={`text-sm font-light transition-colors ${on ? "text-white" : "text-white/50 group-hover:text-white/80"}`}>{label}</span>
    </button>
  );
}

/** The Miss Petty shop page: title bar, sticky toolbar (count, grid/list, sort, per page, Filter), four-up grid, Load more and the dark Filters drawer. */
export function MaisonListing({ products, categoryNames, title, crumbs, initialFlag }: { products: Product[]; categoryNames: Record<string, string>; title: string; crumbs: { label: string; href?: string }[]; initialFlag?: "new" | "best" | "limited" }) {
  const { t } = useT();
  const maxPrice = Math.max(100, ...products.map((p) => Math.ceil(p.pricePence / 100)));
  const [f, setF] = useState<Filters>({ categories: [], types: [], finishes: [], skinTones: [], ingredients: [], price: [0, maxPrice], inStock: false, flags: initialFlag ? [initialFlag] : [] });
  const [order, setOrder] = useState<Sort>("featured");
  const [sortOpen, setSortOpen] = useState(false), [ppOpen, setPpOpen] = useState(false), [drawer, setDrawer] = useState(false);
  const [perPage, setPerPage] = useState(12), [shown, setShown] = useState(12), [view, setView] = useState<"grid" | "list">("grid");
  const close = useCallback(() => setDrawer(false), []);
  useEffect(() => setShown(perPage), [f, order, perPage]);
  // /shop?filter=best (or limited / new) opens with that collection ticked, as the menu links do.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("filter");
    if (q === "best" || q === "limited" || q === "new") setF((p) => ({ ...p, flags: [q] }));
  }, []);
  useEffect(() => {
    if (!drawer) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", key); const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", key); document.body.style.overflow = prev; };
  }, [drawer, close]);

  const all = useMemo(() => ({
    types: unique(products.map(typeOf)), finishes: unique(products.map((p) => detail(p, "Finish"))), tones: unique(products.map((p) => detail(p, "Skin tone"))),
    ingredients: unique(products.flatMap((p) => detail(p, "Key ingredients").split(",").map((s) => s.trim()))),
  }), [products]);
  const list = useMemo(() => {
    const arr = products.filter((p) => {
      if (f.categories.length && !f.categories.includes(p.categorySlug)) return false;
      if (f.types.length && !f.types.includes(typeOf(p))) return false;
      if (f.finishes.length && !f.finishes.includes(detail(p, "Finish"))) return false;
      if (f.skinTones.length && !f.skinTones.includes(detail(p, "Skin tone"))) return false;
      if (f.ingredients.length && !f.ingredients.some((i) => detail(p, "Key ingredients").split(",").map((s) => s.trim()).includes(i))) return false;
      if (p.pricePence / 100 < f.price[0] || p.pricePence / 100 > f.price[1]) return false;
      if (f.inStock && !p.inStock) return false;
      if (f.flags.includes("new") && !p.isNew) return false;
      if (f.flags.includes("best") && !(p.bestSeller || p.isFeatured)) return false;
      if (f.flags.includes("limited") && !isLimited(p)) return false;
      return true;
    });
    return arr.sort((a, b) => order === "price-asc" ? a.pricePence - b.pricePence : order === "price-desc" ? b.pricePence - a.pricePence : order === "newest" ? Number(b.isNew) - Number(a.isNew) || b.createdAt.localeCompare(a.createdAt) : Number(b.isFeatured || !!b.bestSeller) - Number(a.isFeatured || !!a.bestSeller));
  }, [products, f, order]);

  const toggle = <K extends "categories" | "types" | "finishes" | "skinTones" | "ingredients" | "flags">(k: K, v: Filters[K][number]) => setF((p) => ({ ...p, [k]: (p[k] as unknown[]).includes(v) ? (p[k] as unknown[]).filter((x) => x !== v) : [...(p[k] as unknown[]), v] }) as Filters);
  const active = f.categories.length + f.types.length + f.finishes.length + f.skinTones.length + f.ingredients.length + f.flags.length + (f.inStock ? 1 : 0) + (f.price[0] > 0 || f.price[1] < maxPrice ? 1 : 0);
  const reset = () => setF({ categories: [], types: [], finishes: [], skinTones: [], ingredients: [], price: [0, maxPrice], inStock: false, flags: [] });
  const visible = list.slice(0, shown);
  const box = "flex items-center gap-1.5 rounded-md border border-ink/15 bg-white/50 px-3 py-2 text-xs transition-colors hover:text-ink";
  const menu = "absolute right-0 top-full z-20 mt-2 origin-top-right rounded-md border border-ink/10 bg-white shadow-lg";

  return (
    <div className="-mx-(--gutter) -mb-24 min-h-screen bg-paper pb-24" data-maison-listing>
      <div className="px-4 pb-6 pt-8 sm:px-8 lg:px-12 xl:px-16">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <h1 className="serif text-3xl tracking-tight lg:text-4xl">{title}</h1>
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-ink/50">
            {crumbs.map((c, i) => <span key={i} className="flex items-center gap-1.5">{i > 0 && <span aria-hidden>›</span>}{c.href ? <Link href={c.href as never} className="hover:text-ink">{c.label}</Link> : <span className="text-ink/80">{c.label}</span>}</span>)}
          </nav>
        </div>
      </div>

      <div className="sticky top-[8.75rem] z-30 border-y border-ink/10 bg-paper/95 backdrop-blur-md lg:top-[10rem]">
        <div className="flex h-14 items-center justify-between gap-4 px-4 sm:px-8 lg:px-12 xl:px-16">
          <div className="flex items-center gap-4">
            <span className="hidden text-xs font-light text-ink/60 sm:inline">{t("Showing 1–{n} of {total} results", { n: Math.min(shown, list.length), total: list.length })}</span>
            <div className="flex items-center gap-1 rounded-md border border-ink/15 p-0.5">
              {(["grid", "list"] as const).map((v) => <button key={v} type="button" onClick={() => setView(v)} aria-label={v === "grid" ? t("Grid view") : t("List view")} aria-pressed={view === v} className={`rounded p-1.5 transition-colors ${view === v ? "bg-(--store-dark) text-white" : "text-ink/50 hover:text-ink"}`}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>{v === "grid" ? <><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /></> : <><rect x="3" y="4" width="18" height="6" rx="1" /><rect x="3" y="14" width="18" height="6" rx="1" /></>}</svg>
              </button>)}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <button type="button" onClick={() => { setSortOpen(!sortOpen); setPpOpen(false); }} className={box}>{t(sort[order])}<span aria-hidden className={`transition-transform ${sortOpen ? "rotate-180" : ""}`}>▾</span></button>
              {sortOpen && <><div className="fixed inset-0 z-10" onClick={() => setSortOpen(false)} /><div className={`${menu} w-52`}>{(Object.keys(sort) as Sort[]).map((k) => <button key={k} type="button" onClick={() => { setOrder(k); setSortOpen(false); }} className={`block w-full px-4 py-2.5 text-left text-xs font-light ${order === k ? "bg-paper-2 text-bolt" : "hover:bg-paper-2"}`}>{t(sort[k])}</button>)}</div></>}
            </div>
            <div className="relative hidden sm:block">
              <button type="button" onClick={() => { setPpOpen(!ppOpen); setSortOpen(false); }} className={box}>{perPage}<span aria-hidden className={`transition-transform ${ppOpen ? "rotate-180" : ""}`}>▾</span></button>
              {ppOpen && <><div className="fixed inset-0 z-10" onClick={() => setPpOpen(false)} /><div className={`${menu} w-20`}>{[12, 24, 36].map((n) => <button key={n} type="button" onClick={() => { setPerPage(n); setPpOpen(false); }} className={`block w-full px-4 py-2.5 text-left text-xs font-light ${perPage === n ? "bg-paper-2 text-bolt" : "hover:bg-paper-2"}`}>{n}</button>)}</div></>}
            </div>
            <button type="button" onClick={() => setDrawer(true)} className="flex items-center gap-2 rounded-md border border-ink/30 bg-white/50 px-4 py-2 text-xs transition-colors hover:bg-white">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4" /></svg>{t("Filter")}
              {active > 0 && <span className="flex h-4 w-4 items-center justify-center rounded-full bg-bolt text-[9px] font-medium text-white">{active}</span>}
            </button>
          </div>
        </div>
      </div>

      <div className="px-4 py-10 sm:px-8 lg:px-12 lg:py-14 xl:px-16">
        {visible.length === 0 ? (
          <div className="py-24 text-center"><p className="serif mb-2 text-2xl text-ink/60">{t("No products found")}</p><p className="text-sm font-light text-ink/50">{t("Try adjusting your filters to discover more.")}</p></div>
        ) : (
          <>
            <div className={`grid gap-6 ${view === "grid" ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "grid-cols-1"}`}>
              {visible.map((p, i) => <MaisonCard key={p.slug} product={p} category={categoryNames[p.categorySlug] ?? ""} index={i} variant={view} priority={i < 4} />)}
            </div>
            {shown < list.length && <div className="mt-16 text-center"><button type="button" onClick={() => setShown((c) => c + perPage)} className="rounded-full border border-ink/30 px-12 py-4 text-[11px] uppercase tracking-[0.25em] transition-all duration-300 hover:border-ink hover:bg-ink hover:text-paper">{t("Load more")}</button></div>}
          </>
        )}
      </div>

      <div className={`fixed inset-0 z-40 bg-black/70 backdrop-blur-sm transition-opacity duration-300 ${drawer ? "opacity-100" : "pointer-events-none opacity-0"}`} onClick={close} aria-hidden />
      <div role="dialog" aria-modal="true" aria-label={t("Filters")} aria-hidden={!drawer} className={`fixed bottom-0 left-0 top-0 z-50 flex h-full w-full max-w-xs flex-col bg-neutral-950 text-white shadow-2xl transition-transform duration-300 sm:max-w-md ${drawer ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex shrink-0 items-center justify-between border-b border-white/10 px-6 py-5">
          <div className="flex items-baseline gap-3"><h2 className="serif text-2xl">{t("Filters")}</h2>{active > 0 && <span className="text-[11px] uppercase tracking-[0.25em] text-bolt">{active} {t("active")}</span>}</div>
          <button type="button" onClick={close} aria-label={t("Close filters")} className="p-1 text-white/40 hover:text-white/80"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg></button>
        </div>
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
          <Group title={t("Category")}>{Object.entries(categoryNames).map(([k, l]) => <Check key={k} label={l} on={f.categories.includes(k)} onChange={() => toggle("categories", k)} />)}</Group>
          <Group title={t("Product Type")}>{all.types.map((x) => <Check key={x} label={x} on={f.types.includes(x)} onChange={() => toggle("types", x)} />)}</Group>
          <Group title={t("Price Range")}>
            <div className="space-y-3">
              <div className="flex items-center justify-between text-sm font-light text-white/60"><span>£{f.price[0]}</span><span>£{f.price[1]}</span></div>
              <input type="range" min={0} max={maxPrice} value={f.price[1]} aria-label={t("Maximum price")} onChange={(e) => setF((p) => ({ ...p, price: [p.price[0], Number(e.target.value)] }))} className="w-full accent-[var(--color-bolt)]" />
              <input type="range" min={0} max={maxPrice} value={f.price[0]} aria-label={t("Minimum price")} onChange={(e) => setF((p) => ({ ...p, price: [Number(e.target.value), p.price[1]] }))} className="w-full accent-[var(--color-bolt)]" />
            </div>
          </Group>
          <Group title={t("Finish")}>{all.finishes.map((x) => <Check key={x} label={x} on={f.finishes.includes(x)} onChange={() => toggle("finishes", x)} />)}</Group>
          <Group title={t("Skin Tone")}>{all.tones.map((x) => <Check key={x} label={x} on={f.skinTones.includes(x)} onChange={() => toggle("skinTones", x)} />)}</Group>
          <Group title={t("Ingredients")}>{all.ingredients.map((x) => <Check key={x} label={x} on={f.ingredients.includes(x)} onChange={() => toggle("ingredients", x)} />)}</Group>
          <Group title={t("Availability")}><Check label={t("In stock only")} on={f.inStock} onChange={() => setF((p) => ({ ...p, inStock: !p.inStock }))} /></Group>
          <Group title={t("Collections")}>
            <Check label={t("New Arrivals")} on={f.flags.includes("new")} onChange={() => toggle("flags", "new")} />
            <Check label={t("Best Sellers")} on={f.flags.includes("best")} onChange={() => toggle("flags", "best")} />
            <Check label={t("Limited Editions")} on={f.flags.includes("limited")} onChange={() => toggle("flags", "limited")} />
          </Group>
        </div>
        <div className="flex shrink-0 items-center gap-3 border-t border-white/10 px-6 py-5">
          <button type="button" onClick={reset} className="flex-1 border border-white/15 py-3.5 text-[11px] uppercase tracking-[0.25em] text-white/60 transition-colors hover:border-white/30 hover:text-white/80">{t("Clear All")}</button>
          <button type="button" onClick={close} className="flex-1 bg-bolt py-3.5 text-[11px] uppercase tracking-[0.25em] text-white transition-colors hover:opacity-90">{t("Apply Filters")}</button>
        </div>
      </div>
    </div>
  );
}
