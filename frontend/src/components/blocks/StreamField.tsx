import Image from "next/image";
import Link from "next/link";

import { LazyHeroScene } from "@/components/three/LazyHeroScene";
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
    <a href={cta.href} rel="noopener" className={`inline-flex rounded-md px-5 py-3 font-semibold ${cls}`}>
      {cta.label}
    </a>
  );
}

function Hero({ v, isFirst }: { v: Record<string, unknown>; isFirst: boolean }) {
  const H = isFirst ? "h1" : "h2"; // sayfada tek H1
  const image = v.image as Img;
  return (
    <section className="relative overflow-hidden bg-stone-50">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 md:grid-cols-2 md:py-24">
        <div className="relative z-10">
          {v.eyebrow ? <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-brand">{String(v.eyebrow)}</p> : null}
          <H className="text-4xl font-bold leading-tight text-stone-900 md:text-5xl">{String(v.heading)}</H>
          {v.subheading ? <p className="mt-4 text-lg text-stone-700">{String(v.subheading)}</p> : null}
          <div className="mt-8 flex flex-wrap gap-3">
            {((v.ctas as Cta[]) ?? []).map((c) => (
              <CtaLink key={c.href + c.label} cta={c} />
            ))}
          </div>
        </div>
        {/* Sabit oranlı kutu: 3D/görsel gelince CLS oluşmaz */}
        <div className="relative aspect-[4/3] w-full">
          {image ? (
            <Image
              src={image.url}
              alt={image.alt}
              fill
              priority={isFirst}
              sizes="(min-width: 768px) 50vw, 100vw"
              className="rounded-xl object-cover"
            />
          ) : null}
          {v.show_3d_scene ? <LazyHeroScene className="absolute inset-0" /> : null}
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
                          src={g.image.url}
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
          case "featured_projects":
            return (
              <Section key={b.id} anchor={v.anchor}>
                <H2>{v.heading}</H2>
                <ul className="grid gap-6 md:grid-cols-3">
                  {(v.projects as ({ id: number; title: string; path: string; summary: string; district: string | null; thumb: Img } | null)[])
                    .filter((p): p is NonNullable<typeof p> => Boolean(p))
                    .map((p) => (
                      <li key={p.id} className="overflow-hidden rounded-lg border border-stone-200">
                        <Link href={p.path}>
                          {p.thumb ? (
                            <Image src={p.thumb.url} alt={p.thumb.alt} width={p.thumb.width} height={p.thumb.height} className="aspect-[16/10] object-cover" />
                          ) : null}
                          <div className="p-4">
                            <h3 className="font-semibold">{p.title}</h3>
                            {p.district ? <p className="text-sm text-stone-500">{p.district}</p> : null}
                            <p className="mt-2 text-sm text-stone-700">{p.summary}</p>
                          </div>
                        </Link>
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
                      <a href={d.url} className="text-brand underline">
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
