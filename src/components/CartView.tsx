"use client";
import { useT } from "@/components/LocaleProvider";

import Image from "next/image";
import { useEffect, useState, useTransition } from "react";
import { startCheckoutAction } from "@/app/(shop)/checkout/actions";
import { quoteOffersAction, type OffersQuote } from "@/app/(shop)/checkout/discount";
import { combineOffers } from "@/lib/promotions";
import { BasketReminder } from "@/components/BasketReminder";
import Link from "@/components/LocaleLink";
import { useCart } from "@/components/CartProvider";
import { FreeShippingBar } from "@/components/FreeShippingBar";
import { DiscountApply, useDiscount } from "@/components/DiscountApply";
import { GiftCardApply, useAppliedGiftCard } from "@/components/GiftCardApply";
import { isGiftCardLine } from "@/lib/giftcards/format";
import { useCurrency, useMoney } from "@/components/Currency";
import { formatMoney } from "@/lib/currency";
import { useCommerce } from "@/components/CommerceProvider";
import { quoteShipping } from "@/lib/commerce-config";
import type { Product } from "@/lib/types";
import { MaisonCard } from "@/components/MaisonListing";
import { useWishlist } from "@/components/WishlistProvider";
import { ELIXIR_FALLBACK, elixirPointsFor, elixirPointsValuePence, type ElixirRate } from "@/lib/elixir-points";

const countryName = (code: string, loc = "en") => { try { return new Intl.DisplayNames([loc], { type: "region" }).of(code) ?? code; } catch { return code; } };

export function CartView({ elixir = ELIXIR_FALLBACK, luxe = false, recommended = [] }: { elixir?: ElixirRate; luxe?: boolean; recommended?: Product[] }) {
  const { t, locale } = useT();
  const money = useMoney();
  const cur = useCurrency();
  const { items, subtotalPence, setQty, remove } = useCart();
  const { card, setCard } = useAppliedGiftCard();
  const wish = useWishlist();
  // A gift card cannot pay for another gift card.
  const payable = items.filter((i) => !isGiftCardLine(i.slug)).reduce((n, i) => n + i.pricePence * i.qty, 0);
  const [err, setErr] = useState("");
  const [busy, start] = useTransition();
  const cartInput = items.map((i) => ({ slug: i.slug, qty: i.qty, pricePence: i.pricePence, gift: i.gift }));
  const physical = items.some((i) => !isGiftCardLine(i.slug));
  const [gift, setGift] = useState(false);
  const [wrap, setWrap] = useState(false);
  const commerce = useCommerce();
  const GIFT_WRAP_PENCE = commerce.giftWrapPence;
  const country = cur.country, setCountry = cur.setRegion;
  const physicalItems = items.filter((i) => !isGiftCardLine(i.slug));
  const [note, setNote] = useState("");
  const wrapPence = physical && gift && wrap ? GIFT_WRAP_PENCE : 0;
  const disc = useDiscount(cartInput);
  const [offers, setOffers] = useState<OffersQuote>({ promo: null, freeShippingBy: null, grams: 0 });
  const ship = physical ? quoteShipping(commerce, country, physicalItems.reduce((n, i) => n + i.qty, 0), payable, offers.grams) : null;
  const offerKey = JSON.stringify(cartInput.map((c) => [c.slug, c.qty]));
  useEffect(() => { let live = true; quoteOffersAction(cartInput).then((o) => { if (live) setOffers(o); }).catch(() => {}); return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offerKey]);
  const mix = combineOffers(offers.promo?.amountPence ?? 0, offers.promo?.stacks ?? false, disc.amountPence, payable);
  const discount = mix.codePence;
  const promoOff = mix.promoPence;
  const applied = card ? Math.min(card.balancePence, payable - discount - promoOff) : 0;

  const elixirPoints = elixirPointsFor(payable - discount - promoOff, elixir);

  if (items.length === 0 && luxe) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-6">
        <div className="text-center">
          <svg viewBox="0 0 24 24" className="mx-auto mb-6 h-12 w-12 text-ink/20" fill="none" stroke="currentColor" strokeWidth="0.8" aria-hidden><path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2" /></svg>
          <h1 className="serif mb-3 text-3xl text-ink/60">{t("Your bag is empty")}</h1>
          <p className="mb-8 text-sm font-light text-ink/50">{t("Discover our collections and find something you love.")}</p>
          <Link href="/shop" className="inline-flex h-12 items-center bg-ink px-10 text-[11px] uppercase tracking-[0.25em] text-paper hover:bg-(--store-accent)">{t("Explore Collections")}</Link>
        </div>
      </div>
    );
  }
  if (items.length === 0) {
    return (
      <div className="mt-8">
        <p className="serif text-xl text-muted">{t("Your basket is empty.")}</p>
        <Link href="/new" className="btn mt-6">{t("Shop new arrivals")}</Link>
      </div>
    );
  }
  if (luxe) {
    const inBag = new Set(items.map((i) => i.slug.split("::")[0]));
    const more = recommended.filter((p) => !inBag.has(p.slug)).slice(0, 3);
    return (
      <div className="mx-auto max-w-[1600px] py-10 lg:py-14">
        <div className="mb-10 text-center">
          <p className="mb-3 text-[11px] uppercase tracking-[0.25em] text-(--store-accent2)">{t("Shopping Bag")}</p>
          <h1 className="serif text-4xl lg:text-5xl">{t("Your Bag")}</h1>
        </div>
        <div className="grid gap-10 lg:grid-cols-3 lg:gap-16">
          <div className="lg:col-span-2">
      <div className="border border-ink/10">
        <div className="border-b border-ink/10 px-6 py-4"><FreeShippingBar /></div>
        {items.map((i) => {
          const base = i.slug.split("::")[0];
          return (
            <div key={i.slug} className="flex gap-5 border-b border-ink/10 px-6 py-6 last:border-b-0">
              <Link href={i.href ?? `/products/${base}`} className="h-32 w-24 shrink-0 overflow-hidden bg-paper-2">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={i.image} alt={i.name} className="h-full w-full object-cover" /></Link>
              <div className="min-w-0 flex-1">
                <Link href={i.href ?? `/products/${base}`} className="serif text-left text-lg hover:text-(--store-accent)">{i.variant ? i.name.replace(` - ${i.variant}`, "") : i.name}</Link>
                {i.variant ? <p className="mt-1 text-sm font-light text-ink/50">{t("Shade")}: {i.variant}</p> : null}
                {i.note ? <p className="text-sm text-ink/50">{i.note}</p> : null}
                <div className="mt-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center border border-ink/20">
                      <button type="button" onClick={() => setQty(i.slug, Math.max(1, i.qty - 1))} className="flex h-8 w-8 items-center justify-center text-ink/60 hover:text-(--store-accent)" aria-label={t("Decrease")}>−</button>
                      <span className="w-10 text-center text-sm font-light">{i.qty}</span>
                      <button type="button" onClick={() => setQty(i.slug, Math.min(20, i.qty + 1))} className="flex h-8 w-8 items-center justify-center text-ink/60 hover:text-(--store-accent)" aria-label={t("Increase")}>+</button>
                    </div>
                    <button type="button" onClick={() => { if (!wish.has(base)) wish.toggle(base); remove(i.slug); }} className="text-[10px] uppercase tracking-[0.2em] text-ink/50 hover:text-(--store-accent)">{t("Save for later")}</button>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="serif text-lg">{money(i.pricePence * i.qty)}</span>
                    <button type="button" onClick={() => remove(i.slug)} className="text-ink/30 hover:text-(--store-accent)" aria-label={t("Remove")}>
                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
          </div>
          <div className="lg:col-span-1">
      <aside className={luxe ? "sticky top-32 h-fit border border-ink/10 p-6" : "h-fit border border-ink/20 bg-paper-2 p-6"}>
        <h2 className={luxe ? "serif text-2xl" : "display text-3xl"}>{luxe ? t("Order Summary") : t("Order summary")}</h2>
        <div className="-mx-6 mt-4 border-y border-ink/15 [&>div]:border-b-0"><FreeShippingBar /></div>
        <p className="mt-5 flex justify-between text-lg"><span>{t("Subtotal")}</span><span className="font-bold">{money(subtotalPence)}</span></p>
        <DiscountApply code={disc.code} setCode={disc.setCode} quote={disc.quote} />
        {promoOff > 0 ? <p className="mt-3 flex justify-between"><span>{offers.promo?.name}</span><span className="font-bold">-{money(promoOff)}</span></p> : null}
        {discount > 0 ? <p className="mt-3 flex justify-between"><span>{t("Discount")}</span><span className="font-bold">-{money(discount)}</span></p> : null}
        <GiftCardApply card={card} setCard={setCard} />
        {applied > 0 ? <p className="mt-3 flex justify-between"><span>{t("Gift card")}</span><span className="font-bold">-{money(applied)}</span></p> : null}
        {wrapPence > 0 ? <p className="mt-3 flex justify-between"><span>{t("Gift wrap")}</span><span className="font-bold">{money(wrapPence)}</span></p> : null}
        {discount > 0 || promoOff > 0 || applied > 0 || wrapPence > 0 ? <p className="mt-1 flex justify-between text-lg"><span>{t("To pay")}</span><span className="font-bold">{money(subtotalPence + wrapPence - discount - promoOff - applied)}</span></p> : null}
        {elixirPoints > 0 ? (
          <div className={luxe ? "mt-5 flex items-start gap-3 bg-paper-2 p-4" : "mt-5 flex items-start gap-3 border border-ink/20 bg-paper p-4"} data-testid="elixir-points">
            {luxe ? <svg viewBox="0 0 24 24" aria-hidden="true" className="mt-0.5 h-6 w-6 shrink-0 text-(--store-accent2)" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"><path d="M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800z" /></svg> : <svg viewBox="0 0 24 32" aria-hidden="true" className="mt-0.5 h-7 w-5 shrink-0 text-[#bd3141]"><path fill="currentColor" d="M12 0C12 0 0 14 0 21a12 12 0 0 0 24 0C24 14 12 0 12 0Z" /></svg>}
            <p className="text-sm">
              <span className="block text-lg font-bold">{t("Earn {points} Elixir Points with this order", { points: elixirPoints.toLocaleString(locale) })}</span>
              {t("Worth {value} towards future rewards across every Sparkthunder brand.", { value: money(elixirPointsValuePence(elixirPoints, elixir)) })}
            </p>
          </div>
        ) : null}
        {physical ? (
          <div className="mt-5 border-t border-ink/15 pt-4">
            <label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={gift} onChange={(e) => setGift(e.target.checked)} /> {t("This order is a gift")}</label>
            {gift ? (
              <div className="mt-3 grid gap-3">
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={wrap} onChange={(e) => setWrap(e.target.checked)} /> {t("Gift wrap it ({price})", { price: GIFT_WRAP_PENCE ? `+${money(GIFT_WRAP_PENCE)}` : t("free") })}</label>
                <label className="grid gap-1 text-sm font-bold">{t("Gift message (optional, we print it, no prices)")}
                  <textarea value={note} onChange={(e) => setNote(e.target.value.slice(0, 200))} rows={3} maxLength={200} className="border border-ink/30 bg-paper px-3 py-2 font-normal" />
                  <span className="text-xs font-normal text-muted">{note.length}/200</span>
                </label>
              </div>
            ) : null}
          </div>
        ) : null}
        {!(applied > 0) && card && payable === 0 ? <p className="mt-2 text-sm text-muted">{t("Gift cards cannot be used to buy other gift cards.")}</p> : null}
        {physical ? (
          <div className="mt-5 border-t border-ink/15 pt-4">
            {commerce.shippingCountries.length > 1 ? (
              <label className="grid gap-1 text-sm font-bold">{t("Deliver to")}
                <select value={country} onChange={(e) => setCountry(e.target.value)} className="border border-ink/30 bg-paper px-3 py-2 font-normal">
                  {commerce.shippingCountries.map((c) => <option key={c} value={c}>{countryName(c, locale)}</option>)}
                </select>
              </label>
            ) : null}
            {ship?.ok ? (
              <>
                <p className="mt-3 flex justify-between"><span>{t("Delivery")}{commerce.shippingZones.length ? ` (${ship.zone})` : ""}</span><span className="font-bold">{ship.pence && !offers.freeShippingBy ? money(ship.pence) : t("Free")}</span></p>
                {offers.freeShippingBy && ship.pence > 0 ? <p className="mt-1 text-sm text-muted">{offers.freeShippingBy}</p> : null}
                {ship.freeOverPence && ship.pence > 0 && !offers.freeShippingBy ? <p className="mt-1 text-sm text-muted">{t("Spend {amount} more for free delivery.", { amount: money(ship.freeOverPence - payable) })}</p> : null}
                <p className="mt-1 flex justify-between text-lg"><span>{t("Estimated total")}</span><span className="font-bold">{money(subtotalPence + wrapPence + (offers.freeShippingBy ? 0 : ship.pence) - discount - promoOff - applied)}</span></p>
                {cur.code !== cur.base ? <p className="mt-1 flex justify-between text-sm"><span>{t("You will be charged")}</span><span className="font-bold">{formatMoney(subtotalPence + wrapPence + (offers.freeShippingBy ? 0 : ship.pence) - discount - promoOff - applied, cur.base)}</span></p> : null}
              </>
            ) : ship ? <p role="alert" className="mt-2 text-sm font-bold text-red-700">{t(ship.error)}</p> : null}
          </div>
        ) : null}
        <p className="mt-1 text-sm text-muted">{t("Taxes are included in prices where they apply.")}{cur.code !== cur.base ? t(" Prices in {currency} are approximate: you pay in {base}, and the exact amount is shown at checkout.", { currency: cur.code, base: cur.base }) : ""}</p>
        <button className={luxe ? "mt-6 flex h-14 w-full items-center justify-center gap-2 bg-ink text-[11px] uppercase tracking-[0.25em] text-paper transition-colors hover:bg-(--store-accent) disabled:opacity-50" : "btn mt-6 w-full"} disabled={busy} onClick={() => { setErr(""); start(async () => {
          const r = await startCheckoutAction(cartInput, applied > 0 && card ? card.code : null, disc.code, physical && gift ? { message: note, wrap } : null, physical ? country : null);
          if (r.ok) window.location.href = r.url; else setErr(r.error);
        }); }}>{busy ? t("Starting checkout...") : luxe ? t("Proceed to Checkout") : t("Checkout")}</button>
        {luxe ? <Link href="/shop" className="mt-2 block w-full py-3 text-center text-[11px] uppercase tracking-[0.2em] text-ink/60 hover:text-(--store-accent)">{t("Continue Shopping")}</Link> : null}
        {err ? <p role="alert" className="mt-3 text-sm font-bold text-red-700">{t(err)}</p> : null}
        <BasketReminder cart={cartInput} />
      </aside>
          </div>
        </div>
        {more.length > 0 && (
          <section className="mt-16 lg:mt-20">
            <div className="mb-10 text-center">
              <p className="mb-3 text-[11px] uppercase tracking-[0.25em] text-(--store-accent2)">{t("Complete Your Routine")}</p>
              <h2 className="serif text-3xl lg:text-4xl">{t("Recommended for You")}</h2>
            </div>
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-14">
              {more.map((p, k) => <MaisonCard key={p.slug} product={p} category="" index={k} />)}
            </div>
          </section>
        )}
      </div>
    );
  }
  return (
    <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_22rem]">
      <ul className="divide-y-2 divide-ink border-y border-ink/15">
        {items.map((i) => (
          <li key={i.slug} className="flex gap-5 py-5">
            <Image src={i.image} alt={i.name} width={112} height={112} unoptimized className={`h-28 w-28 border border-ink/20 object-cover ${i.href ? "bg-black !object-contain p-2" : ""}`} />
            <div className="flex-1">
              <Link href={i.href ?? `/products/${i.slug}`} className="font-bold hover:underline hover:underline-offset-4">{i.name}</Link>
              {i.note ? <p className="text-sm text-muted">{i.note}</p> : null}
              <p className="text-sm text-muted">{t("{price} each", { price: money(i.pricePence) })}</p>
              <div className="mt-3 flex items-center gap-4">
                <label className="sr-only" htmlFor={`q-${i.slug}`}>{t("Quantity for {name}", { name: i.name })}</label>
                <input id={`q-${i.slug}`} type="number" min={1} max={20} value={i.qty} onChange={(e) => setQty(i.slug, Number(e.target.value) || 1)} className="w-20 border border-ink/20 bg-paper px-3 py-1.5 font-bold" />
                <button onClick={() => remove(i.slug)} className="text-sm underline underline-offset-4 hover:text-muted">{t("Remove")}</button>
              </div>
            </div>
            <p className="font-bold">{money(i.pricePence * i.qty)}</p>
          </li>
        ))}
      </ul>
      <aside className="h-fit border border-ink/20 bg-paper-2 p-6">
        <h2 className="display text-3xl">{t("Order summary")}</h2>
        <div className="-mx-6 mt-4 border-y border-ink/15 [&>div]:border-b-0"><FreeShippingBar /></div>
        <p className="mt-5 flex justify-between text-lg"><span>{t("Subtotal")}</span><span className="font-bold">{money(subtotalPence)}</span></p>
        <DiscountApply code={disc.code} setCode={disc.setCode} quote={disc.quote} />
        {promoOff > 0 ? <p className="mt-3 flex justify-between"><span>{offers.promo?.name}</span><span className="font-bold">-{money(promoOff)}</span></p> : null}
        {discount > 0 ? <p className="mt-3 flex justify-between"><span>{t("Discount")}</span><span className="font-bold">-{money(discount)}</span></p> : null}
        <GiftCardApply card={card} setCard={setCard} />
        {applied > 0 ? <p className="mt-3 flex justify-between"><span>{t("Gift card")}</span><span className="font-bold">-{money(applied)}</span></p> : null}
        {wrapPence > 0 ? <p className="mt-3 flex justify-between"><span>{t("Gift wrap")}</span><span className="font-bold">{money(wrapPence)}</span></p> : null}
        {discount > 0 || promoOff > 0 || applied > 0 || wrapPence > 0 ? <p className="mt-1 flex justify-between text-lg"><span>{t("To pay")}</span><span className="font-bold">{money(subtotalPence + wrapPence - discount - promoOff - applied)}</span></p> : null}
        {elixirPoints > 0 ? (
          <div className="mt-5 flex items-start gap-3 border border-ink/20 bg-paper p-4" data-testid="elixir-points">
            <svg viewBox="0 0 24 32" aria-hidden="true" className="mt-0.5 h-7 w-5 shrink-0 text-[#bd3141]"><path fill="currentColor" d="M12 0C12 0 0 14 0 21a12 12 0 0 0 24 0C24 14 12 0 12 0Z" /></svg>
            <p className="text-sm">
              <span className="block text-lg font-bold">{t("Earn {points} Elixir Points with this order", { points: elixirPoints.toLocaleString(locale) })}</span>
              {t("Worth {value} towards future rewards across every Sparkthunder brand.", { value: money(elixirPointsValuePence(elixirPoints, elixir)) })}
            </p>
          </div>
        ) : null}
        {physical ? (
          <div className="mt-5 border-t border-ink/15 pt-4">
            <label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={gift} onChange={(e) => setGift(e.target.checked)} /> {t("This order is a gift")}</label>
            {gift ? (
              <div className="mt-3 grid gap-3">
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={wrap} onChange={(e) => setWrap(e.target.checked)} /> {t("Gift wrap it ({price})", { price: GIFT_WRAP_PENCE ? `+${money(GIFT_WRAP_PENCE)}` : t("free") })}</label>
                <label className="grid gap-1 text-sm font-bold">{t("Gift message (optional, we print it, no prices)")}
                  <textarea value={note} onChange={(e) => setNote(e.target.value.slice(0, 200))} rows={3} maxLength={200} className="border border-ink/30 bg-paper px-3 py-2 font-normal" />
                  <span className="text-xs font-normal text-muted">{note.length}/200</span>
                </label>
              </div>
            ) : null}
          </div>
        ) : null}
        {!(applied > 0) && card && payable === 0 ? <p className="mt-2 text-sm text-muted">{t("Gift cards cannot be used to buy other gift cards.")}</p> : null}
        {physical ? (
          <div className="mt-5 border-t border-ink/15 pt-4">
            {commerce.shippingCountries.length > 1 ? (
              <label className="grid gap-1 text-sm font-bold">{t("Deliver to")}
                <select value={country} onChange={(e) => setCountry(e.target.value)} className="border border-ink/30 bg-paper px-3 py-2 font-normal">
                  {commerce.shippingCountries.map((c) => <option key={c} value={c}>{countryName(c, locale)}</option>)}
                </select>
              </label>
            ) : null}
            {ship?.ok ? (
              <>
                <p className="mt-3 flex justify-between"><span>{t("Delivery")}{commerce.shippingZones.length ? ` (${ship.zone})` : ""}</span><span className="font-bold">{ship.pence && !offers.freeShippingBy ? money(ship.pence) : t("Free")}</span></p>
                {offers.freeShippingBy && ship.pence > 0 ? <p className="mt-1 text-sm text-muted">{offers.freeShippingBy}</p> : null}
                {ship.freeOverPence && ship.pence > 0 && !offers.freeShippingBy ? <p className="mt-1 text-sm text-muted">{t("Spend {amount} more for free delivery.", { amount: money(ship.freeOverPence - payable) })}</p> : null}
                <p className="mt-1 flex justify-between text-lg"><span>{t("Estimated total")}</span><span className="font-bold">{money(subtotalPence + wrapPence + (offers.freeShippingBy ? 0 : ship.pence) - discount - promoOff - applied)}</span></p>
                {cur.code !== cur.base ? <p className="mt-1 flex justify-between text-sm"><span>{t("You will be charged")}</span><span className="font-bold">{formatMoney(subtotalPence + wrapPence + (offers.freeShippingBy ? 0 : ship.pence) - discount - promoOff - applied, cur.base)}</span></p> : null}
              </>
            ) : ship ? <p role="alert" className="mt-2 text-sm font-bold text-red-700">{t(ship.error)}</p> : null}
          </div>
        ) : null}
        <p className="mt-1 text-sm text-muted">{t("Taxes are included in prices where they apply.")}{cur.code !== cur.base ? t(" Prices in {currency} are approximate: you pay in {base}, and the exact amount is shown at checkout.", { currency: cur.code, base: cur.base }) : ""}</p>
        <button className="btn mt-6 w-full" disabled={busy} onClick={() => { setErr(""); start(async () => {
          const r = await startCheckoutAction(cartInput, applied > 0 && card ? card.code : null, disc.code, physical && gift ? { message: note, wrap } : null, physical ? country : null);
          if (r.ok) window.location.href = r.url; else setErr(r.error);
        }); }}>{busy ? t("Starting checkout...") : t("Checkout")}</button>
        {err ? <p role="alert" className="mt-3 text-sm font-bold text-red-700">{t(err)}</p> : null}
        <BasketReminder cart={cartInput} />
      </aside>
    </div>
  );
}
