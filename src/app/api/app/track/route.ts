import { NextResponse } from "next/server";
import { trackOrderAction } from "@/app/(shop)/track-order/actions";

/** POST { number, email } : the same checked lookup as the Track your order page, for the app. */
export async function POST(req: Request) {
  let b: { number?: unknown; email?: unknown };
  try { b = await req.json(); } catch { return NextResponse.json({ error: "bad request" }, { status: 400 }); }
  const r = await trackOrderAction(String(b.number ?? ""), String(b.email ?? ""));
  return r.ok ? NextResponse.json({ order: r.order }) : NextResponse.json({ error: r.error }, { status: 404 });
}
