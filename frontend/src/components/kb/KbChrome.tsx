import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { breadcrumbLd } from "@/lib/jsonld";
import { KB_BASE, kbEntries, kbFeatured, kbPath, plain } from "@/lib/kb";

export type Crumb = { name: string; path: string };

/** CMS dışı (koddaki) sayfalar için konum çubuğu + BreadcrumbList. */
export function Crumbs({ items }: { items: Crumb[] }) {
  const all = [{ name: "Ana sayfa", path: "/" }, ...items];
  return (
    <>
      <nav aria-label="Konum" className="container-x pt-8 text-[15px] text-stone-500 md:pt-12">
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
  { href: "/kentsel-donusum/#hesaplama", label: "Hesaplama", desc: "Daire kapasitesi, maliyet, destek ve taksit" },
  { href: "/kentsel-donusum/istanbul/", label: "İlçe rehberleri", desc: "İstanbul'un 39 ilçesi için rehber" },
] as const;

export function KdSubnav({ current }: { current?: string }) {
  return (
    <nav aria-label="Kentsel dönüşüm bölümleri" className="border-y border-white/10 bg-night">
      <ul className="container-x -mx-0 flex snap-x gap-1 overflow-x-auto py-2 [scrollbar-width:none]">
        {KD_SECTIONS.map((s) => {
          const on = s.href === current;
          return (
            <li key={s.href} className="shrink-0 snap-start">
              <Link
                href={s.href}
                aria-current={on ? "page" : undefined}
                className={`flex min-h-12 items-center whitespace-nowrap border-b-2 px-4 text-base font-medium transition-colors ${on ? "border-gilt text-gilt" : "border-transparent text-stone-700 hover:text-gilt"}`}
              >
                {s.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Ana Kentsel Dönüşüm sayfasında: bilgi deposunun bölümlerine kartlarla giriş. */
export function KdHub() {
  return (
    <section aria-labelledby="bilgi-deposu" className="bg-raised text-fg">
      <div className="container-x py-12 md:py-20">
        <p className="eyebrow text-gilt">Bilgi deposu</p>
        <h2 id="bilgi-deposu" className="display mt-4 max-w-3xl text-[2.2rem] leading-[1.06] md:text-5xl">
          Kentsel dönüşümde aradığınız her şey, <em className="text-gilt">tek yerde.</em>
        </h2>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 md:mt-12">
          {KD_SECTIONS.slice(1).map((s, i) => (
            <li key={s.href}>
              <Link href={s.href} className="group flex h-full flex-col border border-white/15 bg-ground p-6 transition-colors hover:border-gilt md:p-7">
                <span className="eyebrow text-stone-500">{String(i + 1).padStart(2, "0")}</span>
                <span className="display mt-3 text-[1.75rem] leading-tight">{s.label}</span>
                <span className="mt-2 text-[17px] leading-relaxed text-stone-600">{s.desc}</span>
                <span className="mt-auto pt-5 text-base font-medium text-gilt" aria-hidden="true">
                  İncele <span className="inline-block transition-transform group-hover:translate-x-1">→</span>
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
export function KbQuestions({ district, limit = 6, tone = "tone-ivory" }: { district?: string; limit?: number; tone?: string }) {
  const items = kbFeatured(limit);
  if (!items.length) return null;
  const total = kbEntries().length;
  return (
    <section aria-labelledby="kb-sorular" className={`${tone} bg-ground text-fg`}>
      <div className="container-x py-12 md:py-20">
        <p className="eyebrow text-accent">Bilgi bankası</p>
        <h2 id="kb-sorular" className="display mt-4 max-w-3xl text-[2.2rem] font-semibold leading-[1.06] md:text-5xl">
          {district ? `${district} kentsel dönüşümünde en çok sorulanlar` : "Kentsel dönüşümde en çok sorulanlar"}
        </h2>
        <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-stone-700 md:text-lg">
          {district
            ? `Kurallar İstanbul'un her ilçesinde aynıdır; ${district} için değişen, parselin imar durumu ve belediye işlemleridir. Cevaplar 6306 sayılı Kanun'a ve Bakanlık kaynaklarına dayanır.`
            : "Ne kadar sürer, para öder miyim, kaç metrekare daire alırım? Cevapları 6306 sayılı Kanun'a ve Bakanlık kaynaklarına dayanarak yazdık."}
        </p>
        <ul className="mt-8 grid gap-3 md:mt-10 md:grid-cols-2 md:gap-4">
          {items.map((e) => (
            <li key={e.slug}>
              <Link href={kbPath(e.slug)} className="group flex h-full flex-col border hairline bg-surface p-6 transition-colors hover:border-gilt md:p-7">
                <h3 className="display text-[1.6rem] leading-tight md:text-[1.75rem]">{e.title}</h3>
                <p className="mt-3 text-[17px] leading-relaxed text-stone-700">{plain(e.summary)}</p>
                <span className="mt-auto pt-4 text-base font-medium text-accent" aria-hidden="true">
                  Devamını oku <span className="inline-block transition-transform group-hover:translate-x-1">→</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href={`${KB_BASE}/`} className="btn btn-gilt mt-8">
          Tüm sorular ve cevaplar ({total}) <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}

/** Alt bilgide: bilgi bankasına kısa yol (dört soru + tümü). */
export function KbFooterLinks() {
  const items = kbFeatured(4);
  if (!items.length) return null;
  return (
    <nav aria-label="Bilgi bankası" className="border-b border-white/10">
      <div className="container-x py-9 md:flex md:items-start md:gap-14 md:py-12">
        <div className="md:w-1/3">
          <p className="eyebrow text-gilt">Bilgi bankası</p>
          <p className="display mt-3 text-[1.9rem] leading-tight text-fg md:text-4xl">Kentsel dönüşümde merak ettikleriniz</p>
          <Link href={`${KB_BASE}/`} className="link-line mt-4 text-gilt">
            Tüm sorular ve cevaplar <span aria-hidden="true">→</span>
          </Link>
        </div>
        <ul className="mt-5 text-[17px] md:mt-0 md:grid md:flex-1 md:grid-cols-2 md:gap-x-10">
          {items.map((e) => (
            <li key={e.slug} className="border-t border-white/10">
              <Link href={kbPath(e.slug)} className="flex min-h-12 items-center justify-between gap-4 py-3 leading-snug text-stone-700 hover:text-gilt">
                {e.title}
                <span className="text-gilt" aria-hidden="true">→</span>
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
export function KbFooterCta() {
  return (
    <section className="bg-night text-fg">
      <div className="container-x flex flex-col gap-6 py-8 md:flex-row md:items-center md:justify-between md:py-16">
        <div>
          <p className="display hidden text-3xl leading-tight md:block md:text-4xl">Binanız için durumu birlikte netleştirelim.</p>
          <p className="max-w-xl text-[17px] text-stone-600 md:mt-3">
            Bu sayfalar genel bilgilendirme amaçlıdır, hukuki danışmanlık yerine geçmez. Binanıza özgü değerlendirme için ücretsiz ön
            analiz isteyin.
          </p>
        </div>
        <Link href="/teklif-al/" className="btn btn-gilt hidden shrink-0 md:inline-flex">
          Ücretsiz ön analiz <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}
