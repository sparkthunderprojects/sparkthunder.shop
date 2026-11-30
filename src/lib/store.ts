import { unstable_cache } from "next/cache";
import { publicClient } from "@/lib/db/clients";
import { storeTag } from "@/lib/tags";
import { currentStoreId, DEFAULT_STORE_ID, listStores } from "@/lib/db/stores";
import { DEFAULT_STORE, normaliseStore, type StoreSettings } from "@/lib/store-config";

export * from "@/lib/store-config";

/** The current store's settings (cached; busted by the "settings" tag when the admin saves). */
export const getStore = async (): Promise<StoreSettings> => {
  const storeId = await currentStoreId();
  return unstable_cache(
  async (): Promise<StoreSettings> => {
    const db = publicClient(storeId);
    if (!db) return DEFAULT_STORE;
    const { data } = await db.from("settings").select("value").eq("key", "store").maybeSingle();
    const saved = (data as { value?: Partial<StoreSettings> } | null)?.value;
    if (storeId === DEFAULT_STORE_ID) return normaliseStore(saved);
    // Any other store starts neutral: its own name and no Sparkthunder branding. Whatever it has saved is laid over that, so a
    // field it never filled in shows neutral wording and colours, never the original shop's.
    const name = (await listStores()).find((x) => x.id === storeId)?.name ?? storeId;
    const neutral: Partial<StoreSettings> = { name, legalName: name, tagline: saved ? "" : "Welcome", heroHeading: name, description: `Shop ${name}.`, logoUrl: "", logoLabel: "", announcements: [], accent: "#111111", dark: "#111111", light: "#ffffff", text: "#111111" };
    return normaliseStore({ ...neutral, ...(saved ?? {}) });
  },
  ["store-settings-v2", storeId],
  { tags: [storeTag("settings", storeId)], revalidate: 600 },
)();
};
