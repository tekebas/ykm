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

export async function Breadcrumbs({ page, path }: { page: AnyPage; path: string }) {
  const ancestors = await getAncestors(page.id);
  const items = [{ name: "Ana sayfa", path: "/" }, ...ancestors, { name: page.title, path }];
  return (
    <>
      <nav aria-label="Konum" className="mx-auto max-w-6xl px-4 pt-6 text-sm text-stone-500">
        <ol className="flex flex-wrap gap-1">
          {items.map((it, i) => (
            <li key={it.path}>
              {i < items.length - 1 ? (
                <>
                  <Link href={it.path} className="hover:text-brand">{it.name}</Link>
                  <span className="mx-1">/</span>
                </>
              ) : (
                <span aria-current="page" className="text-stone-700">{it.name}</span>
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
    <header className="mx-auto max-w-6xl px-4 pb-4 pt-6">
      {children}
      <h1 className="text-3xl font-bold text-stone-900 md:text-4xl">{title}</h1>
      {intro ? <p className="mt-4 max-w-3xl text-lg text-stone-700">{intro}</p> : null}
      {updated ? (
        <p className="mt-2 text-sm text-stone-500">
          Son güncelleme: <time dateTime={updated}>{fmtDate(updated)}</time>
        </p>
      ) : null}
    </header>
  );
}
