"use client";

import { createContext, useContext } from "react";

/** True when the store uses the "Catalogue" product card style (edge-to-edge 3:4 tiles, toolbar with Filter & Sort). */
const Ctx = createContext(false);
export const CatalogueProvider = ({ on, children }: { on: boolean; children: React.ReactNode }) => <Ctx.Provider value={on}>{children}</Ctx.Provider>;
export const useCatalogue = () => useContext(Ctx);

/** The brand name shown on every tile when the store uses the "Market" product card style (edge-to-edge 2:3 photos, brand, name and price underneath); null for every other style. */
const MarketCtx = createContext<string | null>(null);
export const MarketProvider = ({ brand, children }: { brand: string | null; children: React.ReactNode }) => <MarketCtx.Provider value={brand}>{children}</MarketCtx.Provider>;
export const useMarket = () => useContext(MarketCtx);
