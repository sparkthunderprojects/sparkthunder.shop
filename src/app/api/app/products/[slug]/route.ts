import { getAllProducts } from "@/lib/catalog";
import { appDetail, origin } from "@/lib/app-api";

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const p = (await getAllProducts()).find((x) => x.slug === slug && x.published !== false);
  if (!p) return Response.json({ error: "not found" }, { status: 404 });
  return Response.json(appDetail(p, await origin()), { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300", "Access-Control-Allow-Origin": "*" } });
}
