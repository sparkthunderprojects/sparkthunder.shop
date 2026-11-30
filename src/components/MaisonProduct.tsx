"use client";
/* eslint-disable @next/next/no-img-element -- product photos come from the store owner's own addresses */

import { useEffect, useState } from "react";
import Link from "@/components/LocaleLink";
import { Price } from "@/components/Currency";
import { useCart } from "@/components/CartProvider";
import { HeartButton } from "@/components/HeartButton";
import { useShopUi } from "@/components/ShopUi";
import { useT } from "@/components/LocaleProvider";
import { Stars } from "@/components/Stars";
import { ReviewForm } from "@/components/ReviewForm";
import { AskQuestion } from "@/components/AskQuestion";
import { StockAlertForm } from "@/components/StockAlertForm";
import type { QuickProduct } from "@/lib/card";
import type { PublicReview } from "@/lib/reviews";
import type { PublicQuestion } from "@/lib/questions";

const eyebrow = "text-[11px] uppercase tracking-[0.25em]";
const ICONS: Record<string, string> = {
  truck: "M3 7h11v9H3zM14 10h4l3 3v3h-7zM7 19a1.5 1.5 0 1 0 0-.01M17 19a1.5 1.5 0 1 0 0-.01",
  return: "M4 12a8 8 0 0 1 14-5l2-2v6h-6l2.3-2.3A5.5 5.5 0 1 0 17.5 14",
  shield: "M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z",
};

export type MaisonProductProps = {
  product: QuickProduct;
  category: { name: string; href: string } | null;
  description: string;
  ingredients: string[];
  rating: { average: number; count: number };
  reviews: PublicReview[];
  questions: PublicQuestion[];
  trust: { label: string; sub: string; icon: string }[];
  benefits: string[];
  ingredientsNote: string;
  bagLabel: string;
};

/** The Miss Petty template's product page: gallery with arrows and thumbnails, shade swatches, Add to Bag, trust badges and the Description / Ingredients / Reviews tabs. */
export function MaisonProduct({ product, category, description, ingredients, rating, reviews, questions, trust, benefits, ingredientsNote, bagLabel }: MaisonProductProps) {
  const { t } = useT();
  const { add } = useCart();
  const { inCompare, toggleCompare } = useShopUi();
  const vs = product.variants;
  const label = product.optionNames[0] || "Shade";
  const [shade, setShade] = useState(0);
  const [img, setImg] = useState(0);
  const [tab, setTab] = useState<"description" | "ingredients" | "reviews">("description");
  const [added, setAdded] = useState(false);
  useEffect(() => { setShade(0); setImg(0); setAdded(false); }, [product.slug]);

  const images = product.images.length ? product.images : [product.image];
  const v = vs[shade];
  const sold = !product.inStock || (v ? product.trackStock && v.stockQty <= 0 : false);
  const compared = inCompare(product.slug);
  const buy = () => {
    add(v
      ? { slug: `${product.slug}::${v.name}`, name: `${product.name} - ${v.name}`, pricePence: v.pricePence ?? product.pricePence, image: v.image || images[0], href: `/products/${product.slug}`, variant: v.name }
      : { slug: product.slug, name: product.name, pricePence: product.pricePence, image: images[0], href: `/products/${product.slug}` }, 1);
    setAdded(true); setTimeout(() => setAdded(false), 1800);
  };
  const arrow = "absolute top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center bg-paper/80 text-ink/70 backdrop-blur-sm transition-colors hover:text-(--store-accent)";
  const tabs = [
    { id: "description" as const, label: t("Description") },
    { id: "ingredients" as const, label: t("Ingredients") },
    { id: "reviews" as const, label: t("Reviews ({n})", { n: rating.count }) },
  ];

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-16">
      <div>
        <div className="relative mb-4 aspect-square overflow-hidden bg-paper-2">
          <img src={images[img] ?? images[0]} alt={product.name} className="h-full w-full object-cover" />
          {images.length > 1 && (
            <>
              <button type="button" onClick={() => setImg((i) => (i === 0 ? images.length - 1 : i - 1))} className={`${arrow} left-3`} aria-label={t("Previous image")}><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="m15 5-7 7 7 7" /></svg></button>
              <button type="button" onClick={() => setImg((i) => (i + 1) % images.length)} className={`${arrow} right-3`} aria-label={t("Next image")}><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="m9 5 7 7-7 7" /></svg></button>
            </>
          )}
        </div>
        {images.length > 1 && (
          <div className="flex gap-3">
            {images.map((src, i) => (
              <button key={src + i} type="button" onClick={() => setImg(i)} aria-label={`${product.name} ${i + 1}`} className={`h-24 w-20 overflow-hidden border-2 transition-colors ${i === img ? "border-(--store-accent)" : "border-transparent opacity-60 hover:opacity-100"}`}>
                <img src={src} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="lg:py-4">
        {category && <Link href={category.href as never} className={`${eyebrow} mb-3 block text-(--store-accent)`}>{category.name}</Link>}
        <h1 className="serif mb-4 text-4xl leading-tight lg:text-5xl">{product.name}</h1>
        {rating.count > 0 && (
          <div className="mb-5 flex items-center gap-3 text-(--store-accent2)">
            <Stars value={rating.average} size={16} />
            <span className="text-sm font-light text-ink/50">{rating.average.toFixed(1)} · {t("{n} reviews", { n: rating.count })}</span>
          </div>
        )}
        <p className="serif mb-6 flex items-baseline gap-3 text-3xl"><span><Price pence={v?.pricePence ?? product.pricePence} /></span>{product.comparePricePence ? <s className="text-lg text-ink/40"><Price pence={product.comparePricePence} /></s> : null}</p>
        <p className="mb-8 text-base font-light leading-relaxed text-ink/60">{description}</p>

        {vs.length > 0 && (
          <div className="mb-8">
            <p className={`${eyebrow} mb-3`}>{t(label)}: <span className="text-ink">{v?.name}</span></p>
            <div className="flex flex-wrap gap-3">
              {vs.map((s, i) => (
                <button key={s.name} type="button" title={s.name} aria-label={`${t(label)}: ${s.name}`} aria-pressed={shade === i} onClick={() => setShade(i)}
                  className={`h-9 w-9 rounded-full border transition-all duration-300 ${shade === i ? "scale-110 ring-1 ring-ink/50 ring-offset-2 ring-offset-paper" : "border-ink/10 hover:scale-105"} ${product.trackStock && s.stockQty <= 0 ? "opacity-35" : ""}`}
                  style={{ background: product.swatches[s.name] || "#ddd" }} />
              ))}
            </div>
          </div>
        )}

        {sold ? (
          <div className="mb-6"><button type="button" disabled className="flex h-14 w-full items-center justify-center bg-ink text-[11px] uppercase tracking-[0.25em] text-paper opacity-50">{t("Sold out")}</button><div className="mt-4"><StockAlertForm slug={product.slug} variant={v?.name ?? ""} label={product.name} /></div></div>
        ) : (
          <div className="mb-6 flex items-center gap-3">
            <button type="button" onClick={buy} aria-live="polite" className="flex h-14 flex-1 items-center justify-center gap-2 bg-ink text-[11px] uppercase tracking-[0.25em] text-paper transition-colors duration-300 hover:bg-(--store-accent)">{added ? t("Added to Bag") : bagLabel || t("Add to Bag")}</button>
            <HeartButton slug={product.slug} name={product.name} className="!h-14 !w-14 !rounded-none !border !border-ink/20" />
            <button type="button" onClick={() => toggleCompare({ slug: product.slug, name: product.name, image: images[0] })} aria-pressed={compared} aria-label={t("Compare {name}", { name: product.name })} className={`flex h-14 w-14 items-center justify-center border transition-colors ${compared ? "border-(--store-accent2) text-(--store-accent2)" : "border-ink/20 text-ink/60 hover:border-(--store-accent2) hover:text-(--store-accent2)"}`}>
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4" /></svg>
            </button>
          </div>
        )}

        {trust.length > 0 && (
          <div className="grid grid-cols-3 gap-4 border-y border-ink/10 py-6">
            {trust.map((x) => (
              <div key={x.label} className="text-center">
                <svg viewBox="0 0 24 24" className="mx-auto mb-2 h-5 w-5 text-(--store-accent2)" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden><path d={ICONS[x.icon] ?? ICONS.shield} /></svg>
                <p className="text-[10px] uppercase tracking-[0.2em]">{x.label}</p>
                {x.sub && <p className="mt-0.5 text-[10px] font-light text-ink/50">{x.sub}</p>}
              </div>
            ))}
          </div>
        )}

        <div className="mt-8">
          <div role="tablist" className="mb-5 flex gap-6 border-b border-ink/10">
            {tabs.map((x) => (
              <button key={x.id} role="tab" aria-selected={tab === x.id} type="button" onClick={() => setTab(x.id)} className={`pb-3 text-[11px] uppercase tracking-[0.2em] transition-colors ${tab === x.id ? "-mb-px border-b border-(--store-accent) text-ink" : "text-ink/45 hover:text-ink/70"}`}>{x.label}</button>
            ))}
          </div>

          {tab === "description" && (
            <div className="space-y-4">
              <p className="text-sm font-light leading-relaxed text-ink/60">{description}</p>
              {benefits.length > 0 && (
                <div>
                  <h4 className={`${eyebrow} mb-3 text-(--store-accent2)`}>{t("Benefits")}</h4>
                  <ul className="space-y-2">
                    {benefits.map((b) => <li key={b} className="flex items-center gap-2 text-sm font-light text-ink/60"><svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0 text-green-700" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="m5 12 4 4 10-10" /></svg>{b}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
          {tab === "ingredients" && (
            <div className="space-y-4">
              {ingredients.length > 0 && (
                <div>
                  <h4 className={`${eyebrow} mb-3 text-(--store-accent2)`}>{t("Key ingredients")}</h4>
                  <div className="flex flex-wrap gap-2">{ingredients.map((x) => <span key={x} className="bg-paper-2 px-3 py-1.5 text-sm font-light text-ink/70">{x}</span>)}</div>
                </div>
              )}
              {ingredientsNote && <p className="text-sm font-light leading-relaxed text-ink/60">{ingredientsNote}</p>}
            </div>
          )}
          {tab === "reviews" && (
            <div id="reviews" className="space-y-5">
              {rating.count > 0 ? (
                <div className="border-b border-ink/10 pb-5 text-(--store-accent2)">
                  <p className="serif text-4xl text-ink">{rating.average.toFixed(1)}</p>
                  <Stars value={rating.average} size={14} />
                  <p className="mt-1 text-[11px] text-ink/50">{t("{n} reviews", { n: rating.count })}</p>
                </div>
              ) : <p className="text-sm font-light text-ink/60">{t("No reviews yet. Be the first once your order arrives.")}</p>}
              {reviews.map((r) => (
                <div key={r.id} className="border-b border-ink/10 pb-5 last:border-b-0">
                  <div className="mb-2 flex items-center justify-between"><p className="text-sm font-medium">{r.name}</p><span className="text-[11px] font-light text-ink/50">{new Date(r.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}</span></div>
                  <span className="text-(--store-accent2)"><Stars value={r.rating} size={12} /></span>
                  {r.title && <p className="mt-2 text-sm font-medium">{r.title}</p>}
                  <p className="mt-2 text-sm font-light leading-relaxed text-ink/60">{r.body}</p>
                </div>
              ))}
              <ReviewForm slug={product.slug} name={product.name} neutral />
            </div>
          )}
        </div>

        <div className="mt-10 border-t border-ink/10 pt-8">
          <h3 className={`${eyebrow} mb-4 text-(--store-accent2)`}>{t("Ask a question")}</h3>
          {questions.length > 0 && (
            <ul className="mb-6 divide-y divide-ink/10 border-y border-ink/10">
              {questions.map((q) => (
                <li key={q.id} className="py-4">
                  <p className="text-sm font-medium">{q.question}</p>
                  <p className="mt-2 whitespace-pre-line text-sm font-light text-ink/60">{q.answer}</p>
                </li>
              ))}
            </ul>
          )}
          <AskQuestion slug={product.slug} />
        </div>
      </div>
    </div>
  );
}
