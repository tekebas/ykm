import Link from "next/link";
import { notFound } from "next/navigation";

import { StreamField } from "@/components/blocks/StreamField";
import { RichText } from "@/components/blocks/RichText";
import { ContactDetails } from "@/components/contact/ContactDetails";
import { JsonLd } from "@/components/JsonLd";
import { Breadcrumbs, PageHeader } from "@/components/PageChrome";
import { ProjectDetail } from "@/components/projects/ProjectDetail";
import { ProjectIndex } from "@/components/projects/ProjectIndex";
import { getPageByPath, getSiteInfo, listPages, pageType, toPath } from "@/lib/cms";
import { articleLd, faqLd, itemListLd, placeLd, serviceLd, webPageLd } from "@/lib/jsonld";
import type {
  AnyPage,
  DistrictGuidePage,
  DistrictIndexPage,
  FlexPage,
  HomePage,
  LegalPage,
  NeighbourhoodGuidePage,
  ProjectIndexPage,
  ProjectPage,
} from "@/lib/types";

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
      const isContact = p.schema_type === "ContactPage";
      const isAbout = p.schema_type === "AboutPage";
      return (
        <>
          <Breadcrumbs page={p} path={path} />
          {!heroFirst ? <PageHeader title={p.title} intro={p.intro} updated={p.last_reviewed} /> : null}
          {/* İletişim bilgileri Kurum bilgilerinden (tek kaynak): adres/telefon değişince tüm site güncellenir */}
          {isContact ? <ContactDetails site={await getSiteInfo()} /> : null}
          <StreamField blocks={p.body} hasH1={!heroFirst} />
          <JsonLd
            data={[
              faqLd(p.body),
              p.schema_type === "Service" ? serviceLd({ name: p.title, description: p.intro, path }) : null,
              isContact || isAbout
                ? webPageLd({
                    type: p.schema_type as "AboutPage" | "ContactPage",
                    name: p.title,
                    description: p.intro || p.search_description,
                    path,
                    dateModified: p.last_reviewed ?? p.meta.last_published_at,
                  })
                : null,
            ]}
          />
        </>
      );
    }
    case "LegalPage": {
      const p = page as LegalPage;
      const v = p.text_version;
      return (
        <>
          <Breadcrumbs page={p} path={path} />
          <PageHeader title={p.title} intro={p.intro} updated={v?.published_at ?? p.last_reviewed ?? p.meta.last_published_at} />
          {v ? (
            <p className="mx-auto max-w-6xl px-4 text-sm text-stone-500">
              Sürüm {v.version} · Dijital parmak izi (SHA-256): <code className="break-all text-xs">{v.content_hash.slice(0, 16)}…</code>
            </p>
          ) : null}
          <article className="mx-auto max-w-6xl px-4 py-6">
            <div className="max-w-3xl">
              <RichText html={p.body} />
            </div>
          </article>
          <JsonLd
            data={webPageLd({ type: "WebPage", name: p.title, description: p.intro, path, dateModified: v?.published_at ?? p.meta.last_published_at })}
          />
        </>
      );
    }
    case "ProjectIndexPage":
      return <ProjectIndex page={page as ProjectIndexPage} path={path} />;
    case "ProjectPage":
      return <ProjectDetail page={page as ProjectPage} path={path} />;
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
          <JsonLd
            data={[
              itemListLd(
                p.title,
                (guides?.items ?? []).map((g) => ({ name: g.title, path: toPath(g.meta.html_url) ?? "" })).filter((g) => g.path),
              ),
              faqLd(p.body),
            ]}
          />
        </>
      );
    }
    case "DistrictGuidePage": {
      const p = page as DistrictGuidePage;
      const place = p.district ? placeLd({ district: p.district.name, path }) : null;
      const placeId = place ? String(place["@id"]) : undefined;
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
              place,
              articleLd({
                headline: p.title,
                path,
                description: p.answer_summary,
                aboutId: placeId,
                dateModified: p.last_reviewed ?? p.meta.last_published_at,
                datePublished: p.meta.first_published_at,
              }),
              serviceLd({ name: `${p.district?.name ?? ""} kentsel dönüşüm`, description: p.answer_summary, path, areaId: placeId }),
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
