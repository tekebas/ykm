import Image from "next/image";
import Link from "next/link";

import { ProjectCard, type ProjectCardData } from "@/components/projects/ProjectCard";
import { LazyHeroScene } from "@/components/three/LazyHeroScene";
import { SkylineArt } from "@/components/three/SkylineArt";
import { withBase } from "@/lib/site";
import type { Image as Img, StreamBlock } from "@/lib/types";

import { RichText } from "./RichText";

type Cta = { label: string; href: string; variant: "primary" | "secondary" };

function CtaLink({ cta }: { cta: Cta }) {
  const cls =
    cta.variant === "primary"
      ? "bg-brand text-white hover:bg-brand-dark"
      : "border border-brand text-brand hover:bg-brand/5";
  const internal = cta.href.startsWith("/");
  return internal ? (
    <Link href={cta.href} className={`inline-flex rounded-md px-5 py-3 font-semibold ${cls}`}>
      {cta.label}
    </Link>
  ) : (
    <a href={withBase(cta.href)} rel="noopener" className={`inline-flex rounded-md px-5 py-3 font-semibold ${cls}`}>
      {cta.label}
    </a>
  );
}

function Hero({ v, isFirst }: { v: Record<string, unknown>; isFirst: boolean }) {
  const H = isFirst ? "h1" : "h2"; // sayfada tek H1
  const image = v.image as Img;
  const highlights = (v.highlights as string[] | undefined) ?? [];
  // Statik görsel: editör görseli varsa o, yoksa hafif SVG silüet. 3D açıksa bunun üstüne tembel yüklenir.
  const still = image ? (
    <Image
      src={withBase(image.url)}
      alt={image.alt}
      fill
      priority={isFirst}
      sizes="(min-width: 768px) 50vw, 100vw"
      className="object-cover"
    />
  ) : (
    <SkylineArt className="h-full w-full" />
  );
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-stone-50 to-white">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-[1.1fr_1fr] md:py-20">
        <div className="relative z-10">
          {v.eyebrow ? <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-brand">{String(v.eyebrow)}</p> : null}
          <H className="text-balance text-4xl font-bold leading-tight text-stone-900 md:text-5xl">{String(v.heading)}</H>
          {v.subheading ? <p className="mt-5 max-w-xl text-lg text-stone-700">{String(v.subheading)}</p> : null}
          <div className="mt-8 flex flex-wrap gap-3">
            {((v.ctas as Cta[]) ?? []).map((c) => (
              <CtaLink key={c.href + c.label} cta={c} />
            ))}
          </div>
          {highlights.length ? (
            <ul className="mt-8 grid gap-2 text-sm text-stone-700 sm:grid-cols-2">
              {highlights.map((h) => (
                <li key={h} className="flex items-center gap-2">
                  <svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0 text-brand" aria-hidden="true">
                    <path fill="currentColor" d="M8.2 13.4 4.8 10l-1.2 1.2 4.6 4.6 8.2-8.2-1.2-1.2z" />
                  </svg>
                  {h}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {/* Sabit oranlı kutu: görsel/3D gelince CLS oluşmaz */}
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-stone-100 shadow-sm ring-1 ring-stone-200">
          {v.show_3d_scene ? <LazyHeroScene className="h-full w-full">{still}</LazyHeroScene> : still}
        </div>
      </div>
    </section>
  );
}

function Section({ anchor, children, className = "" }: { anchor?: string; children: React.ReactNode; className?: string }) {
  return (
    <section id={anchor || undefined} className={`mx-auto max-w-6xl px-4 py-12 ${className}`}>
      {children}
    </section>
  );
}

const H2 = ({ children }: { children: React.ReactNode }) => (
  <h2 className="mb-6 text-2xl font-bold text-stone-900 md:text-3xl">{children}</h2>
);

export function StreamField({ blocks, hasH1 = false }: { blocks: StreamBlock[]; hasH1?: boolean }) {
  // Sayfada tek H1: yalnız ilk hero bloğu (sayfa başlığı ayrıca H1 değilse)
  const h1HeroId = hasH1 ? null : (blocks.find((b) => b.type === "hero")?.id ?? null);
  return (
    <>
      {blocks.map((b) => {
        const v = b.value as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
        switch (b.type) {
          case "hero":
            return <Hero key={b.id} v={v} isFirst={b.id === h1HeroId} />;
          case "rich_text":
            return (
              <Section key={b.id} anchor={v.anchor}>
                {v.heading ? <H2>{v.heading}</H2> : null}
                <RichText html={v.body} />
              </Section>
            );
          case "stats":
            return (
              <Section key={b.id} anchor={v.anchor}>
                {v.heading ? <H2>{v.heading}</H2> : null}
                <dl className="grid grid-cols-2 gap-6 md:grid-cols-4">
                  {v.items.map((s: { value: string; label: string; source_note?: string }) => (
                    <div key={s.label} className="rounded-lg bg-stone-50 p-5">
                      <dt className="text-sm text-stone-600">{s.label}</dt>
                      <dd className="text-3xl font-bold text-brand">{s.value}</dd>
                      {s.source_note ? <dd className="mt-1 text-xs text-stone-500">{s.source_note}</dd> : null}
                    </div>
                  ))}
                </dl>
              </Section>
            );
          case "process_steps":
            return (
              <Section key={b.id} anchor={v.anchor}>
                <H2>{v.heading}</H2>
                {v.intro ? <p className="mb-6 text-stone-700">{v.intro}</p> : null}
                <ol className="space-y-4">
                  {v.steps.map((s: { title: string; description: string; duration?: string }, i: number) => (
                    <li key={s.title} className="flex gap-4 rounded-lg border border-stone-200 p-5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand font-bold text-white">
                        {i + 1}
                      </span>
                      <div>
                        <h3 className="font-semibold text-stone-900">
                          {s.title}
                          {s.duration ? <span className="ml-2 text-sm font-normal text-stone-500">({s.duration})</span> : null}
                        </h3>
                        <p className="mt-1 text-stone-700">{s.description}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </Section>
            );
          case "faq":
            return (
              <Section key={b.id} anchor={v.anchor}>
                <H2>{v.heading}</H2>
                <div className="divide-y divide-stone-200 rounded-lg border border-stone-200">
                  {v.items.map((q: { question: string; answer: string }) => (
                    // <details> içerik HTML'de bulunur: tarayıcı ve AI tarayıcıları cevabı okuyabilir
                    <details key={q.question} className="group p-5">
                      <summary className="cursor-pointer list-none font-semibold text-stone-900">
                        <h3 className="inline">{q.question}</h3>
                      </summary>
                      <RichText html={q.answer} className="mt-3 text-stone-700" />
                    </details>
                  ))}
                </div>
              </Section>
            );
          case "gallery":
            return (
              <Section key={b.id} anchor={v.anchor}>
                {v.heading ? <H2>{v.heading}</H2> : null}
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                  {v.images.map((g: { image: Img; caption?: string; alt?: string }, i: number) =>
                    g.image ? (
                      <figure key={i}>
                        <Image
                          src={withBase(g.image.url)}
                          alt={g.alt || g.image.alt}
                          width={g.image.width}
                          height={g.image.height}
                          sizes="(min-width: 768px) 33vw, 50vw"
                          className="aspect-[4/3] rounded-lg object-cover"
                        />
                        {g.caption ? <figcaption className="mt-1 text-sm text-stone-600">{g.caption}</figcaption> : null}
                      </figure>
                    ) : null,
                  )}
                </div>
              </Section>
            );
          case "featured_projects": {
            type Chosen = { id: number; title: string; path: string; summary: string; status: ProjectCardData["status"]; district: string | null; unit_count?: number | null; is_demo?: boolean; thumb: Img };
            const items = (v.projects as (Chosen | null)[]).filter((p): p is Chosen => Boolean(p));
            if (!items.length) return null;
            return (
              <Section key={b.id} anchor={v.anchor}>
                <div className="mb-6 flex items-end justify-between gap-4">
                  <h2 className="text-2xl font-bold text-stone-900 md:text-3xl">{v.heading}</h2>
                  <Link href="/projeler/" className="shrink-0 text-sm font-semibold text-brand hover:underline">
                    Tüm projeler →
                  </Link>
                </div>
                <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((p) => (
                    <li key={p.id}>
                      <ProjectCard
                        p={{ id: p.id, title: p.title, path: p.path, summary: p.summary, status: p.status, district: p.district, unitCount: p.unit_count, isDemo: p.is_demo, thumb: p.thumb }}
                      />
                    </li>
                  ))}
                </ul>
              </Section>
            );
          }
          case "services":
            return (
              <Section key={b.id} anchor={v.anchor}>
                <H2>{v.heading}</H2>
                {v.intro ? <p className="-mt-2 mb-8 max-w-3xl text-stone-700">{v.intro}</p> : null}
                <ul className={`grid gap-5 sm:grid-cols-2 ${v.items.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
                  {v.items.map((it: { title: string; description: string; href?: string; link_label?: string }) => (
                    <li key={it.title} className="flex flex-col rounded-xl border border-stone-200 p-6">
                      <span className="mb-4 block h-1 w-10 rounded bg-brand" aria-hidden="true" />
                      <h3 className="text-lg font-semibold text-stone-900">{it.title}</h3>
                      <p className="mt-2 flex-1 text-sm text-stone-700">{it.description}</p>
                      {it.href ? (
                        <Link href={it.href} className="mt-4 text-sm font-semibold text-brand hover:underline">
                          {it.link_label || "Detaylı bilgi"} →
                        </Link>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </Section>
            );
          case "testimonial":
            return v.testimonial ? (
              <Section key={b.id} anchor={v.anchor}>
                <blockquote className="rounded-lg bg-stone-50 p-6">
                  <p className="text-lg italic text-stone-800">“{v.testimonial.quote}”</p>
                  <footer className="mt-3 text-sm text-stone-600">
                    {v.testimonial.author_name}
                    {v.testimonial.context ? ` · ${v.testimonial.context}` : ""}
                  </footer>
                </blockquote>
              </Section>
            ) : null;
          case "documents":
            return (
              <Section key={b.id} anchor={v.anchor}>
                {v.heading ? <H2>{v.heading}</H2> : null}
                <ul className="list-disc pl-6">
                  {v.documents.filter(Boolean).map((d: { title: string; url: string; file_extension: string }) => (
                    <li key={d.url}>
                      <a href={withBase(d.url)} className="text-brand underline">
                        {d.title} ({d.file_extension.toUpperCase()})
                      </a>
                    </li>
                  ))}
                </ul>
              </Section>
            );
          case "cta_banner":
            return (
              <Section key={b.id} anchor={v.anchor}>
                <div className="flex flex-col items-start gap-4 rounded-xl bg-brand p-8 text-white md:flex-row md:items-center md:justify-between">
                  <div>
                    <h2 className="text-2xl font-bold">{v.heading}</h2>
                    {v.text ? <p className="mt-2 opacity-90">{v.text}</p> : null}
                  </div>
                  <Link href={v.cta.href} className="rounded-md bg-white px-5 py-3 font-semibold text-brand">
                    {v.cta.label}
                  </Link>
                </div>
              </Section>
            );
          default:
            if (process.env.NODE_ENV !== "production") console.warn("Bilinmeyen blok:", b.type);
            return null;
        }
      })}
    </>
  );
}
