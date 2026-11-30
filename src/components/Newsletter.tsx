import { getT } from "@/lib/i18n/server";
import { SubscribeForm } from "@/components/SubscribeForm";

export async function Newsletter({ blurb, luxe = false }: { blurb: string; luxe?: boolean }) {
  const { t } = await getT();
  if (luxe) return (
    <section id="newsletter" aria-labelledby="nl-h" className="theme-dark bg-(--store-dark) px-(--gutter) py-20 text-center">
      <div className="mx-auto max-w-xl">
        <p className="text-[11px] uppercase tracking-[0.3em] text-(--store-accent2)">{t("Join the Maison")}</p>
        <h2 id="nl-h" className="display mt-4 text-4xl normal-case sm:text-5xl">{t("Stay in Touch")}</h2>
        <p className="mx-auto mt-4 max-w-md text-sm font-light text-ink/70">{blurb}</p>
        <div className="mx-auto mt-8 max-w-md text-left"><SubscribeForm idPrefix="nl" /></div>
      </div>
    </section>
  );
  return (
    <section id="newsletter" aria-labelledby="nl-h" className="bg-bolt text-(--color-on-accent)">
      <div className="grid gap-8 px-(--gutter) py-14 md:grid-cols-2 md:items-center">
        <div>
          <h2 id="nl-h" className="display text-[clamp(2rem,4vw,3.5rem)]">{t("First access to every drop")}</h2>
          <p className="mt-4 max-w-md text-lg">{blurb}</p>
        </div>
        <div>
          <SubscribeForm idPrefix="nl" />
          <p className="mt-3 max-w-xl text-sm">{t("We’ll only email you about new releases. Unsubscribe any time.")}</p>
        </div>
      </div>
    </section>
  );
}
