import { requireAdmin } from "@/lib/admin/auth";
import { currentStoreId } from "@/lib/db/stores";
import { getStoreSecrets } from "@/lib/secrets";
import { listCategories, listFranchises } from "@/lib/admin/repo";
import { PrintfulPanel } from "./PrintfulPanel";

export const metadata = { title: "Printful" };

export default async function PrintfulPage() {
  const { db } = await requireAdmin("settings");
  const [s, franchises, categories, count] = await Promise.all([
    currentStoreId().then(getStoreSecrets), listFranchises(db), listCategories(db),
    db.from("products").select("slug", { count: "exact", head: true }).neq("printful_id", ""),
  ]);
  return <PrintfulPanel status={{ token: Boolean(s.printfulToken), storeId: s.printfulStoreId, webhook: Boolean(s.printfulWebhookSecret), imported: count.count ?? 0 }}
    franchises={franchises.map((f) => ({ slug: f.slug, name: f.name }))} categories={categories.map((c) => ({ slug: c.slug, name: c.name }))} />;
}
