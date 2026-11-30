import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MaisonContact } from "@/components/MaisonPages";
import { getTheme } from "@/lib/theme.server";
import { getStore } from "@/lib/store";
import { clip } from "@/lib/seo";
import { buildMetadata } from "@/lib/seo-metadata";
import { getCommerce } from "@/lib/commerce";

/** Only stores with the Maison layout and this page filled in have it; every other store gets a 404, as before. */
const page = async () => {
  const theme = await getTheme();
  const d = theme.header === "maison" ? theme.pages.contact : {};
  return typeof d.heroTitle === "string" || typeof d.title === "string" ? d : null;
};

export async function generateMetadata(): Promise<Metadata> {
  const d = await page();
  if (!d) return { title: "Not found", robots: { index: false } };
  const store = await getStore();
  return buildMetadata({ title: String(d.heroTitle ?? d.title), description: clip([d.heroText, Array.isArray(d.story) ? d.story[0] : Array.isArray(d.about) ? d.about[0] : d.text, store.description].filter((x) => typeof x === "string" && x).join(" ") || store.description), path: "/contact" });
}

export default async function Page() {
  const d = await page();
  if (!d) notFound();
  const commerce = await getCommerce();
  return <MaisonContact d={d} email={commerce.supportEmail || ""} address={commerce.businessAddress || ""} />;
}
