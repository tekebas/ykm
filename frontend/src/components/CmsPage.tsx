import Link from "next/link";
import { notFound } from "next/navigation";

import { StreamField } from "@/components/blocks/StreamField";
import { RichText } from "@/components/blocks/RichText";
import { Brands, HistoryTeaser } from "@/components/brand/Brands";
import { DistrictQuestions, KbIndex, KbQuestions, KdHub, KdSubnav } from "@/components/kb/KbChrome";
import { ContactDetails } from "@/components/contact/ContactDetails";
import { JsonLd } from "@/components/JsonLd";
import { MeetingFilm } from "@/components/meeting/MeetingFilm";
import { Breadcrumbs, PageHeader, PhotoHeader, ProcessHeader } from "@/components/PageChrome";
import { ProjectDetail } from "@/components/projects/ProjectDetail";
import { ProjectIndex } from "@/components/projects/ProjectIndex";
import { ZoningIntroBox, ZoningSection } from "@/components/zoning/ZoningTeaser";
import { getAlternates, getLocalizer, localizeHtml } from "@/i18n/paths";
import { getLang, getT } from "@/i18n/server";
import { getPageByPath, getSiteInfo, listPages, pageType, toPath } from "@/lib/cms";
import { articleLd, faqItems, faqLd, faqPairsLd, itemListLd, placeLd, serviceLd, webPageLd } from "@/lib/jsonld";
import { SUPPORT_QUESTIONS } from "@/lib/kb";
import { districtQuestions } from "@/lib/kb/district";
import { ZONING_PATH } from "@/lib/zoning/path";
import type {
  AnyPage,
  DistrictGuidePage,
  DistrictRef,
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
  const [lang, t, L, alternates] = await Promise.all([getLang(), getT(), getLocalizer(), getAlternates(path)]);
  // Sayfa kararları Türkçe yol üzerinden (çeviri sayfası Türkçe karşılığıyla aynı bölümleri gösterir)
  const trPath = alternates.tr ?? path;

  switch (type) {
    case "HomePage": {
      const p = page as HomePage;
      return (
        <>
          {!hasHero(p.body) ? <h1 className="sr-only">{p.title}</h1> : null}
          {/* Tarihçe özeti ve Markalarımız, SSS/kapanış çağrısından hemen önce */}
          {(() => {
            const cut = p.body.findIndex((b) => b.type === "faq" || b.type === "cta_banner");
            const at = cut === -1 ? p.body.length : cut;
            return (
              <>
                <StreamField blocks={p.body.slice(0, at)} showcase introExtra={<ZoningIntroBox />} afterHero={<MeetingFilm stepsHref={L("/kentsel-donusum/")} />} />
                <KbQuestions limit={4} />
                <HistoryTeaser />
                <Brands />
                <StreamField blocks={p.body.slice(at)} hasH1 />
              </>
            );
          })()}
          <JsonLd data={faqLd(p.body, lang)} />
        </>
      );
    }
    case "FlexPage": {
      const p = page as FlexPage;
      const heroFirst = hasHero(p.body);
      const isContact = p.schema_type === "ContactPage";
      const isAbout = p.schema_type === "AboutPage";
      // Kentsel Dönüşüm ana sayfası bilgi deposunun girişidir: bölüm şeridi + alt sayfa kartları
      const isKdHub = trPath === "/kentsel-donusum/";
      const isSupport = trPath === "/devlet-destekleri/";
      // Kentsel Dönüşüm girişindeki "N adımı gör" düğmesi süreç bloğuna iner
      const stepsBlock = isKdHub ? p.body.find((b) => b.type === "process_steps") : undefined;
      const stepsValue = stepsBlock?.value as { anchor?: string; steps?: { title: string }[] } | undefined;
      const kdSteps = (stepsValue?.steps ?? []).map((st) => st.title.replace(/^\d+\.\s*/, ""));
      const kdStepsAnchor = stepsValue?.anchor || "adimlar";
      return (
        <>
          {isKdHub || isSupport ? <KdSubnav current={trPath} /> : null}
          {p.hero_image && !heroFirst && isKdHub && kdSteps.length ? (
            <ProcessHeader page={p} path={path} title={p.title} intro={p.intro} steps={kdSteps.length} stepsAnchor={kdStepsAnchor} />
          ) : p.hero_image && !heroFirst ? (
            <PhotoHeader page={p} path={path} title={p.title} intro={p.intro} image={p.hero_image} eyebrow={p.schema_type === "Service" ? t("Hizmet") : undefined} updated={p.last_reviewed} />
          ) : (
            <>
              <Breadcrumbs page={p} path={path} />
              {!heroFirst ? <PageHeader title={p.title} intro={p.intro} updated={p.last_reviewed} /> : null}
            </>
          )}
          {/* İletişim bilgileri Kurum bilgilerinden (tek kaynak): adres/telefon değişince tüm site güncellenir */}
          {isContact ? <ContactDetails site={await getSiteInfo(lang)} /> : null}
          {isKdHub ? (
            <>
              <StreamField blocks={p.body.slice(0, heroFirst ? 1 : 0)} hasH1={!heroFirst} />
              <MeetingFilm stepsHref={`#${kdStepsAnchor}`} ldPath={path} />
              <ZoningSection />
              <KdHub />
              <KbQuestions />
              {/* Sondaki çağrı bandı alt bilgideki "ilk adım" bandıyla aynı (site sahibi 12/2026): gösterilmez */}
              <StreamField blocks={p.body.slice(heroFirst ? 1 : 0).filter((b) => b.type !== "cta_banner")} hasH1 />
            </>
          ) : (
            <StreamField blocks={p.body} hasH1={!heroFirst} />
          )}
          {trPath === "/sss/" ? (
            <>
              <KbQuestions />
              <KbIndex tone="tone-navy" />
            </>
          ) : null}
          {isSupport ? (
            <KbQuestions
              slugs={SUPPORT_QUESTIONS}
              title={t("Devlet destekleriyle ilgili en çok sorulanlar")}
              lead={t("Kira yardımı ne kadar, kimler alabilir, başvuru nereye yapılır, taşınma desteği kime verilir? Cevaplar Bakanlık kaynaklarına dayanır.")}
            />
          ) : null}
          {isAbout ? <Brands /> : null}
          <JsonLd
            data={[
              faqLd(p.body, lang),
              p.schema_type === "Service" ? serviceLd({ name: p.title, description: p.intro, path, lang }) : null,
              isContact || isAbout
                ? webPageLd({
                    type: p.schema_type as "AboutPage" | "ContactPage",
                    name: p.title,
                    description: p.intro || p.search_description,
                    path,
                    dateModified: p.last_reviewed ?? p.meta.last_published_at,
                    lang,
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
            <p className="container-x text-[15px] text-stone-500">
              {t("Sürüm {v}", { v: v.version })} · {t("Dijital parmak izi (SHA-256)")}: <code className="break-all text-sm">{v.content_hash.slice(0, 16)}…</code>
            </p>
          ) : null}
          {lang !== "tr" ? (
            <p className="container-x pb-6 text-[15px] text-stone-600">
              {t("Bu metin bilgilendirme amaçlı bir çeviridir. Hukuken bağlayıcı olan Türkçe metindir.")}{" "}
              {alternates.tr ? (
                <Link href={alternates.tr} hrefLang="tr" lang="tr" className="underline underline-offset-4 hover:text-accent">
                  {t("Türkçe metin")}
                </Link>
              ) : null}
            </p>
          ) : null}
          <article className="container-x pb-24">
            <div className="lg:ms-[25%]">
              <RichText html={localizeHtml(p.body, L)} />
            </div>
          </article>
          <JsonLd
            data={webPageLd({ type: "WebPage", name: p.title, description: p.intro, path, dateModified: v?.published_at ?? p.meta.last_published_at, lang })}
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
      const guides = await listPages({ type: "pages.DistrictGuidePage", child_of: String(p.id), fields: "district", order: "title" }, ["type:DistrictGuidePage"], lang);
      // API sıralaması Türkçe alfabeye uymaz (Ç, Ş, Ü, İ sona düşer): sayfanın dilinde sırala
      const items = [...(guides?.items ?? [])]
        .map((g) => ({ ...g, label: t((g.district as DistrictRef)?.name ?? g.title) }))
        .sort((a, b) => a.label.localeCompare(b.label, lang));
      return (
        <>
          <Breadcrumbs page={p} path={path} />
          <PageHeader title={p.title} intro={p.intro} />
          <ul className="container-x grid border-t hairline sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {items.map((g) => (
              <li key={g.id}>
                <Link href={toPath(g.meta.html_url) ?? "#"} className="group flex items-baseline justify-between gap-4 border-b hairline py-6 pe-6">
                  <span className="display text-2xl group-hover:text-accent">
                    {g.label}
                    {g.label !== g.title ? <span className="sr-only"> {t("kentsel dönüşüm rehberi")}</span> : null}
                  </span>
                  <span className="dir-arrow text-accent opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
          <StreamField blocks={p.body} hasH1 />
          <KbQuestions limit={4} />
          <JsonLd
            data={[
              itemListLd(
                p.title,
                items.map((g) => ({ name: g.title, path: toPath(g.meta.html_url) ?? "" })).filter((g) => g.path),
                lang,
              ),
              faqLd(p.body, lang),
            ]}
          />
        </>
      );
    }
    case "DistrictGuidePage": {
      const p = page as DistrictGuidePage;
      const dname = p.district ? t(p.district.name) : "";
      const place = p.district ? placeLd({ district: p.district.name, path, lang }) : null;
      const placeId = place ? String(place["@id"]) : undefined;
      return (
        <>
          <Breadcrumbs page={p} path={path} />
          <PageHeader title={p.title} updated={p.last_reviewed} />
          {/* GEO: doğrudan cevap ilk paragrafta */}
          <p className="container-x pb-14 md:pb-20">
            <span className="display block max-w-4xl text-3xl leading-snug text-fg md:text-4xl">{p.answer_summary}</span>
          </p>
          <StreamField blocks={p.body} hasH1 />
          <StreamField blocks={p.faq} hasH1 />
          {p.district ? (
            <aside aria-label={t("İmar durumu sorgusu")} className="container-x py-10 md:py-14">
              <div className="flex flex-col gap-5 border border-gilt/40 p-6 md:flex-row md:items-center md:justify-between md:p-8">
                <p className="text-lg leading-relaxed text-fg md:text-xl">
                  {t("{d} ilçesindeki arsanızın imar durumunu ada ve parsel numarasıyla sorgulayın; parseli haritada sınırlarıyla görün.", { d: dname })}
                </p>
                <Link href={L(`${ZONING_PATH}?ilce=${p.district.slug}`)} className="btn btn-gilt shrink-0">
                  {t("İmar durumunu sorgula")} <span className="dir-arrow" aria-hidden="true">→</span>
                </Link>
              </div>
            </aside>
          ) : null}
          {p.district ? <DistrictQuestions district={p.district.name} /> : null}
          <KbQuestions district={p.district?.name} limit={4} tone="tone-navy" />
          {p.nearby_guides?.length ? (
            <nav aria-labelledby="komsu-ilceler" className="container-x border-t hairline py-16">
              <h2 id="komsu-ilceler" className="eyebrow mb-6 text-stone-600">
                {t("Komşu ilçelerin kentsel dönüşüm rehberleri")}
              </h2>
              <ul className="flex flex-wrap gap-x-8 gap-y-3">
                {p.nearby_guides.map((g) => (
                  <li key={g.slug}>
                    <Link href={g.path} className="display text-2xl hover:text-accent">
                      {t(g.name)}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href={L("/kentsel-donusum/istanbul/")} className="link-line text-stone-600">
                    {t("Tüm İstanbul ilçeleri")}
                  </Link>
                </li>
              </ul>
            </nav>
          ) : null}
          {p.district ? (
            <div className={`bg-night ${p.sources ? "" : "hidden md:block"}`}>
              <div className="container-x flex flex-col justify-between gap-8 py-14 md:flex-row md:items-center md:py-20">
                <p className="display text-4xl leading-tight text-fg md:text-5xl">
                  {t("{d} · binanız için ilk adım", { d: dname })}
                </p>
                <Link href={L(`/teklif-al/?ilce=${p.district.slug}`)} className="btn btn-gilt shrink-0">
                  {t("{d} için ücretsiz ön analiz", { d: dname })} <span className="dir-arrow" aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
          ) : null}
          {p.sources ? (
            <section className="container-x py-16 text-[15px]">
              <h2 className="eyebrow mb-4 text-stone-600">{t("Kaynaklar")}</h2>
              <RichText html={localizeHtml(p.sources, L)} />
            </section>
          ) : null}
          <JsonLd
            data={[
              place,
              articleLd({
                lang,
                headline: p.title,
                path,
                description: p.answer_summary,
                aboutId: placeId,
                dateModified: p.last_reviewed ?? p.meta.last_published_at,
                datePublished: p.meta.first_published_at,
              }),
              serviceLd({ lang, name: t("{d} kentsel dönüşüm", { d: dname }), description: p.answer_summary, path, areaId: placeId }),
              // Tek FAQPage: paneldeki SSS + sayfada görünen ilçe soruları
              faqPairsLd([...faqItems(p.faq), ...(p.district ? districtQuestions(p.district.name, lang).map(({ q, a }) => ({ q, a })) : [])], lang),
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
          <p className="container-x pb-14 md:pb-20">
            <span className="display block max-w-4xl text-3xl leading-snug text-fg md:text-4xl">{p.answer_summary}</span>
          </p>
          <StreamField blocks={p.body} hasH1 />
          <JsonLd data={[articleLd({ lang, headline: p.title, path, dateModified: p.last_reviewed, datePublished: p.meta.first_published_at }), faqLd(p.body, lang)]} />
        </>
      );
    }
    default:
      notFound();
  }
}
