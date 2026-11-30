import { getT } from "@/lib/i18n/server";
import Link from "@/components/LocaleLink";
import type { ElixirRate } from "@/lib/elixir-points";

const URL_ = "https://elixirpoints.com";
const eyebrow = "text-[11px] uppercase tracking-[0.25em]";
const Ico = ({ d, className = "h-7 w-7" }: { d: string; className?: string }) => <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round" aria-hidden><path d={d} /></svg>;
const SPARK = "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18 16l.8 2.2L21 19l-2.2.8L18 22l-.8-2.2L15 19l2.2-.8z";
const STAR = "M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.2 6.4 20.3l1.2-6.3L3 9.6l6.3-.8z";
const GIFT = "M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-2 0-4-.5-4-2.2S10.500 3 12 7c1.500-4 4-2.800 4-.2S14 7 12 7z";
const TREND = "M3 17l6-6 4 4 8-8M15 7h6v6";
const CROWN = "M3 8l4.5 4L12 5l4.500 7L21 8l-2 11H5z";
const EXT = "M14 4h6v6M20 4l-9 9M18 14v5H5V6h5";

function Card({ label, points, rate, tier }: { label: string; points: number; rate?: ElixirRate; tier: string }) {
  void rate;
  return (
    <div className="border border-ink/10 bg-paper p-6">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center border border-ink/10 text-(--store-accent2)"><Ico d={SPARK} className="h-5 w-5" /></span>
        <div><p className="serif text-lg leading-tight">Elixir Points</p><p className={`${eyebrow} !text-[9px] text-ink/45`}>{tier}</p></div>
      </div>
      <p className="serif text-4xl">{points.toLocaleString()}</p>
      <p className={`${eyebrow} mt-1 !text-[10px] text-ink/45`}>{label}</p>
    </div>
  );
}

/** The Miss Petty template's Elixir Points page: hero, balance card, ways to earn, tiers, rewards, portal link and app teaser. */
export async function MaisonElixir({ rate }: { rate: ElixirRate }) {
  const { t, brand } = await getT();
  const name = brand ?? "";
  const earn = [
    { icon: STAR, title: t("Every Purchase"), points: t("{n} points per £1", { n: rate.earnPerGbp }), desc: t("Earn points on every product you buy, automatically.") },
    { icon: GIFT, title: t("Welcome Bonus"), points: t("{n} points", { n: "500" }), desc: t("Create an account and receive a welcome bonus.") },
    { icon: TREND, title: t("Write a Review"), points: t("{n} points", { n: "100" }), desc: t("Share your experience and earn points for each review.") },
    { icon: SPARK, title: t("Refer a Friend"), points: t("{n} points", { n: "1,000" }), desc: t("Invite friends and both receive bonus points.") },
  ];
  const tiers = [
    { name: "Initiate", at: "0", x: "1", icon: SPARK },
    { name: "Connoisseur", at: "2,500", x: "1.25", icon: STAR },
    { name: "Maison", at: "7,500", x: "1.5", icon: CROWN },
  ];
  const rewards: [string, string][] = [
    ["500", t("£5 off any order")], ["1,000", t("£15 off any order")], ["2,500", t("£40 off + free shipping for a year")],
    ["5,000", t("Exclusive limited edition product")], ["7,500", t("Private beauty consultation + bespoke gift")],
  ];
  const sec = "mx-auto max-w-[1600px] px-6 py-12 lg:px-10 lg:py-16";
  const head = (e: string, h: string) => <div className="mb-10 text-center"><p className={`${eyebrow} mb-3 text-(--store-accent2)`}>{e}</p><h2 className="serif text-3xl lg:text-4xl">{h}</h2></div>;
  return (
    <div className="-mx-(--gutter) -mt-[1px]">
      <section className="flex w-full flex-col items-center justify-center border-b border-amber-500/20 bg-gradient-to-r from-amber-950 via-neutral-900 to-amber-950 py-16 text-amber-200 md:py-24">
        <div className="max-w-2xl px-6 text-center">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-amber-950 shadow-lg ring-1 ring-amber-300/30"><Ico d={SPARK} className="h-7 w-7" /></div>
          <p className="mb-4 text-[11px] uppercase tracking-[0.35em] text-amber-400">{t("Loyalty Programme")}</p>
          <h1 className="serif mb-4 text-4xl text-amber-100 md:text-5xl lg:text-6xl">{t("Elixir Loyalty Rewards")}</h1>
          <p className="mx-auto mb-8 max-w-lg text-base font-light leading-relaxed text-amber-200/70">{t("Earn points with every purchase, unlock exclusive rewards, and ascend through our tiers of luxury.")}</p>
          <a href={URL_} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 bg-amber-400 px-8 py-4 text-[11px] uppercase tracking-[0.2em] text-amber-950 transition-colors hover:bg-amber-300">{t("Visit Elixir Points")} <Ico d={EXT} className="h-3.5 w-3.5" /></a>
        </div>
      </section>

      <section className={sec}>
        <div className="mx-auto max-w-md">
          <Card label={t("Current Balance")} points={3200} tier={t("Connoisseur Tier")} />
          <p className="mt-3 text-center text-xs font-light text-ink/45">{t("Example balance")}</p>
        </div>
      </section>

      <section className={sec}>
        {head(t("Earn Points"), t("How to Earn Elixir Points"))}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {earn.map((w) => (
            <div key={w.title} className="border border-ink/10 p-6 text-center">
              <span className="mx-auto mb-4 block w-fit text-(--store-accent2)"><Ico d={w.icon} /></span>
              <h3 className="serif mb-2 text-xl">{w.title}</h3>
              <p className="mb-2 text-sm font-medium text-(--store-accent2)">{w.points}</p>
              <p className="text-sm font-light leading-relaxed text-ink/50">{w.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-paper-2/60"><div className={sec}>
        {head(t("Membership Tiers"), t("Ascend Through Luxury"))}
        <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 lg:grid-cols-3">
          {tiers.map((x, i) => (
            <div key={x.name} className={`border bg-paper p-8 text-center ${i === 2 ? "border-(--store-accent2)" : "border-ink/10"}`}>
              <span className="mx-auto mb-3 block w-fit text-(--store-accent2)"><Ico d={x.icon} /></span>
              <h3 className="serif mb-2 text-2xl">{x.name}</h3>
              <p className="mb-3 text-sm font-light text-ink/50">{t("{n}+ points", { n: x.at })}</p>
              <p className="text-sm font-light text-ink/60">{t("{n}x points multiplier", { n: x.x })}</p>
            </div>
          ))}
        </div>
      </div></section>

      <section className={sec}>
        {head(t("Redeem Rewards"), t("Your Points, Your Rewards"))}
        <div className="mx-auto max-w-2xl space-y-3">
          {rewards.map(([pts, label]) => (
            <div key={pts} className="flex items-center justify-between border border-ink/10 px-6 py-5">
              <div className="flex items-center gap-4"><span className="flex h-12 w-12 items-center justify-center border border-(--store-accent2)/30 text-(--store-accent2)"><Ico d={GIFT} className="h-5 w-5" /></span><p className="serif text-lg">{label}</p></div>
              <div className="text-right"><p className="serif text-lg text-(--store-accent2)">{pts}</p><p className={`${eyebrow} !text-[10px] text-ink/45`}>{t("points")}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-gradient-to-br from-amber-50 via-paper to-rose-50"><div className="mx-auto max-w-2xl px-6 py-16 text-center lg:py-24">
        <span className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full border border-(--store-accent2)/30 bg-(--store-accent2)/10 text-(--store-accent2)"><Ico d={SPARK} className="h-6 w-6" /></span>
        <p className={`${eyebrow} mb-3 text-(--store-accent2)`}>{t("Manage Your Rewards")}</p>
        <h2 className="serif mb-4 text-3xl lg:text-4xl">{t("Track Your Points Online")}</h2>
        <p className="mx-auto mb-8 max-w-lg text-sm font-light leading-relaxed text-ink/60">{t("Visit the official Elixir Points portal to check your balance, view your transaction history, and redeem exclusive rewards anytime.")}</p>
        <a href={URL_} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 bg-ink px-8 py-4 text-[11px] uppercase tracking-[0.2em] text-paper transition-colors hover:bg-(--store-accent)">{t("Visit Elixir Points")} <Ico d={EXT} className="h-3.5 w-3.5" /></a>
      </div></section>

      <section className="bg-ink text-paper"><div className="mx-auto grid max-w-5xl items-center gap-10 px-6 py-12 lg:grid-cols-2 lg:gap-16 lg:px-10 lg:py-16">
        <div>
          <p className={`${eyebrow} mb-4 text-(--store-accent2)`}>{t("Coming Soon")}</p>
          <h2 className="serif mb-4 text-3xl lg:text-4xl">{t("The {name} App", { name })}</h2>
          <p className="mb-6 text-sm font-light leading-relaxed text-paper/70">{t("The future of Elixir Points lives in the {name} mobile app. Track your points in real-time, receive exclusive app-only offers, and unlock rewards with a single tap.", { name })}</p>
          <ul className="mb-8 space-y-3">
            {[t("Real-time points tracking"), t("App-exclusive bonus point events"), t("Early access to limited editions"), t("Digital loyalty card")].map((f) => (
              <li key={f} className="flex items-center gap-2 text-sm font-light text-paper/80"><Ico d="m5 12 4 4 10-10" className="h-4 w-4 shrink-0 text-(--store-accent2)" />{f}</li>
            ))}
          </ul>
          <Link href="/help" className="inline-flex items-center gap-2 border border-paper/30 px-8 py-4 text-[11px] uppercase tracking-[0.2em] transition-colors hover:bg-paper hover:text-ink">{t("Learn About the App")} →</Link>
        </div>
        <div className="border border-paper/10 bg-paper/10 p-6"><div className="text-ink"><Card label={t("Current Balance")} points={7500} tier={t("Maison Tier")} /></div></div>
      </div></section>
    </div>
  );
}
