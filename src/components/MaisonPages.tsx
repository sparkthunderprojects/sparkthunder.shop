/* eslint-disable @next/next/no-img-element -- editorial photos come from addresses the store owner set */
import Link from "@/components/LocaleLink";
import { getT } from "@/lib/i18n/server";
import { MaisonContactForm } from "@/components/MaisonContactForm";

type Obj = Record<string, unknown>;
const s = (o: Obj | undefined, k: string) => (typeof o?.[k] === "string" ? (o[k] as string) : "");
const list = (o: Obj | undefined, k: string): Obj[] => (Array.isArray(o?.[k]) ? (o![k] as unknown[]).map((x) => (typeof x === "string" ? { text: x } : (x as Obj))) : []);
const eyebrow = "text-[11px] uppercase tracking-[0.25em] text-(--store-accent2)";
const href = (h: string) => (h || "/shop") as never;
const ICON: Record<string, string> = {
  leaf: "M5 19c0-8 5-13 14-14 0 9-5 14-13 14M5 19l7-7",
  heart: "M12 20s-8-5-8-11a4.500 4.500 0 0 1 8-2.800A4.500 4.500 0 0 1 20 9c0 6-8 11-8 11z",
  award: "M12 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM8.500 13.500 7 21l5-3 5 3-1.500-7.500",
  globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  phone: "M6 3h4l2 5-2.500 1.500a11 11 0 0 0 5 5L16 12l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 4 6a2 2 0 0 1 2-3z",
  pin: "M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2",
  chat: "M4 5h16v11H9l-5 4z",
};
const Ico = ({ n, className = "h-7 w-7" }: { n: string; className?: string }) => <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={ICON[n] ?? ICON.leaf} /></svg>;
const Arrow = () => <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
const Hero = ({ d, tall }: { d: Obj; tall?: boolean }) => (
  <section className={`relative ${tall ? "h-[60vh]" : "h-[55vh]"} min-h-[400px] overflow-hidden`}>
    {s(d, "heroImage") && <img src={s(d, "heroImage")} alt="" className="absolute inset-0 h-full w-full object-cover" />}
    <div className="absolute inset-0 bg-black/40" />
    <div className="absolute inset-0 flex items-center justify-center px-6 text-center">
      <div className="max-w-xl maison-up">
        <p className="mb-5 text-[11px] uppercase tracking-[0.35em] text-white/80">{s(d, "heroEyebrow")}</p>
        <h1 className="serif mb-5 text-5xl leading-tight text-white text-balance lg:text-6xl">{s(d, "heroTitle")}</h1>
        {s(d, "heroText") && <p className="mx-auto max-w-md text-base font-light leading-relaxed text-white/80">{s(d, "heroText")}</p>}
      </div>
    </div>
  </section>
);
const Cta = ({ d }: { d: Obj }) => (
  <section className="bg-ink px-6 py-20 text-center text-paper"><div className="mx-auto max-w-xl">
    <h2 className="serif mb-6 text-4xl lg:text-5xl">{s(d, "ctaTitle")}</h2>
    <p className="mb-8 text-sm font-light text-paper/70">{s(d, "ctaText")}</p>
    <Link href={href(s(d, "ctaHref"))} className="inline-flex items-center gap-3 bg-paper px-10 py-4 text-[11px] uppercase tracking-[0.25em] text-ink transition-colors hover:bg-(--store-accent) hover:text-paper">{s(d, "ctaLabel")} <Arrow /></Link>
  </div></section>
);

export function MaisonAbout({ d }: { d: Obj }) {
  return (
    <div className="-mx-(--gutter) -mt-px">
      <Hero d={d} />
      <section className="mx-auto max-w-[1200px] px-6 py-16 lg:px-10 lg:py-24"><div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="aspect-[4/5] overflow-hidden"><img src={s(d, "storyImage")} alt="" className="h-full w-full object-cover" /></div>
        <div>
          <p className={`${eyebrow} mb-5`}>{s(d, "storyEyebrow")}</p>
          <h2 className="serif mb-6 text-3xl leading-tight lg:text-4xl">{s(d, "storyTitle")}</h2>
          <div className="space-y-4 text-sm font-light leading-relaxed text-ink/60">{list(d, "story").map((p, i) => <p key={i}>{s(p, "text")}</p>)}</div>
        </div>
      </div></section>
      <section className="bg-paper-2/60"><div className="mx-auto max-w-[1600px] px-6 py-16 lg:px-10 lg:py-24">
        <div className="mb-12 text-center"><p className={`${eyebrow} mb-3`}>{s(d, "valuesEyebrow")}</p><h2 className="serif text-3xl lg:text-4xl">{s(d, "valuesTitle")}</h2></div>
        <div className="mx-auto grid max-w-5xl gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {list(d, "values").map((v, i) => (
            <div key={i} className="border border-ink/10 bg-paper p-8 text-center">
              <span className="mx-auto mb-4 block w-fit text-(--store-accent2)"><Ico n={s(v, "icon")} /></span>
              <h3 className="serif mb-3 text-xl">{s(v, "title")}</h3><p className="text-sm font-light leading-relaxed text-ink/50">{s(v, "text")}</p>
            </div>
          ))}
        </div>
      </div></section>
      <section className="mx-auto max-w-[1200px] px-6 py-16 lg:px-10 lg:py-24"><div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="order-2 lg:order-1">
          <p className={`${eyebrow} mb-5`}>{s(d, "atelierEyebrow")}</p>
          <h2 className="serif mb-6 text-3xl leading-tight lg:text-4xl">{s(d, "atelierTitle")}</h2>
          <p className="mb-6 text-sm font-light leading-relaxed text-ink/60">{s(d, "atelierText")}</p>
          <Link href={href(s(d, "atelierHref"))} className="inline-flex items-center gap-2 border border-ink/30 px-8 py-4 text-[11px] uppercase tracking-[0.2em] transition-colors hover:bg-ink hover:text-paper">{s(d, "atelierLabel")} <Arrow /></Link>
        </div>
        <div className="order-1 aspect-[4/5] overflow-hidden lg:order-2"><img src={s(d, "atelierImage")} alt="" className="h-full w-full object-cover" /></div>
      </div></section>
      <Cta d={d} />
    </div>
  );
}

export function MaisonDiscover({ d }: { d: Obj }) {
  return (
    <div className="-mx-(--gutter) -mt-px">
      <Hero d={d} tall />
      <section className="mx-auto max-w-[1600px] px-6 py-16 lg:px-10 lg:py-24"><div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="aspect-[4/5] overflow-hidden"><img src={s(d, "aboutImage")} alt="" className="h-full w-full object-cover transition-transform duration-[1500ms] hover:scale-105" /></div>
        <div className="lg:pl-8">
          <p className={`${eyebrow} mb-5`}>{s(d, "aboutEyebrow")}</p>
          <h2 className="serif mb-6 text-4xl leading-tight lg:text-5xl">{s(d, "aboutTitle")}</h2>
          {list(d, "about").map((p, i) => <p key={i} className="mb-6 text-base font-light leading-relaxed text-ink/60">{s(p, "text")}</p>)}
          <Link href={href(s(d, "aboutHref"))} className="inline-flex items-center gap-2 border-b border-ink/30 pb-1 text-[11px] uppercase tracking-[0.2em] transition-colors hover:border-(--store-accent) hover:text-(--store-accent)">{s(d, "aboutLabel")} <Arrow /></Link>
        </div>
      </div></section>
      <section id="journal" className="bg-paper-2/60 scroll-mt-40"><div className="mx-auto max-w-[1600px] px-6 py-16 lg:px-10 lg:py-24">
        <div className="mb-12 text-center"><p className={`${eyebrow} mb-3`}>{s(d, "journalEyebrow")}</p><h2 className="serif text-4xl lg:text-5xl">{s(d, "journalTitle")}</h2></div>
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          {list(d, "entries").map((e, i) => (
            <Link key={i} href={href(s(e, "href"))} className="group flex flex-col gap-6 text-left lg:flex-row">
              <div className="aspect-[4/3] shrink-0 overflow-hidden lg:w-1/2"><img src={s(e, "image")} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-[1200ms] group-hover:scale-105" /></div>
              <div className="flex flex-1 flex-col justify-center">
                <p className="mb-2 text-[10px] uppercase tracking-[0.25em] text-(--store-accent)">{s(e, "kind")}</p>
                <h3 className="serif mb-3 text-2xl transition-colors group-hover:text-(--store-accent) lg:text-3xl">{s(e, "title")}</h3>
                <p className="mb-4 text-sm font-light leading-relaxed text-ink/60">{s(e, "text")}</p>
                <span className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.25em] text-ink/60 group-hover:text-(--store-accent)">{s(d, "readLabel") || "Read More"} <Arrow /></span>
              </div>
            </Link>
          ))}
        </div>
      </div></section>
      <section className="mx-auto max-w-[1600px] px-6 py-16 lg:px-10 lg:py-24"><div className="grid gap-10 text-center lg:grid-cols-3 lg:gap-16">
        {list(d, "values").map((v, i) => <div key={i}><h3 className="serif mb-4 text-2xl">{s(v, "title")}</h3><p className="text-sm font-light leading-relaxed text-ink/60">{s(v, "text")}</p></div>)}
      </div></section>
      <Cta d={d} />
    </div>
  );
}

export async function MaisonContact({ d, email, address }: { d: Obj; email: string; address: string }) {
  const { t } = await getT();
  const info = list(d, "info");
  const rows = [...(email ? [{ icon: "mail", label: t("Email"), value: email, sub: s(d, "emailSub") }] : []), ...(address ? [{ icon: "pin", label: t("Address"), value: address.replace(/\s*\n\s*/g, ", "), sub: "" }] : []), ...info];
  return (
    <div className="-mx-(--gutter) -mt-px">
      <div className="border-b border-ink/10 bg-paper-2/40"><div className="mx-auto max-w-[1200px] px-6 py-12 text-center lg:px-10 lg:py-16">
        <span className="mx-auto mb-4 block w-fit text-(--store-accent2)"><Ico n="chat" className="h-8 w-8" /></span>
        <p className={`${eyebrow} mb-3`}>{s(d, "eyebrow")}</p>
        <h1 className="serif mb-4 text-4xl lg:text-5xl">{s(d, "title")}</h1>
        <p className="mx-auto max-w-xl text-base font-light text-ink/60">{s(d, "text")}</p>
      </div></div>
      <div className="mx-auto max-w-[1200px] px-6 py-12 lg:px-10 lg:py-16"><div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2 className="serif mb-6 text-3xl">{s(d, "infoTitle")}</h2>
          <div className="space-y-6">
            {rows.map((r, i) => (
              <div key={i} className="flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center border border-ink/10 bg-paper-2 text-(--store-accent2)"><Ico n={s(r as Obj, "icon")} className="h-5 w-5" /></span>
                <div><p className="mb-1 text-[11px] uppercase tracking-[0.2em] text-ink/45">{s(r as Obj, "label")}</p><p className="text-sm font-light">{s(r as Obj, "value")}</p>{s(r as Obj, "sub") && <p className="mt-0.5 text-[11px] font-light text-ink/45">{s(r as Obj, "sub")}</p>}</div>
              </div>
            ))}
          </div>
          <div className="mt-8 border border-ink/10 bg-paper-2/50 p-6">
            <h3 className="serif mb-3 text-xl">{s(d, "conciergeTitle")}</h3>
            <p className="mb-3 text-sm font-light leading-relaxed text-ink/60">{s(d, "conciergeText")}</p>
            {s(d, "conciergeLabel") && <Link href={href(s(d, "conciergeHref") || "/help")} className="text-[11px] uppercase tracking-[0.2em] text-(--store-accent)">{s(d, "conciergeLabel")}</Link>}
          </div>
        </div>
        <div><h2 className="serif mb-6 text-3xl">{s(d, "formTitle")}</h2><MaisonContactForm /></div>
      </div></div>
    </div>
  );
}
