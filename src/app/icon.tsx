import { ImageResponse } from "next/og";
import { currentStoreId, DEFAULT_STORE_ID } from "@/lib/db/stores";
import { getStore } from "@/lib/store";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

/** The tab icon. The original shop keeps its yellow S; every other store gets its own initial in its own colours. */
export default async function Icon() {
  const original = (await currentStoreId()) === DEFAULT_STORE_ID;
  const store = original ? null : await getStore();
  const letter = (store?.name.trim().charAt(0) || "S").toUpperCase();
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: store ? store.dark : "#11142a", color: store ? store.accent : "#FFD400", fontSize: 44, fontWeight: 800 }}>
        {letter}
      </div>
    ),
    size,
  );
}
