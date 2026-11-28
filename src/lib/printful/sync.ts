import type { Db } from "@/lib/db/clients";
import { productFromRow, productToRow, type ProductRow } from "@/lib/db/mappers";
import type { Printful } from "./api";
import { mapProduct, type ImportChoices } from "./map";

export type SyncResult = { added: number; updated: number; skipped: { title: string; why: string }[]; hidden: number };

/**
 * Bring this store's Printful products in. New ones arrive hidden unless `publishNew`; ones we already have get fresh prices, options and photos
 * but keep any wording you edited. Products that vanished from Printful are hidden, never deleted, so old orders and links keep working.
 */
export async function syncPrintful(db: Db, api: Pick<Printful, "listProducts" | "getProduct">, choices: ImportChoices, opts: { publishNew?: boolean } = {}): Promise<SyncResult> {
  const remote = await api.listProducts();
  const { data } = await db.from("products").select("*").neq("printful_id", "");
  const have = new Map(((data ?? []) as ProductRow[]).map((r) => [r.printful_id ?? "", r]));
  const res: SyncResult = { added: 0, updated: 0, skipped: [], hidden: 0 };
  const seen = new Set<string>();

  for (const summary of remote) {
    const id = String(summary.id);
    seen.add(id);
    const row = have.get(id);
    const hide = async () => { if (row && row.published) { await db.from("products").update({ published: false }).eq("slug", row.slug); res.hidden++; } };
    if (summary.is_ignored) { res.skipped.push({ title: summary.name, why: "Ignored in Printful" }); await hide(); continue; }
    const full = await api.getProduct(summary.id);
    const existing = row ? productFromRow(row) : null;
    const mapped = mapProduct(full, choices, existing);
    if (!mapped) { res.skipped.push({ title: summary.name, why: "No sellable options (none synced, priced and available at Printful)" }); await hide(); continue; }
    if (existing) {
      const keepPhotos = existing.images.length ? existing.images : mapped.images;
      const merged = { ...mapped, images: [...new Set([...mapped.images, ...keepPhotos])].slice(0, 12) };
      const { created_at: _c, slug: _s, ...patch } = productToRow(merged);
      void _c; void _s;
      const { error } = await db.from("products").update(patch).eq("slug", existing.slug);
      if (error) throw new Error(`Could not update ${summary.name}: ${error.message}`);
      res.updated++;
    } else {
      const toInsert = { ...mapped, published: !!opts.publishNew };
      const { error } = await db.from("products").insert({ ...productToRow(toInsert), printful_id: id });
      if (error) { if (/duplicate|unique/i.test(error.message)) { res.skipped.push({ title: summary.name, why: "A product with this web address already exists" }); continue; } throw new Error(`Could not add ${summary.name}: ${error.message}`); }
      res.added++;
    }
  }
  for (const [id, row] of have) if (!seen.has(id) && row.published) { await db.from("products").update({ published: false }).eq("slug", row.slug); res.hidden++; }
  return res;
}
