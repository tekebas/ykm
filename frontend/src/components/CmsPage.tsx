import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { StreamField } from "@/components/blocks/StreamField";
import { RichText } from "@/components/blocks/RichText";
import { JsonLd } from "@/components/JsonLd";
import { getAncestors, getPageByPath, listPages, pageType, toPath } from "@/lib/cms";
import { articleLd, breadcrumbLd, faqLd, serviceLd } from "@/lib/jsonld";
import type {
  AnyPage,
  DistrictGuidePage,
  DistrictIndexPage,
  FlexPage,
  HomePage,
  NeighbourhoodGuidePage,
  ProjectIndexPage,
  ProjectPage,
} from "@/lib/types";

const fmtDate = (d: string | null) =>
  d ? new Intl.DateTimeFormat("tr-TR", { dateStyle: "long" }).format(new Date(d)) : null;

async function Breadcrumbs({ page, path }: { page: AnyPage; path: string }) {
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

function PageHeader({ title, intro, updated }: { title: string; intro?: string; updated?: string | null }) {
  return (
    <header className="mx-auto max-w-6xl px-4 pb-4 pt-6">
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

const hasHero = (blocks: { type: string }[]) => blocks[0]?.type === "hero";

export async function CmsPage({ path, page: given }: { path: string; page?: AnyPage }) {
  const page = given ?? (await getPageByPath(path));
  if (!page) notFound();
  const type = pageType(page);

  switch (type) {
    case "HomePage": {
      const p = page as HomePage;
      return (
        <>
          {!hasHero(p.body) ? <h1 className="sr-only">{p.title}</h1> : null}
          <StreamField blocks={p.body} />
          <JsonLd data={faqLd(p.body)} />
        </>
      );
    }
    case "FlexPage": {
      const p = page as FlexPage;
      const heroFirst = hasHero(p.body);
      return (
        <>
          <Breadcrumbs page={p} path={path} />
          {!heroFirst ? <PageHeader title={p.title} intro={p.intro} updated={p.last_reviewed} /> : null}
          <StreamField blocks={p.body} hasH1={!heroFirst} />
          <JsonLd
            data={[
              faqLd(p.body),
              p.schema_type === "Service" ? serviceLd({ name: p.title, description: p.intro, path }) : null,
            ]}
          />
        </>
      );
    }
    case "ProjectIndexPage": {
      const p = page as ProjectIndexPage;
      const projects = await listPages(
        { type: "pages.ProjectPage", child_of: String(p.id), fields: "status,summary,cover_thumb,district", order: "-first_published_at" },
        ["type:ProjectPage"],
      );
      const groups = [
        { key: "ongoing", label: "Devam eden projeler" },
        { key: "completed", label: "Tamamlanan projeler" },
        { key: "planned", label: "Planlanan projeler" },
      ];
      return (
        <>
          <Breadcrumbs page={p} path={path} />
          <PageHeader title={p.title} />
          {p.intro ? <div className="mx-auto max-w-6xl px-4"><RichText html={p.intro} /></div> : null}
          {groups.map((g) => {
            const items = (projects?.items ?? []).filter((x) => x.status === g.key);
            if (!items.length) return null;
            return (
              <section key={g.key} className="mx-auto max-w-6xl px-4 py-8">
                <h2 className="mb-4 text-2xl font-bold">{g.label}</h2>
                <ul className="grid gap-6 md:grid-cols-3">
                  {items.map((x) => {
                    const thumb = x.cover_thumb as ProjectPage["cover_thumb"];
                    return (
                      <li key={x.id} className="overflow-hidden rounded-lg border border-stone-200">
                        <Link href={toPath(x.meta.html_url) ?? "#"}>
                          {thumb ? <Image src={thumb.url} alt={thumb.alt} width={thumb.width} height={thumb.height} className="aspect-[16/10] object-cover" /> : null}
                          <div className="p-4">
                            <h3 className="font-semibold">{x.title}</h3>
                            <p className="mt-1 text-sm text-stone-700">{String(x.summary ?? "")}</p>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </>
      );
    }
    case "ProjectPage": {
      const p = page as ProjectPage;
      const facts = [
        ["Durum", { ongoing: "Devam ediyor", completed: "Tamamlandı", planned: "Planlanıyor" }[p.status]],
        ["İlçe", p.district?.name],
        ["Bağımsız bölüm", p.unit_count],
        ["Kat", p.floor_count],
        ["Başlangıç", fmtDate(p.started_on)],
        ["Teslim", fmtDate(p.delivered_on)],
      ].filter(([, v]) => v !== null && v !== undefined && v !== "");
      return (
        <>
          <Breadcrumbs page={p} path={path} />
          <PageHeader title={p.title} intro={p.summary} />
          {p.cover_image ? (
            <div className="mx-auto max-w-6xl px-4">
              <Image src={p.cover_image.url} alt={p.cover_image.alt} width={p.cover_image.width} height={p.cover_image.height} priority sizes="(min-width: 1152px) 1152px, 100vw" className="rounded-xl" />
            </div>
          ) : null}
          <dl className="mx-auto mt-8 grid max-w-6xl grid-cols-2 gap-4 px-4 md:grid-cols-6">
            {facts.map(([k, v]) => (
              <div key={String(k)}>
                <dt className="text-xs uppercase text-stone-500">{k}</dt>
                <dd className="font-semibold">{String(v)}</dd>
              </div>
            ))}
          </dl>
          <StreamField blocks={p.gallery} hasH1 />
          <StreamField blocks={p.body} hasH1 />
        </>
      );
    }
    case "DistrictIndexPage": {
      const p = page as DistrictIndexPage;
      const guides = await listPages({ type: "pages.DistrictGuidePage", child_of: String(p.id), fields: "district", order: "title" }, ["type:DistrictGuidePage"]);
      return (
        <>
          <Breadcrumbs page={p} path={path} />
          <PageHeader title={p.title} intro={p.intro} />
          <ul className="mx-auto grid max-w-6xl gap-3 px-4 md:grid-cols-4">
            {(guides?.items ?? []).map((g) => (
              <li key={g.id}>
                <Link href={toPath(g.meta.html_url) ?? "#"} className="block rounded-lg border border-stone-200 p-4 hover:border-brand">
                  {g.title}
                </Link>
              </li>
            ))}
          </ul>
          <StreamField blocks={p.body} hasH1 />
        </>
      );
    }
    case "DistrictGuidePage": {
      const p = page as DistrictGuidePage;
      const area = p.district ? `${p.district.name}, İstanbul` : undefined;
      return (
        <>
          <Breadcrumbs page={p} path={path} />
          <PageHeader title={p.title} updated={p.last_reviewed} />
          {/* GEO: doğrudan cevap ilk paragrafta */}
          <p className="mx-auto max-w-6xl px-4 text-lg text-stone-800">{p.answer_summary}</p>
          <StreamField blocks={p.body} hasH1 />
          <StreamField blocks={p.faq} hasH1 />
          {p.district ? (
            <div className="mx-auto max-w-6xl px-4 py-6">
              <Link href={`/teklif-al/?ilce=${p.district.slug}`} className="inline-flex rounded-md bg-brand px-5 py-3 font-semibold text-white">
                {p.district.name} için ücretsiz ön analiz
              </Link>
            </div>
          ) : null}
          {p.sources ? (
            <section className="mx-auto max-w-6xl px-4 py-6 text-sm">
              <h2 className="mb-2 font-semibold">Kaynaklar</h2>
              <RichText html={p.sources} />
            </section>
          ) : null}
          <JsonLd
            data={[
              articleLd({ headline: p.title, path, dateModified: p.last_reviewed ?? p.meta.last_published_at, datePublished: p.meta.first_published_at }),
              serviceLd({ name: `${p.district?.name ?? ""} kentsel dönüşüm`, description: p.answer_summary, path, areaName: area }),
              faqLd(p.faq),
            ]}
          />
        </>
      );
    }
    case "NeighbourhoodGuidePage": {
      const p = page as NeighbourhoodGuidePage;
      return (
        <>
          <Breadcrumbs page={p} path={path} />
          <PageHeader title={p.title} updated={p.last_reviewed} />
          <p className="mx-auto max-w-6xl px-4 text-lg text-stone-800">{p.answer_summary}</p>
          <StreamField blocks={p.body} hasH1 />
          <JsonLd data={[articleLd({ headline: p.title, path, dateModified: p.last_reviewed, datePublished: p.meta.first_published_at }), faqLd(p.body)]} />
        </>
      );
    }
    default:
      notFound();
  }
}
