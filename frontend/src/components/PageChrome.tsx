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
 * Fotoğraflı koyu başlık bandı (rakip sitelerdeki sayfa girişi). Breadcrumb bandın içinde, açık tonda.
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
  return (
    <header className="relative isolate overflow-hidden bg-night text-fg">
      <Image src={withBase(image.url)} alt="" fill priority sizes="100vw" className="hero-kenburns -z-10 object-cover" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-night/90 via-night/55 to-transparent" aria-hidden="true" />
      <div className="container-x pb-20 pt-10 md:pb-28 md:pt-14">
        <Breadcrumbs page={page} path={path} tone="dark" />
        <div className="mt-20 max-w-3xl md:mt-28">
          {eyebrow ? <p className="eyebrow rise text-gilt">{eyebrow}</p> : null}
          <h1 className="display rise mt-6 text-[3.2rem] font-semibold leading-[0.96] md:text-[6.5rem]">{title}</h1>
          {intro ? <p className="rise rise-2 mt-8 max-w-2xl text-lg leading-relaxed text-stone-700 md:text-xl">{intro}</p> : null}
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
    <header className="container-x pb-14 pt-10 md:pb-20 md:pt-16">
      {children}
      <h1 className="display max-w-5xl text-[3.1rem] font-semibold leading-[0.98] md:text-[6rem]">{title}</h1>
      {intro ? <p className="mt-8 max-w-2xl text-lg leading-relaxed text-stone-600 md:text-xl">{intro}</p> : null}
      <div className="mt-12 h-1 w-24 bg-gilt" aria-hidden="true" />
    </header>
  );
}
