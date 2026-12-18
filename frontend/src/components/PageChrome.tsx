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
