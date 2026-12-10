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
    ["Durum", STATUS_LABEL[p.status]],
    ["Konum", [p.neighbourhood?.name, p.district?.name].filter(Boolean).join(", ") || null],
    ["Dönüşüm modeli", DELIVERY_LABEL[p.delivery_type]],
    ["Bağımsız bölüm", p.unit_count],
    ["Kat sayısı", p.floor_count],
    ["Başlangıç", fmtDate(p.started_on, "month")],
    [p.status === "completed" ? "Teslim" : "Planlanan teslim", fmtDate(p.delivered_on, "month")],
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
      <header className="mx-auto max-w-6xl px-4 pb-6 pt-6">
        <div className="mb-3 flex flex-wrap gap-2">
          <StatusBadge status={p.status} />
          {p.is_demo ? <DemoBadge /> : null}
        </div>
        <h1 className="text-3xl font-bold text-stone-900 md:text-4xl">{p.title}</h1>
        <p className="mt-4 max-w-3xl text-lg text-stone-700">{p.summary}</p>
      </header>

      {p.is_demo ? (
        <div role="note" className="mx-auto mb-6 max-w-6xl px-4">
          <p className="rounded-lg border border-stone-300 bg-stone-50 p-4 text-sm text-stone-700">
            <strong>Temsili proje:</strong> Bu sayfa, sitenin tasarımını ve içerik yapısını göstermek için eklenmiş örnek
            içeriktir; gerçek bir projeyi anlatmaz. Arama motorlarına kapalıdır.
          </p>
        </div>
      ) : null}

      <div className="mx-auto grid max-w-6xl gap-8 px-4 lg:grid-cols-[1fr_320px]">
        <div>
          {p.cover_image ? (
            <Image
              src={withBase(p.cover_image.url)}
              alt={p.cover_image.alt}
              width={p.cover_image.width}
              height={p.cover_image.height}
              priority
              sizes="(min-width: 1024px) 800px, 100vw"
              className="w-full rounded-xl"
            />
          ) : null}
        </div>
        <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
          <section aria-labelledby="kunye" className="rounded-xl border border-stone-200 p-5">
            <h2 id="kunye" className="mb-3 text-sm font-semibold uppercase tracking-wide text-stone-500">Proje künyesi</h2>
            <dl className="divide-y divide-stone-100">
              {shownFacts.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-2 text-sm">
                  <dt className="text-stone-500">{k}</dt>
                  <dd className="text-right font-semibold text-stone-900">{String(v)}</dd>
                </div>
              ))}
            </dl>
          </section>
          <div className="rounded-xl bg-brand p-5 text-white">
            <p className="text-lg font-semibold">Benzer bir binanız mı var?</p>
            <p className="mt-1 text-sm opacity-90">Bina bilgilerinizi paylaşın, size uygun modeli birlikte çıkaralım.</p>
            <Link href={quoteHref} className="mt-4 inline-flex rounded-md bg-white px-4 py-2 font-semibold text-brand">
              Ücretsiz ön analiz
            </Link>
          </div>
          {p.district?.guide_path ? (
            <Link href={p.district.guide_path} className="block rounded-xl border border-stone-200 p-5 text-sm hover:border-brand">
              <span className="font-semibold text-stone-900">{p.district.name} kentsel dönüşüm rehberi</span>
              <span className="mt-1 block text-stone-600">İlçeye özel süreç, belediye ve destek bilgileri →</span>
            </Link>
          ) : null}
        </aside>
      </div>

      <StreamField blocks={p.gallery} hasH1 />
      <StreamField blocks={p.body} hasH1 />

      {related.length ? (
        <section aria-labelledby="diger-projeler" className="mx-auto max-w-6xl px-4 py-12">
          <h2 id="diger-projeler" className="mb-6 text-2xl font-bold text-stone-900">Diğer projelerimiz</h2>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
