import Image from "next/image";
import Link from "next/link";

import { RichText } from "@/components/blocks/RichText";
import { JsonLd } from "@/components/JsonLd";
import { Breadcrumbs } from "@/components/PageChrome";
import { itemListLd } from "@/lib/jsonld";
import { withBase } from "@/lib/site";
import type { ProjectIndexPage, ProjectStatus } from "@/lib/types";

import { listProjects, type ProjectSummary } from "./data";
import { DemoBadge, StatusBadge } from "./ProjectCard";

const GROUPS: { key: ProjectStatus; label: string; anchor: string }[] = [
  { key: "", label: "Projelerimiz", anchor: "projelerimiz" }, // durumu belirtilmemiş gerçek projeler
  { key: "ongoing", label: "Devam eden", anchor: "devam-eden" },
  { key: "completed", label: "Tamamlanan", anchor: "tamamlanan" },
  { key: "planned", label: "Planlanan", anchor: "planlanan" },
];

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Proje satırı: büyük fotoğraf + künye, satırlar sağ/sol dönüşümlü (editoryal portföy düzeni).
 * Fotoğraf ve başlık aynı linke gider; fotoğraf linki ekran okuyucudan gizli (tekrar okunmasın).
 */
function ProjectRow({ p, index, total, flip, priority }: { p: ProjectSummary; index: number; total: number; flip: boolean; priority: boolean }) {
  const img = p.cover ?? p.thumb;
  return (
    <article className="reveal grid items-center gap-8 md:gap-12 lg:grid-cols-12">
      <Link
        href={p.path}
        tabIndex={-1}
        aria-hidden="true"
        className={`group relative block aspect-[4/3] overflow-hidden bg-stone-200 lg:col-span-7 ${flip ? "lg:order-2" : ""}`}
      >
        {img ? (
          <Image
            src={withBase(img.url)}
            alt=""
            fill
            priority={priority}
            sizes="(min-width: 1024px) 58vw, 100vw"
            className="object-cover transition-transform duration-[1.6s] ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        ) : null}
        {p.isDemo || p.status ? (
          <span className="absolute left-5 top-5 bg-night/75 px-3 py-2 backdrop-blur-sm">
            {p.isDemo ? <DemoBadge /> : <StatusBadge status={p.status} tone="dark" />}
          </span>
        ) : null}
        {p.photoCount ? (
          <span className="eyebrow absolute bottom-5 right-5 bg-night/75 px-3 py-2 !text-[10px] text-[#ede7dc] backdrop-blur-sm">
            {p.photoCount} fotoğraf
          </span>
        ) : null}
      </Link>
      <div className={`lg:col-span-5 ${flip ? "lg:order-1 lg:pr-6" : "lg:pl-6"}`}>
        <div className="flex items-center gap-6">
          <span className="display text-2xl text-brand" aria-hidden="true">
            {pad(index)} <span className="text-stone-400">/ {pad(total)}</span>
          </span>
          <span className="h-px flex-1 bg-ink/15" aria-hidden="true" />
        </div>
        <p className="eyebrow mt-8 text-stone-500">{[p.district, "İstanbul"].filter(Boolean).join(", ")}</p>
        <h3 className="display mt-4 text-[2.6rem] leading-[1.02] md:text-6xl">
          <Link href={p.path} className="transition-colors hover:text-brand">
            {p.title}
          </Link>
        </h3>
        <p className="mt-6 max-w-md text-[15px] font-light leading-relaxed text-stone-600 md:text-base">{p.summary}</p>
        {p.unitCount ? (
          <p className="mt-6 border-t hairline pt-4 text-sm text-stone-500">
            Bağımsız bölüm: <strong className="font-medium text-ink">{p.unitCount}</strong>
          </p>
        ) : null}
        <Link href={p.path} className="link-line mt-10 text-ink" aria-label={`${p.title} projesini incele`}>
          Projeyi incele <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}

export async function ProjectIndex({ page, path }: { page: ProjectIndexPage; path: string }) {
  const projects = await listProjects(page.id);
  const groups = GROUPS.map((g) => {
    const items = projects.filter((p) => (p.status || "") === g.key);
    // Tamamlananlar en yeni teslimden eskiye
    if (g.key === "completed") items.sort((a, b) => (b.deliveredOn ?? "").localeCompare(a.deliveredOn ?? ""));
    return { ...g, items };
  }).filter((g) => g.items.length);
  const hasDemo = projects.some((p) => p.isDemo);
  const indexable = projects.filter((p) => !p.isDemo && !p.noindex);
  let n = 0;
  // Künye: yalnız kayıtlardan sayılır (uydurma rakam yok); sıfır olan satır gösterilmez
  const real = projects.filter((p) => !p.isDemo);
  const count = (k: ProjectStatus) => real.filter((p) => p.status === k).length;
  const districts = new Set(real.map((p) => p.district).filter(Boolean)).size;
  const stats = [
    { label: "Proje", value: real.length || projects.length },
    { label: "Tamamlanan", value: count("completed") },
    { label: "Devam eden", value: count("ongoing") },
    { label: "Planlanan", value: count("planned") },
    { label: "İlçe", value: districts },
  ]
    .filter((x) => x.value > 0)
    .slice(0, 4)
    .map((x) => ({ ...x, value: pad(x.value) }));
  // Kolaj: kapaklı ilk 5 proje (panel sırası); büyük kare ilk proje
  const collage = projects.filter((p) => p.cover ?? p.thumb).slice(0, 5);

  return (
    <>
      {/* Açılış: solda başlık + gerçek kayıtlardan sayılan künye, sağda proje kolajı (kapak fotoğrafları) */}
      <header className="bg-night text-[#ede7dc]">
        <div className="container-x pb-16 pt-10 md:pb-20 md:pt-14">
          <Breadcrumbs page={page} path={path} tone="dark" />
          <div className="mt-10 grid gap-12 md:mt-14 lg:grid-cols-12 lg:gap-14">
            <div className="flex flex-col lg:col-span-5">
              <p className="eyebrow text-gilt">Portföy · İstanbul</p>
              <h1 className="display mt-6 text-[3.2rem] leading-[0.98] md:text-[5.5rem]">{page.title}</h1>
              {page.intro ? <RichText html={page.intro} className="mt-6 !text-lg font-light !text-[#bdb3a2] [&_p]:mt-0" /> : null}
              {projects.length ? (
                <dl className="mt-auto grid grid-cols-2 border-t hairline-light pt-2 max-lg:mt-10">
                  {stats.map((st, i) => (
                    <div key={st.label} className={`py-5 ${i % 2 ? "pl-6" : "border-r hairline-light pr-6"} ${i > 1 ? "border-t hairline-light" : ""}`}>
                      <dd className="display text-5xl text-gilt">{st.value}</dd>
                      <dt className="eyebrow mt-3 !text-[10px] text-[#a69d8e]">{st.label}</dt>
                    </div>
                  ))}
                </dl>
              ) : null}
            </div>
            {collage.length ? (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-6 sm:grid-rows-[repeat(3,minmax(0,1fr))] lg:col-span-7 sm:h-[36rem]">
                {collage.map((p, i) => {
                  const img = p.cover ?? p.thumb;
                  const big = i === 0;
                  return (
                    <li
                      key={p.id}
                      className={`relative ${big ? "col-span-2 aspect-[4/3] sm:col-span-4 sm:row-span-2 sm:aspect-auto" : i < 3 ? "aspect-[4/3] sm:col-span-2 sm:aspect-auto" : "aspect-[4/3] sm:col-span-3 sm:aspect-auto max-sm:hidden"}`}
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
                          {p.district ? <span className="eyebrow block !text-[9px] text-gilt">{p.district}</span> : null}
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

      {projects.length ? (
        <div className="sticky top-20 z-30 border-b hairline bg-paper/95 backdrop-blur">
          <div className="container-x flex flex-col justify-between gap-4 py-4 md:flex-row md:items-center">
            {/* Durum filtresi yerine sayfa içi çapa: ?durum= gibi parametre URL'leri üretmez (indeks hijyeni) */}
            <nav aria-label="Proje durumları">
              <ul className="flex flex-wrap gap-2">
                <li>
                  <a href="#projeler-listesi" className="eyebrow inline-flex items-center gap-2 bg-night px-4 py-2.5 !text-[10px] text-[#ede7dc]">
                    Tümü <span className="text-gilt">{pad(projects.length)}</span>
                  </a>
                </li>
                {groups.length > 1
                  ? groups.map((g) => (
                      <li key={g.key}>
                        <a
                          href={`#${g.anchor}`}
                          className="eyebrow inline-flex items-center gap-2 border border-ink/20 px-4 py-2.5 !text-[10px] text-ink transition-colors hover:border-brand hover:text-brand"
                        >
                          {g.label} <span className="text-stone-500">{pad(g.items.length)}</span>
                        </a>
                      </li>
                    ))
                  : null}
              </ul>
            </nav>
            {hasDemo ? (
              <p role="note" className="max-w-md text-sm text-stone-500 md:text-right">
                “Temsili” rozetli projeler örnek içeriktir; gerçek projeler eklendikçe kaldırılacaktır.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      <div id="projeler-listesi" className="scroll-mt-40" />
      {groups.length ? (
        groups.map((g) => (
          <section key={g.key} id={g.anchor} aria-labelledby={`${g.anchor}-baslik`} className="container-x scroll-mt-40 py-20 md:py-28">
            {/* Tek grup varsa başlık görsel olarak gizli: sayfa H1'i zaten "Projeler" */}
            <h2 id={`${g.anchor}-baslik`} className={groups.length > 1 ? "display mb-16 text-4xl md:text-5xl" : "sr-only"}>
              {g.key ? `${g.label} projeler` : g.label}
            </h2>
            <ul className="space-y-24 md:space-y-36">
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
        <p className="container-x py-16 text-stone-600">Projelerimiz yakında burada olacak.</p>
      )}

      <section aria-labelledby="proje-cta" className="bg-sand">
        <div className="container-x grid gap-10 py-20 md:py-28 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p className="eyebrow text-brand">Sıradaki proje sizin binanız olabilir</p>
            <h2 id="proje-cta" className="display mt-6 text-4xl leading-tight md:text-6xl">
              Binanız için dönüşüm modelini <em className="text-brand">birlikte</em> çıkaralım.
            </h2>
          </div>
          <div className="flex flex-wrap gap-6 lg:col-span-4 lg:justify-end">
            <Link href="/teklif-al/" className="btn btn-ink">
              Ücretsiz ön analiz <span aria-hidden="true">→</span>
            </Link>
            <Link href="/kentsel-donusum/" className="link-line self-center text-ink">
              Süreci inceleyin
            </Link>
          </div>
        </div>
      </section>

      <JsonLd data={itemListLd(page.title, indexable.map((p) => ({ name: p.title, path: p.path })))} />
    </>
  );
}
