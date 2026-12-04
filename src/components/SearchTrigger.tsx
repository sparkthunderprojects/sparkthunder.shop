"use client";

import { useShopUi } from "@/components/ShopUi";
import { useT } from "@/components/LocaleProvider";

/** The header's search field. Clicking it opens the full-width search drop-down. */
export function SearchTrigger({ icon = false, wide = false }: { icon?: boolean; wide?: boolean }) {
  const { openPanel } = useShopUi();
  const { t } = useT();
  if (icon) return (
    <button onClick={() => openPanel("search")} aria-haspopup="dialog" aria-label={t("search.shop")} className="grid h-10 w-10 place-items-center text-ink">
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 5 5" /></svg>
    </button>
  );
  if (wide) return (
    <button onClick={() => openPanel("search")} aria-haspopup="dialog" aria-label={t("search.shop")} data-market-search
      className="flex h-11 w-full items-center gap-2 rounded-full bg-[#f0f0f0] px-5 text-left text-base font-light text-[#666] hover:bg-[#e8e8e8]">
      <span className="flex-1 truncate">{t("search.shop")}</span>
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-ink" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 5 5" /></svg>
    </button>
  );
  return (
    <button onClick={() => openPanel("search")} aria-haspopup="dialog" aria-label={t("search.shop")}
      className="flex w-44 items-center gap-2 border-b border-ink/30 px-1 py-1.5 text-left text-sm text-muted hover:border-ink hover:text-ink xl:w-60">
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 5 5" /></svg>
      {t("search.shop")}
    </button>
  );
}
