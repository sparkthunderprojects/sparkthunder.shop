"use client";
import { createContext, useContext, useMemo } from "react";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";
import { makeT } from "@/lib/i18n/brand";
import { dictionary, type Dict } from "@/lib/i18n/dictionaries";

type Ctx = { locale: Locale; enabled: Locale[]; dict: Dict; brand: string | null };
const LocaleContext = createContext<Ctx>({ locale: DEFAULT_LOCALE, enabled: [DEFAULT_LOCALE], dict: dictionary(DEFAULT_LOCALE), brand: null });

export function LocaleProvider({ locale, enabled, brand = null, children }: { locale: Locale; enabled: Locale[]; brand?: string | null; children: React.ReactNode }) {
  const value = useMemo(() => ({ locale, enabled, dict: dictionary(locale), brand }), [locale, enabled, brand]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export const useLocale = () => useContext(LocaleContext);
/** Translate a key in a client component. */
export function useT() {
  const { dict, locale, brand } = useContext(LocaleContext);
  return useMemo(() => ({ locale, brand, t: makeT(dict, brand) }), [dict, locale, brand]);
}
