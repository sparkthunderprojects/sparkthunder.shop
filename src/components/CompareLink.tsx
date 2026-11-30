"use client";
import Link from "@/components/LocaleLink";
import { useShopUi } from "@/components/ShopUi";
import { useT } from "@/components/LocaleProvider";

/** Header icon for the compare list (the Miss Petty header has one beside the recently viewed clock). */
export function CompareLink() {
  const { compare } = useShopUi();
  const { t } = useT();
  return (
    <Link href="/compare" aria-label={t("Compare")} className="relative flex h-10 w-10 items-center justify-center hover:bg-paper-2">
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="6" cy="18" r="2.500" /><circle cx="18" cy="6" r="2.500" /><path d="M6 15.500V8a3 3 0 0 1 3-3h4M18 8.500V16a3 3 0 0 1-3 3h-4M11 3l2 2-2 2M13 21l-2-2 2-2" /></svg>
      {compare.length > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center bg-bolt px-1 text-[9px] font-medium text-white">{compare.length}</span>}
    </Link>
  );
}
