import Image from "next/image";
import Link from "next/link";

import { withBase } from "@/lib/site";
import type { Image as Img, ProjectStatus } from "@/lib/types";

export const STATUS_LABEL: Record<ProjectStatus, string> = {
  ongoing: "Devam ediyor",
  completed: "Tamamlandı",
  planned: "Planlanıyor",
};

export const DELIVERY_LABEL: Record<string, string> = {
  kat_karsiligi: "Kat karşılığı",
  anahtar_teslim: "Anahtar teslim",
};

const STATUS_CLS: Record<ProjectStatus, string> = {
  ongoing: "bg-amber-100 text-amber-900",
  completed: "bg-emerald-100 text-emerald-900",
  planned: "bg-sky-100 text-sky-900",
};

export function StatusBadge({ status }: { status: ProjectStatus }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_CLS[status] ?? ""}`}>
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

/** Gerçek olmayan (örnek) projeyi ziyaretçiye ve editöre açıkça belli eder. */
export function DemoBadge() {
  return (
    <span
      className="inline-flex rounded-full bg-stone-900 px-2.5 py-0.5 text-xs font-semibold text-white"
      title="Bu proje gerçek değildir; tasarım ve içerik yerleşimi için örnek olarak eklenmiştir."
    >
      Temsili
    </span>
  );
}

export type ProjectCardData = {
  id: number;
  title: string;
  path: string;
  summary: string;
  status: ProjectStatus;
  district: string | null;
  unitCount?: number | null;
  isDemo?: boolean;
  thumb: Img;
};

export function ProjectCard({ p, headingLevel = "h3" }: { p: ProjectCardData; headingLevel?: "h2" | "h3" }) {
  const H = headingLevel;
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-stone-200 bg-white focus-within:ring-2 focus-within:ring-brand transition hover:-translate-y-0.5 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="relative aspect-[16/10] bg-stone-100">
        {p.thumb ? (
          <Image
            src={withBase(p.thumb.url)}
            alt={p.thumb.alt}
            fill
            sizes="(min-width: 1024px) 360px, (min-width: 768px) 50vw, 100vw"
            className="object-cover"
          />
        ) : null}
        <div className="absolute left-3 top-3 flex gap-2">
          <StatusBadge status={p.status} />
          {p.isDemo ? <DemoBadge /> : null}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <H className="text-lg font-semibold text-stone-900">
          {/* Tüm kart tıklanabilir, ama erişilebilir ad yalnız başlık */}
          <Link href={p.path} className="after:absolute after:inset-0 focus-visible:outline-none">
            {p.title}
          </Link>
        </H>
        <p className="mt-1 text-sm text-stone-500">
          {[p.district, p.unitCount ? `${p.unitCount} bağımsız bölüm` : null].filter(Boolean).join(" · ")}
        </p>
        <p className="mt-3 line-clamp-3 text-sm text-stone-700">{p.summary}</p>
        <span className="mt-auto pt-4 text-sm font-semibold text-brand group-hover:underline" aria-hidden="true">
          Projeyi incele →
        </span>
      </div>
    </article>
  );
}
