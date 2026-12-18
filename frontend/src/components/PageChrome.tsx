import Image from "next/image";
import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { getAncestors } from "@/lib/cms";
import { breadcrumbLd } from "@/lib/jsonld";
import { withBase } from "@/lib/site";
import type { AnyPage } from "@/lib/types";

export const fmtDate = (d: string | null | undefined, style: "long" | "month" = "long") =>
  d
    ? new Intl.DateTimeFormat("tr-TR", style === "month" ? { month: "long", year: "numeric" } : { dateStyle: "long" }).format(
        new Date(d),
      )
    : null;

export async function Breadcrumbs({ page, path, tone = "light" }: { page: AnyPage; path: string; tone?: "light" | "dark" }) {
  const dark = tone === "dark";
  const ancestors = await getAncestors(page.id);
  const items = [{ name: "Ana sayfa", path: "/" }, ...ancestors, { name: page.title, path }];
  return (
    <>
      <nav
        aria-label="Konum"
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
          <span className="absolute -bottom-3 -right-3 left-8 top-8 border border-gilt/70 md:-bottom-4 md:-right-4" aria-hidden="true" />
          <div className="relative aspect-[4/3] overflow-hidden bg-raised md:aspect-[4/5] xl:aspect-[5/6]">
            <Image src={withBase(image.url)} alt="" fill priority sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
          </div>
        </div>
      </div>
    </header>
  );
}

/**
 * Kentsel Dönüşüm sayfasının girişi. Konunun en tanıdık şeyiyle açılır: tespitten tapuya giden adımlar,
 * bir mimar cetveli gibi fotoğrafın altına dizilir (numaralar gerçek sırayı gösterir, her biri ilgili adıma iner).
 * Fotoğraf karartılmaz; başlık ve çağrılar lacivert zeminde durur.
 */
export async function ProcessHeader({
  page,
  path,
  title,
  intro,
  image,
  steps,
  stepsAnchor,
}: {
  page: AnyPage;
  path: string;
  title: string;
  intro?: string;
  image: { url: string; width: number; height: number };
  steps: string[];
  stepsAnchor: string;
}) {
  return (
    <header className="bg-night text-fg">
      <div className="container-x pt-8 md:pt-12">
        <Breadcrumbs page={page} path={path} tone="dark" />
      </div>
      <div className="container-x grid gap-6 pb-8 pt-7 md:grid-cols-12 md:items-end md:gap-12 md:pb-14 md:pt-12">
        <div className="md:col-span-7">
          <h1 className="display text-[3.1rem] font-semibold leading-[0.95] md:text-7xl xl:text-[6.25rem]">{title}</h1>
        </div>
        <div className="md:col-span-5">
          {/* Geniş ekranda giriş metni başlığın yanında; mobilde fotoğraf ve cetvelden sonra gelir (ilk ekran metne boğulmasın) */}
          {intro ? <p className="hidden max-w-xl text-lg leading-relaxed text-stone-700 md:block">{intro}</p> : null}
          <div className="flex gap-3 md:mt-6">
            <Link href="/teklif-al/" className="btn btn-gilt flex-1 justify-center whitespace-nowrap !px-4 sm:flex-none sm:!px-5">
              Ön analiz iste
            </Link>
            <a href={`#${stepsAnchor}`} className="btn btn-outline-light flex-1 justify-center whitespace-nowrap !px-4 sm:flex-none sm:!px-5">
              {steps.length} adımı gör
            </a>
          </div>
        </div>
      </div>
      {/* Fotoğraf tam genişlikte ve net; cetvel alt kenarına biner */}
      <div className="relative">
        <div className="relative aspect-[3/2] w-full overflow-hidden bg-raised md:aspect-[21/8]">
          <Image src={withBase(image.url)} alt="" fill priority sizes="100vw" className="object-cover" />
        </div>
        <nav aria-label="Dönüşümün adımları" className="container-x relative -mt-10 md:-mt-14">
          <ol className="kd-ruler -mx-6 flex snap-x overflow-x-auto bg-ground px-6 [scrollbar-width:none] md:mx-0 md:grid md:overflow-visible md:px-0" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
            {steps.map((s, i) => (
              <li key={s} className="w-[9.5rem] shrink-0 snap-start md:w-auto">
                <a href={`#${stepsAnchor}`} className="group flex h-full min-h-28 flex-col border-l border-gilt px-3 pb-4 pt-6 transition-colors hover:bg-raised md:px-4 md:pb-6 md:pt-8">
                  <span className="display text-3xl font-semibold leading-none text-gilt md:text-4xl">{i + 1}</span>
                  <span className="mt-2 text-[15px] leading-snug text-stone-800 group-hover:text-fg md:text-base">{s}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </div>
      {intro ? <p className="container-x pb-10 pt-7 text-lg leading-relaxed text-stone-700 md:hidden">{intro}</p> : <div className="h-8 md:hidden" aria-hidden="true" />}
      <div className="hidden h-12 md:block" aria-hidden="true" />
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
