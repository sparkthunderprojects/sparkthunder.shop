"use client";

import { useEffect } from "react";

type Line = { slug: string; name: string; pricePence: number; image: string; qty: number; variant?: string };

/** Writes the app's basket into this browser's basket, then opens the basket page. */
export function BasketHandoff({ lines }: { lines: Line[] }) {
  useEffect(() => {
    try { localStorage.setItem("sparkthunder-cart-v1", JSON.stringify(lines)); } catch { /* private mode: the basket page will simply be empty */ }
    window.location.replace("/cart");
  }, [lines]);
  return <p className="p-10 text-center">Opening your basket…</p>;
}
