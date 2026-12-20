import "server-only";

import { listPages, toPath } from "@/lib/cms";
import type { Lang } from "@/i18n/config";
import type { Image, ProjectStatus } from "@/lib/types";

import type { ProjectCardData } from "./ProjectCard";

export type ProjectSummary = ProjectCardData & {
  districtSlug: string | null;
  deliveredOn: string | null;
  noindex: boolean;
};

/** Yayındaki tüm projeler, kart verisine dönüştürülmüş. Tek önbellek etiketi: type:ProjectPage. */
export async function listProjects(parentId?: number, lang: Lang = "tr"): Promise<ProjectSummary[]> {
  const res = await listPages(
    {
      type: "pages.ProjectPage",
      ...(parentId ? { child_of: String(parentId) } : {}),
      fields: "status,summary,cover_thumb,cover_wide,photo_count,district,unit_count,is_demo,delivered_on,noindex",
      // order verilmez: Wagtail sayfa ağacı sırası (path) = paneldeki sıralama (sürükle-bırak)
    },
    ["type:ProjectPage"],
    lang,
  ).catch(() => null);
  return (res?.items ?? []).map((x) => {
    const district = x.district as { name: string; slug: string } | null;
    return {
      id: x.id,
      title: x.title,
      path: toPath(x.meta.html_url) ?? "#",
      summary: String(x.summary ?? ""),
      status: x.status as ProjectStatus,
      district: district?.name ?? null,
      districtSlug: district?.slug ?? null,
      unitCount: (x.unit_count as number | null) ?? null,
      isDemo: Boolean(x.is_demo),
      thumb: (x.cover_thumb as Image) ?? null,
      cover: (x.cover_wide as Image) ?? null,
      photoCount: Number(x.photo_count ?? 0),
      deliveredOn: (x.delivered_on as string | null) ?? null,
      noindex: Boolean(x.noindex),
    };
  });
}
