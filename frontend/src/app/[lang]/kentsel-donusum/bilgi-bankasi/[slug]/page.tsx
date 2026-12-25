import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { isLang } from "@/i18n/config";
import { getAlternates, getLocalizer } from "@/i18n/paths";
import { getT } from "@/i18n/server";
import { JsonLd } from "@/components/JsonLd";
import { Inline, KbBody } from "@/components/kb/KbBody";
import { Crumbs, KbFooterCta, KdSubnav } from "@/components/kb/KbChrome";
import { fmtDate } from "@/components/PageChrome";
import { getSiteInfo } from "@/lib/cms";
import { articleLd, faqPairsLd } from "@/lib/jsonld";
import { categoryLabel, expertNotesFor, KB_BASE, kbEntries, kbEntry, kbPath, kbRelated, plain } from "@/lib/kb";
import { staticMetadata } from "@/lib/seo";

type Props = { params: Promise<{ lang: string; slug: string }> };

export const dynamicParams = false; // yalnız yayındaki maddeler; diğer her şey 404

export async function generateStaticParams({ params }: { params: { lang: string } }) {
  const lang = isLang(params.lang) ? params.lang : "tr";
  return kbEntries(lang).map((e) => ({ slug: e.local_slug }));
}

async function load(params: Props["params"]) {
  const { lang: raw, slug } = await params;
  const lang = isLang(raw) ? raw : "tr";
  return { lang, e: kbEntry(decodeURIComponent(slug), lang) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, e } = await load(params);
  if (!e) return {};
  const L = await getLocalizer(lang);
  return staticMetadata(await getSiteInfo(lang), {
    title: e.title,
    description: e.summary.length > 158 ? `${e.summary.slice(0, 155).replace(/\s+\S*$/, "")}…` : e.summary,
    path: L(kbPath(e.slug)),
    markdown: true,
    article: { modified: e.updated },
    lang,
    alternates: await getAlternates(kbPath(e.slug)),
  });
}

const KIND = { resmi: "Resmî kaynak", haber: "Basın", uzman: "Uzman anlatımı" } as const;

export default async function Page({ params }: Props) {
  const { lang, e } = await load(params);
  if (!e) notFound();
  const t = await getT();
  const L = await getLocalizer(lang);
  const path = kbPath(e.slug);
  const related = kbRelated(e, 5, lang);
  // Uzman anlatımları Türkçe paylaşımların özetidir: yalnız Türkçe sayfada
  const notes = lang === "tr" ? expertNotesFor(e.slug) : [];
  return (
    <>
      <KdSubnav current={`${KB_BASE}/`} />
      <Crumbs
        items={[
          { name: t("Kentsel Dönüşüm"), path: "/kentsel-donusum/" },
          { name: t("Bilgi bankası"), path: `${KB_BASE}/` },
          { name: e.title, path },
        ]}
      />
      <article className="container-x pb-16 pt-6 md:pb-24 md:pt-10">
        <div className="mx-auto max-w-3xl">
          <p className="eyebrow text-gilt">{t(categoryLabel(e.category))}</p>
          <h1 className="display mt-4 text-[2.4rem] leading-[1.04] md:text-6xl">{e.title}</h1>
          {/* GEO: doğrudan cevap ilk paragrafta */}
          <p className="mt-7 border-s-2 border-gilt ps-5 text-xl leading-relaxed text-fg md:text-2xl">{e.summary}</p>
          <p className="mt-5 text-[15px] text-stone-500">
            {t("Son kontrol: {date}", { date: fmtDate(e.review.checked_on ?? e.updated, "long", lang) })}
            {e.legal_basis?.length ? ` · ${t("Dayanak: {list}", { list: e.legal_basis.join(", ") })}` : ""}
          </p>

          <div className="mt-8">
            <KbBody blocks={e.body} />
          </div>

          {e.faq.length ? (
            <section aria-labelledby="sorular" className="mt-14">
              <h2 id="sorular" className="display text-[1.9rem] leading-tight md:text-[2.4rem]">{t("Sık sorulan sorular")}</h2>
              <div className="mt-5 border-t hairline">
                {e.faq.map((f) => (
                  <details key={f.q} className="group border-b hairline">
                    <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-4 [&::-webkit-details-marker]:hidden">
                      <h3 className="text-xl font-medium leading-snug text-fg">{f.q}</h3>
                      <span className="relative block size-4 shrink-0 text-gilt" aria-hidden="true">
                        <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-current" />
                        <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-current transition-transform duration-300 group-open:scale-y-0" />
                      </span>
                    </summary>
                    <p className="pb-6 pe-10 text-lg leading-relaxed text-stone-700">
                      <Inline text={f.a} />
                    </p>
                  </details>
                ))}
              </div>
            </section>
          ) : null}

          {notes.length ? (
            <section aria-labelledby="uzman" className="mt-14">
              <h2 id="uzman" className="display text-[1.9rem] leading-tight md:text-[2.4rem]">Uzman anlatımı</h2>
              <ul className="mt-5 grid gap-3">
                {notes.map((n) => (
                  <li key={n.id} className="border border-white/15 bg-raised p-6">
                    <p className="eyebrow text-gilt">
                      {n.source.title} {n.source.name}
                    </p>
                    <p className="mt-3 text-lg font-medium text-fg">{n.topic}</p>
                    <p className="mt-2 text-[17px] leading-relaxed text-stone-700">{n.summary}</p>
                    {n.key_points.length ? (
                      <ul className="mt-3 grid gap-1.5 text-[17px] text-stone-700">
                        {n.key_points.map((k) => (
                          <li key={k} className="relative ps-6">
                            <span className="absolute start-0 top-[0.8em] h-px w-3.5 bg-gilt" aria-hidden="true" />
                            {k}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    <a href={n.url} rel="noopener nofollow" className="link-line mt-4 text-gilt">
                      Paylaşımı {n.source.platform}&apos;da aç <span aria-hidden="true">↗</span>
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[15px] text-stone-500">
                Özetler tarafımızca yazılmıştır; görüşler sahibine aittir ve hukuki danışmanlık yerine geçmez.
              </p>
            </section>
          ) : null}

          <section aria-labelledby="kaynaklar" className="mt-14">
            <h2 id="kaynaklar" className="eyebrow text-gilt">{t("Kaynaklar")}</h2>
            <ul className="mt-4 grid gap-2">
              {e.sources.map((s) => (
                <li key={s.url} className="border-b hairline pb-2">
                  <a href={s.url} rel="noopener" className="block py-1.5 text-[17px] text-fg underline decoration-gilt/40 underline-offset-4 hover:text-gilt">
                    {s.title}
                  </a>
                  <span className="text-[15px] text-stone-500">{[t(KIND[s.kind]), s.publisher, s.date ? fmtDate(s.date, "long", lang) : null].filter(Boolean).join(" · ")}</span>
                </li>
              ))}
            </ul>
          </section>

          {related.length ? (
            <nav aria-labelledby="ilgili" className="mt-14">
              <h2 id="ilgili" className="eyebrow text-gilt">{t("İlgili sorular")}</h2>
              <ul className="mt-4 grid gap-3">
                {related.map((r) => (
                  <li key={r.slug}>
                    <Link href={L(kbPath(r.slug))} className="group flex items-center justify-between gap-4 border border-white/15 bg-raised px-5 py-4 text-lg text-fg hover:border-gilt">
                      {r.title}
                      <span className="dir-arrow text-gilt transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" aria-hidden="true">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
        </div>
      </article>
      <KbFooterCta />
      <JsonLd
        data={[
          articleLd({
            lang,
            headline: e.title,
            path: L(path),
            description: e.summary,
            dateModified: e.updated,
            datePublished: e.updated,
            citations: e.sources.filter((s) => s.kind !== "uzman").map((s) => ({ title: s.title, url: s.url, publisher: s.publisher })),
          }),
          faqPairsLd(e.faq.map((f) => ({ q: f.q, a: plain(f.a) })), lang),
        ]}
      />
    </>
  );
}
