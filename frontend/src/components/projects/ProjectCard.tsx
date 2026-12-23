import Image from "next/image";
import Link from "next/link";

import { getT } from "@/i18n/server";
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

export async function StatusBadge({ status, tone = "light" }: { status: ProjectStatus; tone?: "light" | "dark" }) {
  if (!status) return null; // durum doğrulanmamış: etiket yok
  const t = await getT();
  return (
    <span className={`eyebrow inline-flex items-center gap-2 ${tone === "dark" ? "tone-gold shrink-0 px-3 py-1.5 !text-xs font-semibold" : "text-accent"}`}>
      <span className="h-1.5 w-1.5 rotate-45 bg-current" aria-hidden="true" />
      {t(STATUS_LABEL[status] ?? status)}
    </span>
  );
}

/** Gerçek olmayan (örnek) projeyi ziyaretçiye ve editöre açıkça belli eder. */
export async function DemoBadge() {
  const t = await getT();
  return (
    <span
      className="eyebrow inline-flex bg-night px-2.5 py-1.5 !text-xs text-fg"
      title={t("Bu proje gerçek değildir; tasarım ve içerik yerleşimi için örnek olarak eklenmiştir.")}
    >
      {t("Temsili")}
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
  /** Yatay kapak (1600x1000); yoksa dikey küçük görsel kullanılır */
  cover?: Img;
  photoCount?: number;
};

/** "120 daire" gibi kısa künye; yalnız bilinen alanlar. */
export function projectMeta(p: Pick<ProjectCardData, "unitCount">, t: (s: string, v?: Record<string, number>) => string = (s, v) => s.replace("{n}", String(v?.n))) {
  return p.unitCount ? t("{n} daire", { n: p.unitCount }) : "";
}

/**
 * Proje kutusu: görselin üstünde başlık (rakip sitelerdeki vitrin düzeni). Tüm kutu tıklanabilir,
 * erişilebilir ad yalnız başlık. Görsel alt yarısı koyulaştırılır ki metin her fotoğrafta okunsun.
 */
export async function ProjectTile({
  p,
  headingLevel = "h3",
  aspect = "aspect-[4/3]",
  sizes = "(min-width: 1024px) 50vw, 100vw",
  large = false,
}: {
  p: ProjectCardData;
  headingLevel?: "h2" | "h3";
  aspect?: string;
  sizes?: string;
  large?: boolean;
}) {
  const H = headingLevel;
  const t = await getT();
  const img = p.cover ?? p.thumb;
  const meta = projectMeta(p, t);
  return (
    <article className={`reveal group relative overflow-hidden bg-night text-fg shadow-[0_30px_60px_-35px_rgb(0_0_0/0.7)] ${aspect}`}>
      {img ? (
        <Image
          src={withBase(img.url)}
          alt={[p.title, p.district ? t(p.district) : null].filter(Boolean).join(t(", "))}
          fill
          sizes={sizes}
          className="object-cover transition-transform duration-[1.6s] ease-out group-hover:scale-[1.07] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
      ) : null}
      <div className="absolute inset-0 bg-gradient-to-t from-night/90 via-night/10 via-45% to-transparent" aria-hidden="true" />
      {/* Üst şerit: açık gökyüzü fotoğraflarında da ilçe ve durum okunsun */}
      <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-night/50 to-transparent" aria-hidden="true" />
      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-4 p-6 md:p-8">
        <span className="eyebrow min-w-0 truncate text-white [text-shadow:0_1px_8px_rgb(0_0_0/0.55)]">{p.district ? t(p.district) : null}</span>
        {p.isDemo ? <DemoBadge /> : <StatusBadge status={p.status} tone="dark" />}
      </div>
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-6 p-6 md:p-8">
        <div>
          <H className={`display font-semibold leading-[1.02] ${large ? "text-4xl md:text-7xl" : "text-[1.9rem] md:text-5xl"}`}>
            <Link href={p.path} className="after:absolute after:inset-0 focus-visible:outline-none">
              {p.title}
            </Link>
          </H>
          {meta ? <p className="eyebrow mt-4 !text-[13px] text-stone-800">{meta}</p> : null}
        </div>
        <span
          className="hidden h-14 w-14 shrink-0 items-center justify-center border border-white/30 text-lg transition-colors duration-500 group-hover:border-gilt group-hover:bg-gilt group-hover:text-night sm:flex"
          aria-hidden="true"
        >
          <span className="dir-arrow">→</span>
        </span>
      </div>
      {/* Klavye odağı görünür olsun (after: katmanı odak halkasını gizler) */}
      <span className="pointer-events-none absolute inset-0 ring-gilt ring-inset group-has-[:focus-visible]:ring-2" aria-hidden="true" />
    </article>
  );
}

/** Dikey, metni görselin altında kart (eski yerleşim; ilçe rehberi gibi yan bağlamlarda). */
export function ProjectCard({ p, headingLevel = "h3" }: { p: ProjectCardData; headingLevel?: "h2" | "h3" }) {
  return <ProjectTile p={p} headingLevel={headingLevel} aspect="aspect-[4/5]" sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" />;
}

/** Ana sayfa / ilgili projeler ızgarası: 1 proje tam genişlik, tek sayıda ilk proje iki sütun kaplar. */
export function ProjectGrid({
  items,
  headingLevel = "h3",
  scroller = false,
}: {
  items: ProjectCardData[];
  headingLevel?: "h2" | "h3";
  /** Mobilde yatay kaydırmalı şerit (ana sayfa: sayfa boyunu kısaltır) */
  scroller?: boolean;
}) {
  const odd = items.length % 2 === 1;
  const strip = scroller && items.length > 1;
  return (
    <ul
      className={
        strip
          ? "-mx-6 flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 [scrollbar-width:none] md:mx-0 md:grid md:gap-6 md:overflow-visible md:px-0 lg:grid-cols-2"
          : "grid gap-4 md:gap-6 lg:grid-cols-2"
      }
    >
      {items.map((p, i) => {
        const wide = odd && i === 0;
        return (
          <li key={p.id} className={`${wide ? "lg:col-span-2" : ""} ${strip ? "w-[82%] shrink-0 snap-start md:w-auto" : ""}`}>
            <ProjectTile
              p={p}
              headingLevel={headingLevel}
              large={wide}
              aspect={wide ? "aspect-[4/5] sm:aspect-[4/3] md:aspect-[21/9]" : "aspect-[4/5] sm:aspect-[4/3]"}
              sizes={wide ? "(min-width: 768px) 100vw, 82vw" : "(min-width: 1024px) 50vw, (min-width: 768px) 100vw, 82vw"}
            />
          </li>
        );
      })}
    </ul>
  );
}
