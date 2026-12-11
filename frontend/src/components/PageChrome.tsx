import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { getAncestors } from "@/lib/cms";
import { breadcrumbLd } from "@/lib/jsonld";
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
        className={dark ? "eyebrow !text-[10px] text-[#cfc6b6]" : "container-x eyebrow pt-10 !text-[10px] text-stone-500 md:pt-14"}
      >
        <ol className="flex flex-wrap gap-1">
          {items.map((it, i) => (
            <li key={it.path}>
              {i < items.length - 1 ? (
                <>
                  <Link href={it.path} className={dark ? "hover:text-gilt" : "hover:text-brand"}>{it.name}</Link>
                  <span className={dark ? "mx-2 text-white/25" : "mx-2 text-stone-300"}>/</span>
                </>
              ) : (
                <span aria-current="page" className={dark ? "text-[#ede7dc]" : "text-stone-700"}>{it.name}</span>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd data={breadcrumbLd(items)} />
    </>
  );
}

export function PageHeader({
  title,
  intro,
  updated,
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
      <h1 className="display max-w-5xl text-[2.9rem] leading-[1.02] md:text-7xl">{title}</h1>
      {intro ? <p className="mt-8 max-w-2xl text-lg font-light leading-relaxed text-stone-600 md:text-xl">{intro}</p> : null}
      {updated ? (
        <p className="eyebrow mt-8 text-stone-500">
          Son güncelleme · <time dateTime={updated}>{fmtDate(updated)}</time>
        </p>
      ) : null}
      <div className="mt-14 h-px bg-ink/15" aria-hidden="true" />
    </header>
  );
}
