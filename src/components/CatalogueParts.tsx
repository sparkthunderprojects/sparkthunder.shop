"use client";

import { useT } from "@/components/LocaleProvider";
import { useWishlist } from "@/components/WishlistProvider";
import { useAddToBasket } from "@/components/useAddToBasket";
import type { QuickProduct } from "@/lib/card";

/** Bookmark in the top-right corner of a catalogue tile (45 x 45 hit area, 16px icon). */
export function CatBookmark({ slug, name }: { slug: string; name: string }) {
  const { has, toggle } = useWishlist();
  const { t } = useT();
  const on = has(slug);
  return (
    <button type="button" onClick={() => toggle(slug)} aria-pressed={on} aria-label={on ? t("Remove {name} from favourites", { name }) : t("Add {name} to favourites", { name })} className="absolute right-0 top-0 z-10 grid h-[45px] w-[45px] place-items-center text-ink">
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3.5 1.5h9v13L8 11l-4.5 3.5z" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" /></svg>
    </button>
  );
}

/** Plus in the bottom-right corner of a catalogue tile: adds the product, or opens the size picker when it has options. */
export function CatPlus({ quick }: { quick: QuickProduct }) {
  const addOrChoose = useAddToBasket();
  const { t } = useT();
  const choose = quick.variants.length > 0;
  return (
    <button type="button" onClick={() => addOrChoose(quick)} aria-label={choose ? t("Choose options for {name}", { name: quick.name }) : t("Add {name} to basket", { name: quick.name })} className="absolute bottom-0 right-0 z-10 grid h-[45px] w-[45px] place-items-center text-ink">
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 2v12M2 8h12" stroke="currentColor" strokeWidth="1" fill="none" /></svg>
    </button>
  );
}

/** Heart in the top-right of a Market tile: a white circle that fills when the product is a favourite. */
export function MarketHeart({ slug, name }: { slug: string; name: string }) {
  const { has, toggle } = useWishlist();
  const { t } = useT();
  const on = has(slug);
  return (
    <button type="button" onClick={() => toggle(slug)} aria-pressed={on} aria-label={on ? t("Remove {name} from favourites", { name }) : t("Add {name} to favourites", { name })} className="absolute right-3 top-3 z-10 grid h-8 w-8 place-items-center rounded-full bg-white text-ink shadow-[0_0_0_1px_rgba(0,0,0,.06)]">
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.7a4.3 4.3 0 0 1 7.5 2.6c0 5.6-7.5 10.2-7.5 10.2z" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg>
    </button>
  );
}
