"use client";

import { useT } from "@/components/LocaleProvider";
import { useId, useState, useTransition } from "react";
import { trackOrderAction, type TrackResult } from "@/app/(shop)/track-order/actions";
import { OrderTimeline } from "@/components/OrderTimeline";

export function OrderTracker({ prefix }: { prefix: string }) {
  const { t } = useT();
  const [number, setNumber] = useState("");
  const [email, setEmail] = useState("");
  const [res, setRes] = useState<TrackResult | null>(null);
  const [pending, start] = useTransition();
  const id = useId();
  const input = "w-full border border-ink/20 bg-paper px-3 py-3 text-lg focus:border-ink";
  return (
    <div className="mt-8 max-w-lg">
      <form onSubmit={(e) => { e.preventDefault(); start(async () => setRes(await trackOrderAction(number, email))); }} className="space-y-4">
        <div className="space-y-2">
          <label htmlFor={`${id}-n`} className="font-bold">{t("Order number")}</label>
          <input id={`${id}-n`} value={number} onChange={(e) => setNumber(e.target.value)} autoComplete="off" spellCheck={false} placeholder={`${prefix}-1001`} className={`${input} font-mono tracking-wider`} />
        </div>
        <div className="space-y-2">
          <label htmlFor={`${id}-e`} className="font-bold">{t("Email address")}</label>
          <input id={`${id}-e`} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder={t("The email you used at checkout")} className={input} />
        </div>
        <button className="btn" disabled={pending || !number.trim() || !email.trim()}>{pending ? t("Checking...") : t("Track order")}</button>
      </form>
      <div aria-live="polite" className="mt-6">
        {res && !res.ok ? <p className="font-bold text-red-700">{t(res.error)}</p> : null}
        {res && res.ok ? (
          <div className="border-2 border-ink p-6">
            <p className="font-mono text-sm text-muted">{res.order.number}</p>
            <OrderTimeline order={{ status: res.order.status, created_at: res.order.createdAt, shipped_at: res.order.shippedAt, tracking_carrier: res.order.trackingCarrier, tracking_number: res.order.trackingNumber, items: res.order.hasPostedItems ? res.order.items.map((l) => ({ type: "product" as const, slug: "", name: l.name, sku: "", unitPence: 0, qty: l.qty, image: "" })) : [] }} />
            {res.order.items.length ? (
              <ul className="mt-4 space-y-1 border-t border-ink/15 pt-4 text-sm">
                {res.order.items.map((l, i) => <li key={i}>{l.qty} × {l.name}</li>)}
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
