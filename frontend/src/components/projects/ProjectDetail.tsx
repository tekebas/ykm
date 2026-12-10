import Image from "next/image";
import Link from "next/link";

import { StreamField } from "@/components/blocks/StreamField";
import { JsonLd } from "@/components/JsonLd";
import { Breadcrumbs, fmtDate } from "@/components/PageChrome";
import { projectLd } from "@/lib/jsonld";
import { withBase } from "@/lib/site";
import type { ProjectPage } from "@/lib/types";

import { listProjects } from "./data";
import { DELIVERY_LABEL, DemoBadge, ProjectCard, STATUS_LABEL, StatusBadge } from "./ProjectCard";

export async function ProjectDetail({ page: p, path }: { page: ProjectPage; path: string }) {
  const facts: [string, string | number | null | undefined][] = [
    ["Durum", STATUS_LABEL[p.status] || null],
    ["Konum", [p.neighbourhood?.name, p.district?.name].filter(Boolean).join(", ") || null],
    ["Dönüşüm modeli", DELIVERY_LABEL[p.delivery_type]],
    ["Bağımsız bölüm", p.unit_count],
    ["Kat sayısı", p.floor_count],
    ["Başlangıç", fmtDate(p.started_on, "month")],
    [p.status === "completed" || !p.status ? "Teslim" : "Planlanan teslim", fmtDate(p.delivered_on, "month")],
  ];
  const shownFacts = facts.filter(([, v]) => v !== null && v !== undefined && v !== "");

  // İlgili projeler: önce aynı ilçe, sonra diğerleri (en fazla 3)
  const others = (await listProjects()).filter((x) => x.id !== p.id);
  const sameDistrict = others.filter((x) => p.district && x.districtSlug === p.district.slug);
  const related = [...sameDistrict, ...others.filter((x) => !sameDistrict.includes(x))].slice(0, 3);

  const qs = new URLSearchParams();
  if (p.district) qs.set("ilce", p.district.slug);
  if (p.delivery_type) qs.set("tur", p.delivery_type);
  const quoteHref = `/teklif-al/${qs.size ? `?${qs}` : ""}`;

  return (
    <>
      <Breadcrumbs page={p} path={path} />
      <header className="container-x pb-12 pt-10 md:pt-16">
        <div className="mb-8 flex flex-wrap items-center gap-5 text-brand">
          <StatusBadge status={p.status} />
          {p.district ? <span className="eyebrow text-stone-500">{p.district.name}</span> : null}
          {p.is_demo ? <DemoBadge /> : null}
        </div>
        <h1 className="display max-w-5xl text-[2.9rem] leading-[1.02] md:text-7xl">{p.title}</h1>
        <p className="mt-8 max-w-2xl text-lg font-light leading-relaxed text-stone-600 md:text-xl">{p.summary}</p>
      </header>

      {p.is_demo ? (
        <div role="note" className="container-x mb-10">
          <p className="border-l-2 border-brand bg-stone-100 px-5 py-4 text-sm text-stone-700">
            <strong className="font-medium">Temsili proje:</strong> Bu sayfa, sitenin tasarımını ve içerik yapısını göstermek için eklenmiş örnek
            içeriktir; gerçek bir projeyi anlatmaz. Arama motorlarına kapalıdır.
          </p>
        </div>
      ) : null}

      <div className="container-x grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {p.cover_image ? (
            <Image
              src={withBase(p.cover_image.url)}
              alt={p.cover_image.alt}
              width={p.cover_image.width}
              height={p.cover_image.height}
              priority
              sizes="(min-width: 1024px) 66vw, 100vw"
              className="w-full"
            />
          ) : null}
        </div>
        <aside className="space-y-10 lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
          <section aria-labelledby="kunye">
            <h2 id="kunye" className="eyebrow border-b border-ink pb-4 text-ink">Proje künyesi</h2>
            <dl>
              {shownFacts.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b hairline py-4 text-[15px]">
                  <dt className="text-stone-500">{k}</dt>
                  <dd className="text-right text-ink">{String(v)}</dd>
                </div>
              ))}
            </dl>
          </section>
          <div className="bg-night p-8 text-[#ede7dc]">
            <p className="display text-3xl leading-tight">Benzer bir binanız mı var?</p>
            <p className="mt-3 text-sm font-light text-[#bdb3a2]">Bina bilgilerinizi paylaşın, size uygun modeli birlikte çıkaralım.</p>
            <Link href={quoteHref} className="btn btn-gilt mt-7">
              Ücretsiz ön analiz <span aria-hidden="true">→</span>
            </Link>
          </div>
          {p.district?.guide_path ? (
            <Link href={p.district.guide_path} className="group block border-t hairline pt-6">
              <span className="display text-2xl group-hover:text-brand">{p.district.name} kentsel dönüşüm rehberi</span>
              <span className="mt-2 block text-sm text-stone-600">İlçeye özel süreç, belediye ve destek bilgileri →</span>
            </Link>
          ) : null}
        </aside>
      </div>

      <StreamField blocks={p.gallery} hasH1 />
      <StreamField blocks={p.body} hasH1 />

      {related.length ? (
        <section aria-labelledby="diger-projeler" className="container-x py-24 md:py-32">
          <h2 id="diger-projeler" className="display mb-12 border-b hairline pb-6 text-4xl md:text-5xl">Diğer projelerimiz</h2>
          <ul className="grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => (
              <li key={r.id}>
                <ProjectCard p={r} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Temsili/noindex projeler için yapılandırılmış veri üretilmez */}
      {!p.is_demo && !p.noindex ? (
        <JsonLd
          data={projectLd({
            name: p.title,
            description: p.summary,
            path,
            image: p.cover_image?.url,
            district: p.district?.name,
            units: p.unit_count,
          })}
        />
      ) : null}
    </>
  );
}
