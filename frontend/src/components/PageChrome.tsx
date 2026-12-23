import Image from "next/image";
import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { LANG_META, langPrefix, type Lang } from "@/i18n/config";
import { getLocalizer } from "@/i18n/paths";
import { getLang, getT } from "@/i18n/server";
import { getAncestors } from "@/lib/cms";
import { breadcrumbLd } from "@/lib/jsonld";
import { withBase } from "@/lib/site";
import type { AnyPage } from "@/lib/types";

export const fmtDate = (d: string | null | undefined, style: "long" | "month" = "long", lang: Lang = "tr") =>
  d
    ? new Intl.DateTimeFormat(LANG_META[lang].intl, style === "month" ? { month: "long", year: "numeric" } : { dateStyle: "long" }).format(
        new Date(d),
      )
    : null;

export async function Breadcrumbs({ page, path, tone = "light" }: { page: AnyPage; path: string; tone?: "light" | "dark" }) {
  const dark = tone === "dark";
  const [lang, t] = await Promise.all([getLang(), getT()]);
  const ancestors = await getAncestors(page.id, lang);
  const items = [{ name: t("Ana sayfa"), path: `${langPrefix(lang)}/` }, ...ancestors, { name: page.title, path }];
  return (
    <>
      <nav
        aria-label={t("Konum")}
        className={dark ? "eyebrow text-stone-700" : "container-x eyebrow pt-10 text-stone-500 md:pt-14"}
      >
        <ol className="flex flex-wrap gap-1">
          {items.map((it, i) => (
            <li key={it.path}>
              {i < items.length - 1 ? (
                <>
                  <Link href={it.path} className={dark ? "hover:text-gilt" : "hover:text-accent"}>{it.name}</Link>
                  <span className={dark ? "mx-2 text-white/25" : "mx-2 text-stone-300"}>/</span>
                </>
              ) : (
                <span aria-current="page" className={dark ? "text-fg" : "text-stone-700"}>{it.name}</span>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd data={breadcrumbLd(items)} />
    </>
  );
}

/**
 * Fotoğraflı sayfa girişi: solda (mobilde üstte) başlık, sağda (mobilde altta) çerçeveli net fotoğraf.
 * Görsel dekoratif değil ama başlıkla aynı bilgiyi taşır: alt metin boş, `priority` (LCP).
 */
export async function PhotoHeader({
  page,
  path,
  title,
  intro,
  image,
  eyebrow,
}: {
  page: AnyPage;
  path: string;
  title: string;
  intro?: string;
  image: { url: string; width: number; height: number };
  eyebrow?: string;
  updated?: string | null;
}) {
  // Editoryal düzen: başlık lacivert zeminde net okunur, fotoğraf karartılmadan altın çerçeveyle yanında (mobilde altında) durur.
  return (
    <header className="relative overflow-hidden bg-night text-fg">
      <div className="container-x pt-8 md:pt-12">
        <Breadcrumbs page={page} path={path} tone="dark" />
      </div>
      <div className="container-x grid gap-9 pb-12 pt-9 md:grid-cols-12 md:items-end md:gap-12 md:pb-20 md:pt-14">
        <div className="md:col-span-6 xl:col-span-7">
          {eyebrow ? (
            <p className="eyebrow rise flex items-center gap-4 text-gilt">
              <span className="h-px w-10 bg-current" aria-hidden="true" />
              {eyebrow}
            </p>
          ) : null}
          <h1 className="display rise mt-5 text-[3rem] font-semibold leading-[0.96] md:text-7xl xl:text-[6rem]">{title}</h1>
          {intro ? <p className="rise rise-2 mt-6 max-w-2xl text-lg leading-relaxed text-stone-700 md:mt-8 md:text-xl">{intro}</p> : null}
        </div>
        {/* Fotoğraf: karartma yok; sağ altta kayık altın çerçeve derinlik verir */}
        <div className="relative md:col-span-6 xl:col-span-5">
          <span className="absolute -bottom-3 -end-3 start-8 top-8 border border-gilt/70 md:-bottom-4 md:-end-4" aria-hidden="true" />
          <div className="relative aspect-[4/3] overflow-hidden bg-raised md:aspect-[4/5] xl:aspect-[5/6]">
            <Image src={withBase(image.url)} alt="" fill priority sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
          </div>
        </div>
      </div>
    </header>
  );
}

/** Kentsel Dönüşüm girişindeki fotoğraf: aynı sokakta eski bina ile yenisi yan yana (dekoratif, yapay zekâ üretimi; proje olarak sunulmaz). */
const KD_HERO_IMAGE = "/decor/kentsel-donusum-eski-yeni.webp";

/**
 * Kentsel Dönüşüm sayfasının girişi: konuyu tek bakışta anlatan canlı fotoğraf (eski bina, yanında yenisi).
 * Mobilde fotoğraf ekranı enine doldurur, başlık alt degradeye oturur; geniş ekranda sayfa ikiye bölünür,
 * fotoğraf sağ yarıyı kenara kadar kaplar. Fotoğraf karartılmaz, yalnız mobilde yazının altına degrade gelir.
 */
export async function ProcessHeader({
  page,
  path,
  title,
  intro,
  steps,
  stepsAnchor,
}: {
  page: AnyPage;
  path: string;
  title: string;
  intro?: string;
  steps: number;
  stepsAnchor: string;
}) {
  const [t, L] = await Promise.all([getT(), getLocalizer()]);
  return (
    <header className="relative bg-night text-fg md:grid md:min-h-[38rem] md:grid-cols-2 xl:min-h-[44rem]">
      <div className="relative aspect-[10/9] w-full overflow-hidden md:order-2 md:aspect-auto md:h-full">
        <Image src={withBase(KD_HERO_IMAGE)} alt="" fill priority sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
        <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-night to-transparent md:hidden" aria-hidden="true" />
      </div>
      <div className="container-x relative -mt-16 flex flex-col pb-10 md:order-1 md:mt-0 md:max-w-none md:justify-center md:py-16 md:ps-12 md:pe-12 xl:ps-16">
        {/* Sayfa yolu: geniş ekranda başlığın üstünde, mobilde düğmelerin altında (ilk ekran fotoğraf ve başlığa kalsın) */}
        <div className="order-last mt-8 md:order-first md:mt-0">
          <Breadcrumbs page={page} path={path} tone="dark" />
        </div>
        <h1 className="display text-[3.4rem] font-semibold leading-[0.92] md:mt-10 md:text-7xl xl:text-[6.25rem]">{title}</h1>
        {intro ? <p className="mt-5 max-w-xl text-lg leading-relaxed text-stone-700 md:mt-7">{intro}</p> : null}
        <div className="mt-6 flex flex-wrap gap-3 md:mt-9">
          <Link href={L("/teklif-al/")} className="btn btn-gilt flex-1 justify-center whitespace-nowrap !px-4 sm:flex-none sm:!px-6">
            {t("Ön analiz iste")}
          </Link>
          <a href={`#${stepsAnchor}`} className="btn btn-outline-light flex-1 justify-center whitespace-nowrap !px-4 sm:flex-none sm:!px-6">
            {t("{n} adımı gör", { n: steps })}
          </a>
        </div>
      </div>
    </header>
  );
}

export function PageHeader({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  updated?: string | null;
  children?: React.ReactNode;
}) {
  return (
    <header className="container-x pb-10 pt-8 md:pb-14 md:pt-12">
      {children}
      <h1 className="display max-w-5xl text-[3.1rem] font-semibold leading-[0.98] md:text-[6rem]">{title}</h1>
      {intro ? <p className="mt-8 max-w-2xl text-lg leading-relaxed text-stone-600 md:text-xl">{intro}</p> : null}
      <div className="mt-8 h-1 w-24 bg-gilt" aria-hidden="true" />
    </header>
  );
}
