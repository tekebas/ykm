import Link from "next/link";

import { getLocalizer } from "@/i18n/paths";
import { getT } from "@/i18n/server";
import { BRAND_STATEMENT, FOUNDING, SUB_BRANDS } from "@/lib/brands";

/** "Markalarımız": YKM ve Bir İstanbul Yapı, Kanca İnşaat'ın kuruluşları olarak sunulur. */
export async function Brands({ headingLevel = "h2" }: { headingLevel?: "h2" | "h3" }) {
  const H = headingLevel;
  const t = await getT();
  return (
    <section id="markalarimiz" aria-labelledby="markalarimiz-baslik" data-tone="sand" className="sec tone-ivory scroll-mt-20 bg-raised text-fg">
      <div className="container-x py-12 md:py-16">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <p className="eyebrow text-gilt">{t("Markalarımız")}</p>
            <H id="markalarimiz-baslik" className="display mt-4 text-[2.4rem] font-semibold leading-[1.02] md:text-6xl">
              {t("Tek çatı,")} <em className="text-gilt">Kanca İnşaat.</em>
            </H>
            <p className="mt-6 border-s-2 border-gilt ps-5 text-xl font-medium leading-snug text-fg md:text-2xl">{t(BRAND_STATEMENT)}</p>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-stone-600">
              {t("YKM ve Bir İstanbul Yapı, {year}'den bugüne süren Kanca İnşaat tecrübesinin iki markasıdır. Hangi markamızla tanışmış olursanız olun, karşınızdaki ekip ve sorumluluk aynıdır.", { year: FOUNDING.year })}
            </p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:col-span-7 lg:gap-6">
            {SUB_BRANDS.map((b) => (
              <li key={b.key} className="flex flex-col border-t-4 border-gilt bg-surface p-6 shadow-[0_30px_60px_-40px_rgb(15_22_64/0.5)] transition-transform duration-500 hover:-translate-y-1.5 md:p-8">
                <p className="eyebrow text-stone-500">{t(b.role)}</p>
                <p className="display mt-4 text-4xl font-semibold leading-none md:text-5xl">{b.name}</p>
                <p className="mt-4 text-[17px] leading-relaxed text-stone-600">{t(b.description)}</p>
                <p className="mt-auto flex items-center gap-3 pt-6 text-base text-stone-500">
                  <span className="h-px w-8 bg-gilt" aria-hidden="true" />
                  Kanca İnşaat
                </p>
                {b.url ? (
                  <a href={b.url} rel="noopener" className="link-line mt-3 self-start text-gilt">
                    {b.url.replace(/^https?:\/\//, "")} <span aria-hidden="true">↗</span>
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** Ana sayfa için kısa tarihçe: tam metin Hakkımızda'da (panelden düzenlenir). */
export async function HistoryTeaser() {
  const [t, L] = await Promise.all([getT(), getLocalizer()]);
  return (
    <section aria-labelledby="tarihce-ozet" className="tone-navy relative overflow-hidden bg-raised text-fg">
      <div className="container-x grid gap-8 py-12 md:py-16 lg:grid-cols-12 lg:items-center lg:gap-12">
        <p className="display text-[6.5rem] font-semibold leading-none text-gilt [font-variant-numeric:lining-nums] md:text-[11rem] lg:col-span-5 xl:text-[13rem]" aria-hidden="true">
          {FOUNDING.year}
        </p>
        <div className="lg:col-span-7">
          <p className="eyebrow text-gilt">{t("Tarihçemiz")}</p>
          <h2 id="tarihce-ozet" className="display mt-4 text-[2.4rem] font-semibold leading-[1.02] md:text-6xl">
            {t("İki nesildir")} <em className="text-gilt">{t("İstanbul'da yuva kuruyoruz.")}</em>
          </h2>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-stone-700">
            {t(
              "{year} yılında kurucumuz {founder} tarafından bir aile şirketi olarak temelleri atılan Kanca İnşaat, bugün 2. nesil temsilcimiz {leader} ile {partner} tarafından yürütülmektedir. Bağcılar, Bahçelievler, Esenyurt ve Beylikdüzü başta olmak üzere İstanbul'un çeşitli bölgelerinde binlerce aileyi ev sahibi yaptık.",
              { year: FOUNDING.year, founder: FOUNDING.founder, leader: FOUNDING.leader, partner: FOUNDING.partner },
            )}
          </p>
          <Link href={L("/hakkimizda/#tarihce")} className="link-line mt-6 text-fg">
            {t("Hikâyemizin tamamı")} <span className="dir-arrow" aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
