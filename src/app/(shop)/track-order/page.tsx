import { getT } from "@/lib/i18n/server";
import type { Metadata } from "next";
import Link from "@/components/LocaleLink";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { OrderTracker } from "@/components/OrderTracker";
import { Contact } from "@/components/LegalPage";
import { getStore } from "@/lib/store";
import { getCommerce } from "@/lib/commerce";

export async function generateMetadata(): Promise<Metadata> {
  const store = await getStore();
  const { t } = await getT();
  return {
    title: t("Track your order"),
    description: t("Enter your order number and email to see where your {store} order is.", { store: store.name }),
    alternates: { canonical: "/track-order" },
    robots: { index: false, follow: true },
  };
}

export default async function TrackOrderPage() {
  const { t } = await getT();
  const { codePrefix } = await getCommerce();
  return (
    <>
      <div className="pt-8"><Breadcrumbs items={[{ name: t("Home"), href: "/" }, { name: t("Track your order") }]} /></div>
      <h1 className="display mt-6 text-[clamp(2rem,4.2vw,3.25rem)]">{t("Track your order")}</h1>
      <p className="prose-lore mt-4 text-muted">{t("Enter the order number from your confirmation email and the email address you used at checkout.")}</p>
      <OrderTracker prefix={codePrefix} />
      <p className="mt-10 max-w-lg text-sm text-muted">{t("Made to order items are printed first, so they can take a few working days to be posted. Questions? See")} <Link href="/delivery-returns" className="link-line font-bold">{t("delivery and returns")}</Link>{t(" or contact us at ")}<Contact />.</p>
    </>
  );
}
