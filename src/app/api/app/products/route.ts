import { getAllProducts } from "@/lib/catalog";
import { appProduct, origin } from "@/lib/app-api";

/** GET /api/app/products?category=slug&q=text&page=1 : 24 products a page for the app's shop and search. */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const category = sp.get("category") ?? "";
  const q = (sp.get("q") ?? "").trim().toLowerCase().slice(0, 60);
  const page = Math.max(1, Math.floor(Number(sp.get("page")) || 1));
  const o = await origin();
  const all = (await getAllProducts()).filter((p) => p.published !== false && (!category || p.categorySlug === category) && (!q || `${p.name} ${p.shortDescription}`.toLowerCase().includes(q)));
  const items = all.slice((page - 1) * 24, page * 24).map((p) => appProduct(p, o));
  return Response.json({ items, total: all.length, page, more: page * 24 < all.length }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300", "Access-Control-Allow-Origin": "*" } });
}
