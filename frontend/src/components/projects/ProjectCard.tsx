import Image from "next/image";
import Link from "next/link";

import { withBase } from "@/lib/site";
import type { Image as Img, ProjectStatus } from "@/lib/types";

export const STATUS_LABEL: Record<ProjectStatus, string> = {
  ongoing: "Devam ediyor",
  completed: "Tamamlandı",
  planned: "Planlanıyor",
  "": "",
};

export const DELIVERY_LABEL: Record<string, string> = {
  kat_karsiligi: "Kat karşılığı",
  anahtar_teslim: "Anahtar teslim",
};

export function StatusBadge({ status }: { status: ProjectStatus }) {
  if (!status) return null; // durum doğrulanmamış: etiket yok
  return <span className="eyebrow">{STATUS_LABEL[status] ?? status}</span>;
}

/** Gerçek olmayan (örnek) projeyi ziyaretçiye ve editöre açıkça belli eder. */
export function DemoBadge() {
  return (
    <span
      className="eyebrow inline-flex bg-night px-2.5 py-1.5 !text-[10px] text-[#ede7dc]"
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
    <article className="group relative flex h-full flex-col">
      <div className="relative aspect-[4/5] overflow-hidden bg-stone-200">
        {p.thumb ? (
          <Image
            src={withBase(p.thumb.url)}
            alt={p.thumb.alt}
            fill
            sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-[1.4s] ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        ) : null}
        {p.isDemo ? (
          <div className="absolute left-4 top-4">
            <DemoBadge />
          </div>
        ) : null}
      </div>
      <div className="mt-6 flex items-center justify-between gap-4 text-stone-500">
        <span className="eyebrow">{p.district}</span>
        <StatusBadge status={p.status} />
      </div>
      <H className="display mt-3 text-[2rem] leading-tight">
        {/* Tüm kart tıklanabilir, ama erişilebilir ad yalnız başlık */}
        <Link href={p.path} className="after:absolute after:inset-0 focus-visible:outline-none group-hover:text-brand">
          {p.title}
        </Link>
      </H>
      {p.unitCount ? <p className="mt-1 text-sm text-stone-500">{p.unitCount} bağımsız bölüm</p> : null}
      <p className="mt-3 line-clamp-3 text-[15px] font-light leading-relaxed text-stone-600">{p.summary}</p>
    </article>
  );
}
