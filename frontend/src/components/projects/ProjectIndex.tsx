
import { RichText } from "@/components/blocks/RichText";
import { JsonLd } from "@/components/JsonLd";
import { Breadcrumbs, PageHeader } from "@/components/PageChrome";
import { itemListLd } from "@/lib/jsonld";
import type { ProjectIndexPage, ProjectStatus } from "@/lib/types";

import { listProjects } from "./data";
import { ProjectCard } from "./ProjectCard";

const GROUPS: { key: ProjectStatus; label: string; anchor: string }[] = [
  { key: "", label: "Projelerimiz", anchor: "projelerimiz" }, // durumu belirtilmemiş gerçek projeler
  { key: "ongoing", label: "Devam eden projeler", anchor: "devam-eden" },
  { key: "completed", label: "Tamamlanan projeler", anchor: "tamamlanan" },
  { key: "planned", label: "Planlanan projeler", anchor: "planlanan" },
];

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

  return (
    <>
      <Breadcrumbs page={page} path={path} />
      <PageHeader title={page.title} />
      {page.intro ? (
        <div className="container-x -mt-6 mb-10 text-lg">
          <RichText html={page.intro} />
        </div>
      ) : null}

      {groups.length > 1 || hasDemo ? (
        <div className="container-x flex flex-col justify-between gap-6 md:flex-row md:items-center">
          {groups.length > 1 ? (
            // Durum filtresi yerine sayfa içi çapa: ?durum= gibi parametre URL'leri üretmez (indeks hijyeni)
            <nav aria-label="Proje durumları">
              <ul className="flex flex-wrap gap-x-8 gap-y-3">
                {groups.map((g) => (
                  <li key={g.key}>
                    <a href={`#${g.anchor}`} className="link-line text-ink">
                      {g.label} <span className="text-stone-500">{String(g.items.length).padStart(2, "0")}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : <span />}
          {hasDemo ? (
            <p role="note" className="max-w-md text-sm text-stone-500 md:text-right">
              “Temsili” rozetli projeler örnek içeriktir; gerçek projeler eklendikçe kaldırılacaktır.
            </p>
          ) : null}
        </div>
      ) : null}

      {groups.length ? (
        groups.map((g) => (
          <section key={g.key} id={g.anchor} aria-labelledby={`${g.anchor}-baslik`} className="container-x scroll-mt-24 py-16 md:py-24">
            <h2 id={`${g.anchor}-baslik`} className="display mb-12 border-b hairline pb-6 text-4xl md:text-5xl">{g.label}</h2>
            <ul className="grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
              {g.items.map((p) => (
                <li key={p.id}>
                  <ProjectCard p={p} />
                </li>
              ))}
            </ul>
          </section>
        ))
      ) : (
        <p className="container-x py-16 text-stone-600">Projelerimiz yakında burada olacak.</p>
      )}

      <JsonLd data={itemListLd(page.title, indexable.map((p) => ({ name: p.title, path: p.path })))} />
    </>
  );
}
