import Link from "next/link";

import { RichText } from "@/components/blocks/RichText";
import { JsonLd } from "@/components/JsonLd";
import { Breadcrumbs, PageHeader } from "@/components/PageChrome";
import { itemListLd } from "@/lib/jsonld";
import type { ProjectIndexPage, ProjectStatus } from "@/lib/types";

import { listProjects } from "./data";
import { ProjectCard } from "./ProjectCard";

const GROUPS: { key: ProjectStatus; label: string; anchor: string }[] = [
  { key: "ongoing", label: "Devam eden projeler", anchor: "devam-eden" },
  { key: "completed", label: "Tamamlanan projeler", anchor: "tamamlanan" },
  { key: "planned", label: "Planlanan projeler", anchor: "planlanan" },
];

export async function ProjectIndex({ page, path }: { page: ProjectIndexPage; path: string }) {
  const projects = await listProjects(page.id);
  const groups = GROUPS.map((g) => {
    const items = projects.filter((p) => p.status === g.key);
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
        <div className="mx-auto max-w-6xl px-4 text-lg">
          <RichText html={page.intro} />
        </div>
      ) : null}

      {groups.length > 1 ? (
        // Durum filtresi yerine sayfa içi çapa: ?durum= gibi parametre URL'leri üretmez (indeks hijyeni)
        <nav aria-label="Proje durumları" className="mx-auto mt-6 max-w-6xl px-4">
          <ul className="flex flex-wrap gap-2">
            {groups.map((g) => (
              <li key={g.key}>
                <a href={`#${g.anchor}`} className="inline-flex rounded-full border border-stone-300 px-4 py-1.5 text-sm hover:border-brand hover:text-brand">
                  {g.label} <span className="ml-1.5 text-stone-500">({g.items.length})</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}

      {hasDemo ? (
        <p role="note" className="mx-auto mt-6 max-w-6xl px-4 text-sm text-stone-600">
          <span className="rounded bg-stone-100 px-2 py-1">
            “Temsili” rozetli projeler örnek içeriktir; gerçek projeler eklendikçe kaldırılacaktır.
          </span>
        </p>
      ) : null}

      {groups.length ? (
        groups.map((g) => (
          <section key={g.key} id={g.anchor} aria-labelledby={`${g.anchor}-baslik`} className="mx-auto max-w-6xl scroll-mt-6 px-4 py-10">
            <h2 id={`${g.anchor}-baslik`} className="mb-6 text-2xl font-bold text-stone-900">{g.label}</h2>
            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {g.items.map((p) => (
                <li key={p.id}>
                  <ProjectCard p={p} />
                </li>
              ))}
            </ul>
          </section>
        ))
      ) : (
        <p className="mx-auto max-w-6xl px-4 py-10 text-stone-600">Projelerimiz yakında burada olacak.</p>
      )}

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="flex flex-col items-start gap-4 rounded-xl bg-stone-900 p-8 text-white md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-bold">Sıradaki proje sizin binanız olabilir</h2>
            <p className="mt-2 text-stone-300">Ücretsiz ön analizle binanıza uygun dönüşüm modelini öğrenin.</p>
          </div>
          <Link href="/teklif-al/" className="rounded-md bg-brand px-5 py-3 font-semibold text-white hover:bg-brand-dark">
            Ücretsiz ön analiz al
          </Link>
        </div>
      </section>

      <JsonLd data={itemListLd(page.title, indexable.map((p) => ({ name: p.title, path: p.path })))} />
    </>
  );
}
