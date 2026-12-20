import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { langPrefix } from "@/i18n/config";
import { getLocalizer } from "@/i18n/paths";
import { getLang, getT } from "@/i18n/server";
import { breadcrumbLd } from "@/lib/jsonld";
import { KB_BASE, kbByCategory, kbBySlugs, kbEntries, kbFeatured, kbPath, plain } from "@/lib/kb";
import { districtQuestions } from "@/lib/kb/district";

export type Crumb = { name: string; path: string };

/** CMS dışı (koddaki) sayfalar için konum çubuğu + BreadcrumbList. */
export async function Crumbs({ items }: { items: Crumb[] }) {
  const [lang, t, L] = await Promise.all([getLang(), getT(), getLocalizer()]);
  // Öğe yolları Türkçe iç yol olarak verilir; burada dile çevrilir
  const all = [{ name: t("Ana sayfa"), path: `${langPrefix(lang)}/` }, ...items.map((it) => ({ ...it, path: L(it.path) }))];
  return (
    <>
      <nav aria-label={t("Konum")} className="container-x pt-8 text-[15px] text-stone-500 md:pt-12">
        <ol className="flex flex-wrap items-center gap-y-1">
          {all.map((it, i) => (
            <li key={it.path} className="flex items-center">
              {i < all.length - 1 ? (
                <>
                  <Link href={it.path} className="py-1.5 hover:text-gilt">
                    {it.name}
                  </Link>
                  <span className="mx-2.5 text-stone-300" aria-hidden="true">/</span>
                </>
              ) : (
                <span aria-current="page" className="py-1.5 text-stone-700">
                  {it.name}
                </span>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd data={breadcrumbLd(all)} />
    </>
  );
}

/** Kentsel dönüşüm bilgi deposunun alt sayfaları: her alt sayfada ve ana Kentsel Dönüşüm sayfasında aynı şerit. */
export const KD_SECTIONS = [
  { href: "/kentsel-donusum/", label: "Süreç", desc: "Riskli yapı tespitinden iskâna dokuz adım" },
  { href: "/kentsel-donusum/daire-yapilari/", label: "Daire yapılarımız", desc: "Beton, yalıtım, doğrama ve tesisat standartlarımız" },
  { href: "/kentsel-donusum/bilgi-bankasi/", label: "Bilgi bankası", desc: "Ne kadar sürer, ne öderim, kaç metrekare alırım: soru soru cevaplar" },
  { href: "/devlet-destekleri/", label: "Destekler ve kredi", desc: "Yarısı Bizden, 3 milyon TL kredi, muafiyetler" },
  { href: "/kentsel-donusum/hesaplama/", label: "Hesaplama", desc: "Daire kapasitesi, maliyet, destek ve taksit" },
  { href: "/kentsel-donusum/imar-durumu/", label: "İmar durumu", desc: "Ada ve parselle alan, emsal, kat ve harita" },
  { href: "/kentsel-donusum/istanbul/", label: "İlçe rehberleri", desc: "İstanbul'un 39 ilçesi için rehber" },
] as const;

export async function KdSubnav({ current }: { current?: string }) {
  const [t, L] = await Promise.all([getT(), getLocalizer()]);
  return (
    <nav aria-label={t("Kentsel dönüşüm bölümleri")} className="border-y border-white/10 bg-night">
      <ul className="container-x -mx-0 flex snap-x gap-1 overflow-x-auto py-2 [scrollbar-width:none]">
        {KD_SECTIONS.map((s) => {
          const on = s.href === current;
          return (
            <li key={s.href} className="shrink-0 snap-start">
              <Link
                href={L(s.href)}
                aria-current={on ? "page" : undefined}
                className={`flex min-h-12 items-center whitespace-nowrap border-b-2 px-4 text-base font-medium transition-colors ${on ? "border-gilt text-gilt" : "border-transparent text-stone-700 hover:text-gilt"}`}
              >
                {t(s.label)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Ana Kentsel Dönüşüm sayfasında: bilgi deposunun bölümlerine kartlarla giriş. */
export async function KdHub() {
  const [t, L] = await Promise.all([getT(), getLocalizer()]);
  return (
    <section aria-labelledby="bilgi-deposu" className="bg-raised text-fg">
      <div className="container-x py-12 md:py-20">
        <p className="eyebrow text-gilt">{t("Bilgi deposu")}</p>
        <h2 id="bilgi-deposu" className="display mt-4 max-w-3xl text-[2.2rem] leading-[1.06] md:text-5xl">
          {t("Kentsel dönüşümde aradığınız her şey,")} <em className="text-gilt">{t("tek yerde.")}</em>
        </h2>
        <ul className="mt-7 grid gap-2.5 sm:grid-cols-2 md:mt-12 md:gap-3 lg:grid-cols-3">
          {KD_SECTIONS.slice(1).map((s, i) => (
            <li key={s.href}>
              {/* Mobilde sıkı satır (numara, ad, ok): sayfa uzamasın; geniş ekranda açıklamalı kart */}
              <Link href={L(s.href)} className="group flex h-full items-center gap-4 border border-white/15 bg-ground px-5 py-4 transition-colors hover:border-gilt md:flex-col md:items-stretch md:gap-0 md:p-7">
                <span className="eyebrow text-stone-500">{String(i + 1).padStart(2, "0")}</span>
                <span className="display flex-1 text-2xl leading-tight md:mt-3 md:flex-none md:text-[1.75rem]">{t(s.label)}</span>
                <span className="mt-2 hidden text-[17px] leading-relaxed text-stone-600 md:block">{t(s.desc)}</span>
                <span className="text-base font-medium text-gilt md:mt-auto md:pt-5" aria-hidden="true">
                  <span className="hidden md:inline">{t("İncele")} </span>
                  <span className="dir-arrow inline-block transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1">→</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/**
 * Bilgi bankasını öne çıkaran soru listesi: ana sayfa, Kentsel Dönüşüm, SSS ve ilçe rehberlerinde.
 * `district` verilirse başlık ilçe adıyla kurulur; cevaplar her ilçede aynı mevzuata dayanır.
 */
export async function KbQuestions({
  district,
  limit = 6,
  tone = "tone-ivory",
  slugs,
  title,
  lead,
}: {
  district?: string;
  limit?: number;
  tone?: string;
  /** Verilirse öne çıkanlar yerine bu maddeler gösterilir. */
  slugs?: string[];
  title?: string;
  lead?: string;
}) {
  const [lang, t, L] = await Promise.all([getLang(), getT(), getLocalizer()]);
  const items = slugs ? kbBySlugs(slugs, lang).slice(0, limit) : kbFeatured(limit, lang);
  if (!items.length) return null;
  const total = kbEntries(lang).length;
  const d = district ? t(district) : "";
  return (
    <section aria-labelledby="kb-sorular" className={`${tone} bg-ground text-fg`}>
      <div className="container-x py-12 md:py-20">
        <p className="eyebrow text-accent">{t("Bilgi bankası")}</p>
        <h2 id="kb-sorular" className="display mt-4 max-w-3xl text-[2.2rem] font-semibold leading-[1.06] md:text-5xl">
          {title ?? (district ? t("{d} kentsel dönüşümünde en çok sorulanlar", { d }) : t("Kentsel dönüşümde en çok sorulanlar"))}
        </h2>
        <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-stone-700 md:text-lg">
          {lead
            ? lead
            : district
            ? t("Kurallar İstanbul'un her ilçesinde aynıdır; {d} için değişen, parselin imar durumu ve belediye işlemleridir. Cevaplar 6306 sayılı Kanun'a ve Bakanlık kaynaklarına dayanır.", { d })
            : t("Ne kadar sürer, para öder miyim, kaç metrekare daire alırım? Cevapları 6306 sayılı Kanun'a ve Bakanlık kaynaklarına dayanarak yazdık.")}
        </p>
        <ul className="mt-8 grid gap-3 md:mt-10 md:grid-cols-2 md:gap-4">
          {/* Mobilde ilk 4 soru; kalanı alttaki "Tüm sorular" düğmesinde (uzun sayfa şikâyeti) */}
          {items.map((e, i) => (
            <li key={e.slug} className={i >= 4 ? "hidden md:block" : ""}>
              <Link href={L(kbPath(e.slug))} className="group flex h-full flex-col border hairline bg-surface p-6 transition-colors hover:border-gilt md:p-7">
                <h3 className="display text-[1.6rem] leading-tight md:text-[1.75rem]">{e.title}</h3>
                <p className="mt-3 line-clamp-3 text-[17px] leading-relaxed text-stone-700 md:line-clamp-none">{plain(e.summary)}</p>
                <span className="mt-auto pt-4 text-base font-medium text-accent" aria-hidden="true">
                  {t("Devamını oku")} <span className="dir-arrow inline-block transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1">→</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href={L(`${KB_BASE}/`)} className="btn btn-gilt mt-8">
          {t("Tüm sorular ve cevaplar ({n})", { n: total })} <span className="dir-arrow" aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}

/** İlçe rehberi: ilçe adıyla sorulan sorular ve kısa cevapları (FAQPage verisi sayfadaki bu metinden üretilir). */
export async function DistrictQuestions({ district }: { district: string }) {
  const [lang, t, L] = await Promise.all([getLang(), getT(), getLocalizer()]);
  const items = districtQuestions(district, lang);
  const d = t(district);
  return (
    <section aria-labelledby="ilce-sorular" className="tone-ivory bg-ground text-fg">
      <div className="container-x py-12 md:py-20">
        <p className="eyebrow text-accent">{t("{d} · soru ve cevap", { d })}</p>
        <h2 id="ilce-sorular" className="display mt-4 max-w-3xl text-[2.2rem] font-semibold leading-[1.06] md:text-5xl">
          {t("{d} ilçesinde kentsel dönüşüm: en çok sorulanlar", { d })}
        </h2>
        <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-stone-700 md:text-lg">
          {t("Kurallar İstanbul'un her ilçesinde aynıdır; {d} için değişen, başvurulacak belediye ve parselin imar durumudur.", { d })}
        </p>
        <dl className="mt-8 grid gap-3 md:mt-10 md:grid-cols-2 md:gap-4">
          {items.map((it) => (
            <div key={it.q} className="flex h-full flex-col border hairline bg-surface p-6 md:p-7">
              <dt>
                <h3 className="display text-[1.6rem] leading-tight md:text-[1.75rem]">{it.q}</h3>
              </dt>
              <dd className="mt-3 flex grow flex-col text-[17px] leading-relaxed text-stone-700">
                <p>{it.a}</p>
                <Link href={L(it.more.path)} className="mt-auto inline-flex min-h-11 items-center pt-3 text-base font-medium text-accent hover:underline">
                  {it.more.label} <span className="dir-arrow ms-1.5" aria-hidden="true">→</span>
                </Link>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/** Tüm bilgi bankası soruları, konu başlıklarına göre (SSS sayfası ve site içi bağlantı ağı). */
export async function KbIndex({ tone = "tone-ivory" }: { tone?: string }) {
  const [lang, t, L] = await Promise.all([getLang(), getT(), getLocalizer()]);
  const groups = kbByCategory(lang);
  if (!groups.length) return null;
  const total = groups.reduce((n, g) => n + g.entries.length, 0);
  return (
    <section aria-labelledby="kb-dizin" className={`${tone} bg-ground text-fg`}>
      <div className="container-x py-12 md:py-20">
        <p className="eyebrow text-accent">{t("Bilgi bankası")}</p>
        <h2 id="kb-dizin" className="display mt-4 max-w-3xl text-[2.2rem] font-semibold leading-[1.06] md:text-5xl">
          {t("Konu konu tüm sorular ({n})", { n: total })}
        </h2>
        <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-stone-700 md:text-lg">
          {t("Aradığınız soru yukarıda yoksa buradan bulun. Her cevap 6306 sayılı Kanun'a ve Bakanlık kaynaklarına dayanır; kaynaklar maddenin sonundadır.")}
        </p>
        <div className="mt-8 grid gap-x-12 gap-y-10 md:mt-12 md:grid-cols-2">
          {groups.map((g) => (
            <div key={g.key}>
              <h3 className="display border-b hairline pb-3 text-[1.7rem] leading-tight">{t(g.label)}</h3>
              <ul>
                {g.entries.map((e) => (
                  <li key={e.slug} className="border-b hairline">
                    <Link href={L(kbPath(e.slug))} className="group flex min-h-12 items-center justify-between gap-4 py-3 text-[17px] leading-snug text-fg hover:text-accent">
                      {e.title}
                      <span className="dir-arrow shrink-0 text-accent transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" aria-hidden="true">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <Link href={L(`${KB_BASE}/`)} className="btn btn-gilt mt-10">
          {t("Bilgi bankasında ara")} <span className="dir-arrow" aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}

/** Alt bilgide: bilgi bankasına kısa yol (dört soru + tümü). */
export async function KbFooterLinks() {
  const [lang, t, L] = await Promise.all([getLang(), getT(), getLocalizer()]);
  const items = kbFeatured(4, lang);
  if (!items.length) return null;
  return (
    <nav aria-label={t("Bilgi bankası")} className="border-b border-white/10">
      <div className="container-x py-9 md:flex md:items-start md:gap-14 md:py-12">
        <div className="md:w-1/3">
          <p className="eyebrow text-gilt">{t("Bilgi bankası")}</p>
          <p className="display mt-3 text-[1.9rem] leading-tight text-fg md:text-4xl">{t("Kentsel dönüşümde merak ettikleriniz")}</p>
          <Link href={L(`${KB_BASE}/`)} className="link-line mt-4 text-gilt">
            {t("Tüm sorular ve cevaplar")} <span className="dir-arrow" aria-hidden="true">→</span>
          </Link>
        </div>
        <ul className="mt-5 text-[17px] md:mt-0 md:grid md:flex-1 md:grid-cols-2 md:gap-x-10">
          {items.map((e) => (
            <li key={e.slug} className="border-t border-white/10">
              <Link href={L(kbPath(e.slug))} className="flex min-h-12 items-center justify-between gap-4 py-3 leading-snug text-stone-700 hover:text-gilt">
                {e.title}
                <span className="dir-arrow text-gilt" aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}

/**
 * Her bilgi sayfasının sonunda: bilgilendirme notu + ön analiz çağrısı.
 * Mobilde yalnız not görünür: hemen altındaki alt bilgi bandı aynı çağrıyı zaten yapar (çift çağrı olmasın).
 */
export async function KbFooterCta() {
  const [t, L] = await Promise.all([getT(), getLocalizer()]);
  return (
    <section className="bg-night text-fg">
      <div className="container-x flex flex-col gap-6 py-8 md:flex-row md:items-center md:justify-between md:py-16">
        <div>
          <p className="display hidden text-3xl leading-tight md:block md:text-4xl">{t("Binanız için durumu birlikte netleştirelim.")}</p>
          <p className="max-w-xl text-[17px] text-stone-600 md:mt-3">
            {t("Bu sayfalar genel bilgilendirme amaçlıdır, hukuki danışmanlık yerine geçmez. Binanıza özgü değerlendirme için ücretsiz ön analiz isteyin.")}
          </p>
        </div>
        <Link href={L("/teklif-al/")} className="btn btn-gilt hidden shrink-0 md:inline-flex">
          {t("Ücretsiz ön analiz")} <span className="dir-arrow" aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}
