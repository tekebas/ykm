import Image from "next/image";
import Link from "next/link";

import { RichText } from "@/components/blocks/RichText";
import { JsonLd } from "@/components/JsonLd";
import { Breadcrumbs } from "@/components/PageChrome";
import { getLocalizer } from "@/i18n/paths";
import { getLang, getT } from "@/i18n/server";
import { itemListLd } from "@/lib/jsonld";
import { withBase } from "@/lib/site";
import type { ProjectIndexPage, ProjectStatus } from "@/lib/types";

import { listProjects, type ProjectSummary } from "./data";
import { DemoBadge, StatusBadge } from "./ProjectCard";

// Sıra: önce planlanan (satıştaki/yeni projeler öne), sonra devam eden, durumu belirtilmemiş ve tamamlanan
const GROUPS: { key: ProjectStatus; label: string; heading: string; anchor: string }[] = [
  { key: "planned", label: "Planlanan", heading: "Planlanan projeler", anchor: "planlanan" },
  { key: "ongoing", label: "Devam eden", heading: "Devam eden projeler", anchor: "devam-eden" },
  { key: "", label: "Projelerimiz", heading: "Projelerimiz", anchor: "projelerimiz" }, // durumu belirtilmemiş gerçek projeler
  { key: "completed", label: "Tamamlanan", heading: "Tamamlanan projeler", anchor: "tamamlanan" },
];

const pad = (n: number) => String(n).padStart(2, "0");
const STATUS_TEXT: Record<string, string> = { completed: "Tamamlandı", ongoing: "İnşaat sürüyor", planned: "Planlanan proje" };

/**
 * Proje satırı: büyük fotoğraf + künye, satırlar sağ/sol dönüşümlü (editoryal portföy düzeni).
 * Fotoğraf ve başlık aynı linke gider; fotoğraf linki ekran okuyucudan gizli (tekrar okunmasın).
 */
async function ProjectRow({ p, index, total, flip, priority }: { p: ProjectSummary; index: number; total: number; flip: boolean; priority: boolean }) {
  const t = await getT();
  const img = p.cover ?? p.thumb;
  return (
    // Mobil: küçük kare görsel + ad/konum/durum (kompakt liste); md'den itibaren büyük editoryal satır
    <article className="reveal grid grid-cols-[6.5rem_1fr] items-center gap-4 md:grid-cols-1 md:gap-12 lg:grid-cols-12">
      <Link
        href={p.path}
        tabIndex={-1}
        aria-hidden="true"
        className={`group relative block aspect-square overflow-hidden bg-stone-200 md:aspect-[4/3] lg:col-span-7 ${flip ? "lg:order-2" : ""}`}
      >
        {img ? (
          <Image
            src={withBase(img.url)}
            alt=""
            fill
            priority={priority}
            sizes="(min-width: 1024px) 58vw, (min-width: 768px) 100vw, 7rem"
            className="object-cover transition-transform duration-[1.6s] ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        ) : null}
        {p.isDemo || p.status ? (
          <span className="absolute start-5 top-5 hidden md:block">
            {p.isDemo ? <DemoBadge /> : <StatusBadge status={p.status} tone="dark" />}
          </span>
        ) : null}
      </Link>
      <div className={`lg:col-span-5 ${flip ? "lg:order-1 lg:pe-6" : "lg:ps-6"}`}>
        <div className="hidden items-center gap-6 md:flex">
          <span className="display text-2xl text-accent" aria-hidden="true">
            {pad(index)} <span className="text-stone-400">/ {pad(total)}</span>
          </span>
          <span className="h-px flex-1 bg-fg/15" aria-hidden="true" />
        </div>
        <p className="eyebrow !text-xs text-stone-500 md:mt-8 md:!text-xs">{[p.district ? t(p.district) : null, t("İstanbul")].filter(Boolean).join(t(", "))}</p>
        <h3 className="display mt-1.5 text-[1.55rem] font-semibold leading-[1.08] md:mt-4 md:text-6xl md:leading-[1.02]">
          <Link href={p.path} className="transition-colors hover:text-accent">
            {p.title}
          </Link>
        </h3>
        {p.status && STATUS_TEXT[p.status] ? <p className="mt-1.5 text-[15px] text-accent md:hidden">{t(STATUS_TEXT[p.status])}</p> : null}
        <p className="mt-6 hidden max-w-md text-[17px] leading-relaxed text-stone-600 md:block md:text-base">{p.summary}</p>
        {p.unitCount ? (
          <p className="mt-6 hidden border-t hairline pt-4 text-[15px] text-stone-500 md:block">
            {t("Bağımsız bölüm:")} <strong className="font-medium text-fg">{p.unitCount}</strong>
          </p>
        ) : null}
        <Link href={p.path} className="link-line mt-10 hidden text-fg md:inline-flex" aria-label={t("{title} projesini incele", { title: p.title })}>
          {t("Projeyi incele")} <span className="dir-arrow inline-block" aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}

export async function ProjectIndex({ page, path }: { page: ProjectIndexPage; path: string }) {
  const [lang, t, L] = await Promise.all([getLang(), getT(), getLocalizer()]);
  const projects = await listProjects(page.id, lang);
  const groups = GROUPS.map((g) => {
    const items = projects.filter((p) => (p.status || "") === g.key);
    // Tamamlananlar en yeni teslimden eskiye
    if (g.key === "completed") items.sort((a, b) => (b.deliveredOn ?? "").localeCompare(a.deliveredOn ?? ""));
    return { ...g, items };
  })
    .filter((g) => g.items.length)
    // Panelde 1. sıraya alınan projenin grubu listede de en üstte açılır
    .sort((a, b) => Number(b.items.includes(projects[0])) - Number(a.items.includes(projects[0])));
  const hasDemo = projects.some((p) => p.isDemo);
  const indexable = projects.filter((p) => !p.isDemo && !p.noindex);
  let n = 0;
  // Künye: yalnız kayıtlardan sayılır (uydurma rakam yok); sıfır olan satır gösterilmez
  const real = projects.filter((p) => !p.isDemo);
  const count = (k: ProjectStatus) => real.filter((p) => p.status === k).length;
  const districts = new Set(real.map((p) => p.district).filter(Boolean)).size;
  const stats = [
    { label: "Proje [sayaç]", value: real.length || projects.length },
    { label: "Tamamlanan", value: count("completed") },
    { label: "Devam eden", value: count("ongoing") },
    { label: "Planlanan", value: count("planned") },
    { label: "İlçe [sayaç]", value: districts },
  ]
    .filter((x) => x.value > 0)
    .slice(0, 4)
    .map((x) => ({ ...x, value: pad(x.value) }));
  // Kolaj: kapaklı ilk 5 proje (panel sırası); büyük kare ilk proje
  const collage = projects.filter((p) => p.cover ?? p.thumb).slice(0, 5);
  const lead = collage[0];
  const leadImg = lead ? (lead.cover ?? lead.thumb) : null;

  return (
    <>
      {/* Açılış: solda başlık + gerçek kayıtlardan sayılan künye, sağda proje kolajı (kapak fotoğrafları).
          Mobilde ilk proje fotoğrafı ekranı enine doldurur, başlık üstüne oturur; diğer projeler yana kayan şeritte. */}
      <header className="bg-night text-fg">
        <div className="container-x pb-10 sm:pt-8 md:pb-20 md:pt-14">
          <div className="grid gap-7 md:gap-12 lg:grid-cols-12 lg:gap-14">
            <div className="flex flex-col lg:col-span-5">
              <div className="relative -mx-6 flex min-h-[31rem] flex-col justify-between px-6 pb-7 pt-6 sm:mx-0 sm:min-h-0 sm:block sm:p-0">
                {lead && leadImg ? (
                  <div className="absolute inset-0 sm:hidden" aria-hidden="true">
                    <Image src={withBase(leadImg.url)} alt="" fill priority sizes="100vw" className="object-cover" />
                    <span className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-night/85 to-transparent" />
                    <span className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-night via-night/70 to-transparent" />
                  </div>
                ) : null}
                <div className="relative">
                  <Breadcrumbs page={page} path={path} tone="dark" />
                </div>
                <div className="relative sm:mt-8 md:mt-14">
                  <p className="eyebrow text-gilt">{t("Portföy · İstanbul")}</p>
                  <h1 className="display mt-3 text-[4.4rem] font-semibold leading-[0.9] sm:text-[3rem] md:mt-6 md:text-[6.5rem]">{page.title}</h1>
                  {lead ? (
                    <Link href={lead.path} className="mt-4 inline-flex min-h-11 items-center gap-3 text-[17px] text-fg sm:hidden">
                      <span className="h-px w-8 bg-gilt" aria-hidden="true" />
                      {lead.title}
                      <span className="dir-arrow text-gilt" aria-hidden="true">→</span>
                    </Link>
                  ) : null}
                </div>
              </div>
              {page.intro ? <RichText html={page.intro} className="mt-6 !text-lg !text-stone-600 [&_p]:mt-0" /> : null}
              {projects.length ? (
                <dl className="mt-auto grid grid-cols-2 border-t hairline-light max-lg:mt-7 sm:grid-cols-4 sm:pt-2 lg:grid-cols-2">
                  {stats.map((st, i) => (
                    <div
                      key={st.label}
                      className={`flex items-baseline gap-3 py-4 hairline-light sm:block sm:py-3 lg:py-5 ${i % 2 ? "ps-5 lg:ps-6" : "border-e pe-5 sm:border-e-0 lg:border-e lg:pe-6"} ${i > 1 ? "border-t sm:border-t-0 lg:border-t" : ""}`}
                    >
                      <dd className="display text-[2.6rem] leading-none text-gilt [font-variant-numeric:lining-nums] sm:text-3xl lg:text-5xl">{st.value}</dd>
                      <dt className="text-base text-stone-700 sm:mt-2 sm:text-xs sm:font-medium sm:uppercase sm:tracking-[0.06em] sm:text-stone-500 lg:mt-3 lg:tracking-[0.2em]">{t(st.label)}</dt>
                    </div>
                  ))}
                </dl>
              ) : null}
            </div>
            {collage.length ? (
              <ul className="-mx-6 flex snap-x gap-3 overflow-x-auto px-6 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-6 sm:grid-rows-[repeat(3,minmax(0,1fr))] sm:overflow-visible sm:px-0 lg:col-span-7 sm:h-[36rem]">
                {collage.map((p, i) => {
                  const img = p.cover ?? p.thumb;
                  const big = i === 0;
                  return (
                    <li
                      key={p.id}
                      // Mobil: ilk proje üstteki tam ekran fotoğraf olduğundan şeritte yok; diğerleri yana kayan kartlar
                      className={`relative ${big ? "max-sm:hidden sm:col-span-4 sm:row-span-2" : `aspect-[4/3] w-[64%] shrink-0 snap-start sm:aspect-auto sm:w-auto ${i < 3 ? "sm:col-span-2" : "sm:col-span-3"}`}`}
                    >
                      <Link href={p.path} className="group absolute inset-0 overflow-hidden bg-stone-800">
                        {img ? (
                          <Image
                            src={withBase(img.url)}
                            alt=""
                            fill
                            priority={big}
                            sizes={big ? "(min-width: 1024px) 40vw, 100vw" : "(min-width: 1024px) 20vw, 50vw"}
                            className="object-cover transition-transform duration-[1.6s] ease-out group-hover:scale-[1.05] motion-reduce:transition-none"
                          />
                        ) : null}
                        <span className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-night/90 to-transparent" aria-hidden="true" />
                        <span className="absolute inset-x-0 bottom-0 p-4 md:p-5">
                          {p.district ? <span className="eyebrow block !text-xs text-gilt">{t(p.district)}</span> : null}
                          <span className={`display mt-1 block leading-tight transition-colors group-hover:text-gilt ${big ? "text-3xl md:text-4xl" : "text-lg md:text-xl"}`}>
                            {p.title}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
        </div>
      </header>

      {/* Liste gövdesi fildişi zeminde: fotoğraflar daha canlı durur */}
      <div className="tone-ivory bg-ground text-fg">
      {projects.length ? (
        <div className="sticky top-20 z-30 border-b hairline bg-ground/95 backdrop-blur">
          <div className="container-x flex flex-col justify-between gap-4 py-3 md:flex-row md:items-center md:py-4">
            {/* Durum filtresi yerine sayfa içi çapa: ?durum= gibi parametre URL'leri üretmez (indeks hijyeni) */}
            <nav aria-label={t("Proje durumları")}>
              {/* Mobilde tek satır, yana kaydırılır (yapışkan çubuk ekranın yarısını kaplamasın) */}
              <ul className="-mx-6 flex gap-2 overflow-x-auto px-6 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
                <li>
                  <a href="#projeler-listesi" className="eyebrow inline-flex min-h-11 items-center gap-2 whitespace-nowrap bg-night px-4 py-2.5 !text-xs text-fg">
                    {t("Tümü")} <span className="text-gilt">{pad(projects.length)}</span>
                  </a>
                </li>
                {groups.length > 1
                  ? groups.map((g) => (
                      <li key={g.key}>
                        <a
                          href={`#${g.anchor}`}
                          className="eyebrow inline-flex min-h-11 items-center gap-2 whitespace-nowrap border border-fg/20 px-4 py-2.5 !text-xs text-fg transition-colors hover:border-accent hover:text-accent"
                        >
                          {t(g.label)} <span className="text-stone-500">{pad(g.items.length)}</span>
                        </a>
                      </li>
                    ))
                  : null}
              </ul>
            </nav>
            {hasDemo ? (
              <p role="note" className="max-w-md text-[15px] text-stone-500 md:text-end">
                {t("“Temsili” rozetli projeler örnek içeriktir; gerçek projeler eklendikçe kaldırılacaktır.")}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      <div id="projeler-listesi" className="scroll-mt-40" />
      {groups.length ? (
        groups.map((g) => (
          <section key={g.key} id={g.anchor} aria-labelledby={`${g.anchor}-baslik`} className="container-x scroll-mt-40 py-10 md:py-16">
            {/* Tek grup varsa başlık görsel olarak gizli: sayfa H1'i zaten "Projeler" */}
            <h2 id={`${g.anchor}-baslik`} className={groups.length > 1 ? "display mb-6 text-3xl font-semibold md:mb-10 md:text-5xl" : "sr-only"}>
              {t(g.heading)}
            </h2>
            <ul className="space-y-4 md:space-y-24 lg:space-y-36">
              {g.items.map((p) => {
                n += 1;
                return (
                  <li key={p.id}>
                    <ProjectRow p={p} index={n} total={projects.length} flip={n % 2 === 0} priority={n === 1} />
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      ) : (
        <p className="container-x py-16 text-stone-600">{t("Projelerimiz yakında burada olacak.")}</p>
      )}

      {/* Mobilde gizli: hemen altındaki alt bilgi bandı aynı çağrıyı yapar */}
      <section aria-labelledby="proje-cta" className="hidden bg-raised md:block">
        <div className="container-x grid gap-10 py-14 md:py-20 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p className="eyebrow text-accent">{t("Sıradaki proje sizin binanız olabilir")}</p>
            <h2 id="proje-cta" className="display mt-6 text-4xl font-semibold leading-[1.04] md:text-6xl">
              {t("Binanız için dönüşüm modelini")} <em className="text-accent">{t("birlikte")}</em> {t("çıkaralım.")}
            </h2>
          </div>
          <div className="flex flex-wrap gap-6 lg:col-span-4 lg:justify-end">
            <Link href={L("/teklif-al/")} className="btn btn-gilt">
              {t("Ücretsiz ön analiz")} <span className="dir-arrow inline-block" aria-hidden="true">→</span>
            </Link>
            <Link href={L("/kentsel-donusum/")} className="link-line self-center text-fg">
              {t("Süreci inceleyin")}
            </Link>
          </div>
        </div>
      </section>
      </div>

      <JsonLd data={itemListLd(page.title, indexable.map((p) => ({ name: p.title, path: p.path })), lang)} />
    </>
  );
}
