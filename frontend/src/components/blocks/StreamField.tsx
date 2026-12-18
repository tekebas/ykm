import Image from "next/image";
import Link from "next/link";

import { ProjectGrid, type ProjectCardData } from "@/components/projects/ProjectCard";
import { ElevationArt } from "@/components/art/ElevationArt";
import { HeroRotator } from "./HeroRotator";
import { HeroSlider, type HeroSlide } from "./HeroSlider";
import { withBase } from "@/lib/site";
import type { Image as Img, StreamBlock } from "@/lib/types";

import { RichText } from "./RichText";
import { Calculators } from "@/components/calculators/Calculators";
import { FOUNDING } from "@/lib/brands";

type Cta = { label: string; href: string; variant: "primary" | "secondary" };

/**
 * Başlıkta vurgu: editör `*kelime*` yazarsa italik bronz olur (ör. "Kentsel dönüşümde binanız yenilenir, *komşuluğunuz kalır.*").
 * Yıldızlar metinden düşer; ekran okuyucu ve arama motoru düz metni görür.
 */
export function Emph({ text, tone = "brand" }: { text: string; tone?: "brand" | "gilt" }) {
  const parts = text.split(/\*([^*]+)\*/g);
  return (
    <>
      {parts.map((p, i) =>
        i % 2 ? (
          <em key={i} className={tone === "gilt" ? "text-gilt" : "text-accent"}>
            {p}
          </em>
        ) : (
          p
        ),
      )}
    </>
  );
}

function CtaLink({ cta, onDark = false }: { cta: Cta; onDark?: boolean }) {
  const primary = cta.variant === "primary";
  const cls = primary ? (onDark ? "btn btn-gilt" : "btn btn-gilt") : onDark ? "link-line text-fg" : "link-line text-fg";
  const body = (
    <>
      {cta.label}
      {primary ? <span aria-hidden="true">→</span> : null}
    </>
  );
  return cta.href.startsWith("/") ? (
    <Link href={cta.href} className={cls}>
      {body}
    </Link>
  ) : (
    <a href={withBase(cta.href)} rel="noopener" className={cls}>
      {body}
    </a>
  );
}

function Hero({ v, isFirst, showcase = false }: { v: Record<string, unknown>; isFirst: boolean; showcase?: boolean }) {
  const H = isFirst ? "h1" : "h2"; // sayfada tek H1
  const image = v.image as Img;
  const highlights = (v.highlights as string[] | undefined) ?? [];
  const heading = String(v.heading);
  const long = heading.replace(/\*/g, "").length > 56;
  type Chosen = {
    id: number;
    title: string;
    path: string;
    district: string | null;
    neighbourhood?: string | null;
    status?: HeroSlide["status"];
    unit_count?: number | null;
    floor_count?: number | null;
    hero?: Img;
    hero_square?: Img;
    cover?: Img;
    thumb?: Img;
  };
  const slides: HeroSlide[] = ((v.projects as (Chosen | null)[] | undefined) ?? [])
    .filter((p): p is Chosen => Boolean(p && (p.hero || p.cover || p.thumb)))
    .map((p) => ({
      id: p.id,
      title: p.title,
      path: p.path,
      district: p.district,
      neighbourhood: p.neighbourhood,
      status: p.status,
      facts: [
        p.unit_count ? `${p.unit_count} bağımsız bölüm` : "",
        p.floor_count ? `${p.floor_count} kat` : "",
      ].filter(Boolean),
      url: (p.hero ?? p.cover ?? p.thumb)!.url,
      squareUrl: p.hero_square?.url,
    }));

  // Ana sayfa: açılış ekranı gayrimenkul projesi vitrini; kentsel dönüşüm mesajı hemen altındaki bölümde
  if (showcase && slides.length) {
    return (
      <>
        <HeroSlider slides={slides} eyebrow="Kanca İnşaat · Konut projeleri" />
        <UrbanIntro v={v} H={H} highlights={highlights} />
      </>
    );
  }

  const text = (
    <div className="max-w-3xl md:w-[62%]">
      {v.eyebrow ? <p className="eyebrow rise text-gilt">{String(v.eyebrow)}</p> : null}
      <H className={`display mt-7 leading-[0.98] ${long ? "text-[2.6rem] md:text-6xl xl:text-7xl" : "text-[3.2rem] md:text-7xl xl:text-[6.5rem]"}`}>
        <Emph text={heading} tone="gilt" />
      </H>
      {v.subheading ? (
        <p className="rise rise-2 mt-8 max-w-lg text-lg leading-relaxed text-stone-700">{String(v.subheading)}</p>
      ) : null}
      {(v.ctas as Cta[] | undefined)?.length ? (
        <div className="rise rise-3 mt-11 flex flex-wrap items-center gap-x-8 gap-y-5">
          {(v.ctas as Cta[]).map((c) => (
            <CtaLink key={c.href + c.label} cta={c} onDark />
          ))}
        </div>
      ) : null}
    </div>
  );

  // İç sayfa vitrini: mesaj solda, arkada proje kapakları döner
  if (slides.length) return <HeroRotator slides={slides}>{text}</HeroRotator>;

  return (
    <section className="relative isolate overflow-hidden bg-night text-fg">
      {image ? (
        // Editör görseli: tam genişlik arka plan + okunabilirlik için koyu degrade
        <>
          <Image src={withBase(image.url)} alt={image.alt} fill priority={isFirst} sizes="100vw" className="-z-20 object-cover" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-night via-night/80 to-night/20" aria-hidden="true" />
        </>
      ) : (
        // Görsel yoksa: özgün mimari çizim (statik SVG)
        <div className="absolute inset-y-0 right-0 -z-10 hidden w-[58%] md:block" aria-hidden="true">
          <ElevationArt className="absolute inset-x-0 bottom-0 h-[82%] w-full opacity-60" />
        </div>
      )}
      <div className="container-x flex min-h-[calc(100svh-5rem)] flex-col justify-end pb-10 pt-24 md:min-h-[44rem]">
        {text}
        {highlights.length ? (
          <ul className={`mt-20 grid gap-x-8 border-t border-white/10 pt-5 sm:grid-cols-2 md:mt-24 ${highlights.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
            {highlights.map((h, i) => (
              <li key={h} className="eyebrow flex gap-3 py-2 text-stone-500">
                <span className="text-gilt">{String(i + 1).padStart(2, "0")}</span>
                {h}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}

/**
 * Ana sayfada proje vitrininin hemen altı: kentsel dönüşüm mesajı (hero bloğunun başlık, metin ve
 * düğmeleri; panelden düzenlenir). Sayfanın H1'i burada. Proje bağlantısı vitrinde olduğu için tekrar edilmez.
 */
function UrbanIntro({ v, H, highlights }: { v: Record<string, unknown>; H: "h1" | "h2"; highlights: string[] }) {
  const ctas = ((v.ctas as Cta[] | undefined) ?? []).filter((c) => !c.href.startsWith("/projeler"));
  return (
    <section id="kentsel-donusum" className="scroll-mt-20 bg-ground text-fg">
      <div className="container-x py-14 md:py-28">
        <div className="grid gap-6 md:gap-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            {v.eyebrow ? <p className="eyebrow text-accent">{String(v.eyebrow)}</p> : null}
            <H className="display mt-4 text-[2.3rem] leading-[1.04] md:mt-6 md:text-6xl xl:text-7xl">
              <Emph text={String(v.heading)} />
            </H>
          </div>
          <div className="lg:col-span-5">
            {v.subheading ? (
              <p className="text-lg leading-relaxed text-stone-600 md:text-lg">{String(v.subheading)}</p>
            ) : null}
            {ctas.length ? (
              <div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-5 md:mt-9">
                {ctas.map((c, i) => (
                  <CtaLink key={c.href + c.label} cta={i === 0 ? { ...c, variant: "primary" } : c} />
                ))}
                <Link href="/kentsel-donusum/" className="link-line text-fg">
                  Kentsel dönüşüm süreci
                </Link>
              </div>
            ) : null}
          </div>
        </div>
        {highlights.length ? (
          <ul className={`mt-10 hidden gap-x-8 border-t hairline pt-5 sm:grid sm:grid-cols-2 md:mt-16 ${highlights.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
            {highlights.map((h, i) => (
              <li key={h} className="eyebrow flex gap-3 py-2 text-stone-600">
                <span className="text-accent">{String(i + 1).padStart(2, "0")}</span>
                {h}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}

type Tone = "ground" | "raised" | "night";
const TONE: Record<Tone, string> = {
  ground: "bg-ground text-fg",
  raised: "bg-raised text-fg",
  night: "bg-night text-fg",
};

/** Editoryal ızgara: solda bölüm numarası, sağda içerik. */
function Section({
  anchor,
  index,
  tone = "ground",
  heading,
  intro,
  aside,
  children,
}: {
  anchor?: string;
  index?: number;
  tone?: Tone;
  heading?: string;
  intro?: string;
  aside?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const dark = tone === "night";
  // İç sayfalar (numarasız bölümler) daha sıkı: art arda gelen metin bölümleri arasında büyük boşluk kalmasın.
  // Aynı zemin rengindeki ardışık bölümlerde üst boşluk ayrıca kaldırılır (globals.css: .sec + .sec).
  const compact = index === undefined;
  return (
    <section id={anchor || undefined} data-tone={tone} className={`sec ${TONE[tone]} scroll-mt-20`}>
      <div className={`container-x ${compact ? "py-12 md:py-20" : "py-16 md:py-36"}`}>
        {heading ? (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-3">
              {index ? (
                <p className={`eyebrow flex items-center gap-4 ${dark ? "text-gilt" : "text-accent"}`}>
                  {String(index).padStart(2, "0")}
                  <span className={`h-px w-12 ${dark ? "bg-gilt/40" : "bg-accent/40"}`} aria-hidden="true" />
                </p>
              ) : null}
            </div>
            <div className="lg:col-span-9">
              <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
                <h2 className="display max-w-4xl text-[2.2rem] leading-[1.06] md:text-6xl">
                  <Emph text={heading} tone={dark ? "gilt" : "brand"} />
                </h2>
                {aside}
              </div>
              {intro ? (
                <p className={`mt-5 max-w-2xl text-lg md:mt-7 md:text-lg leading-relaxed ${dark ? "text-stone-600" : "text-stone-600"}`}>{intro}</p>
              ) : null}
            </div>
          </div>
        ) : null}
        <div className={heading ? (compact ? "mt-8 md:mt-10" : "mt-10 md:mt-24") : ""}>{children}</div>
      </div>
    </section>
  );
}

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

type ServiceItem = { title: string; description: string; href?: string; link_label?: string; image?: Img; image_is_illustrative?: boolean };

/** Fotoğraflı hizmet kartları. ("Temsili görsel" notu ufuk'un isteğiyle kaldırıldı, 2026-12-13.) */
function ServiceCards({ items }: { items: ServiceItem[] }) {
  return (
    // Mobilde yatay kaydırmalı şerit (sayfa boyunu ~1700 px kısaltır); md'den itibaren ızgara
    <ul
      className={`-mx-6 flex snap-x snap-mandatory scroll-px-6 gap-5 overflow-x-auto px-6 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:gap-x-8 md:gap-y-14 md:overflow-visible md:px-0 md:pb-0 md:grid-cols-2 ${items.length === 4 ? "xl:grid-cols-4" : "lg:grid-cols-3"}`}
    >
      {items.map((it, i) => (
        <li key={it.title} className="reveal group relative flex w-[80%] shrink-0 snap-start flex-col md:w-auto">
          <div className="relative aspect-[4/3] overflow-hidden bg-night">
            {it.image ? (
              <Image
                src={withBase(it.image.url)}
                alt={it.image.alt || ""}
                fill
                sizes="(min-width: 1280px) 25vw, (min-width: 768px) 50vw, 80vw"
                className="object-cover transition-transform duration-[1.6s] ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />
            ) : (
              <ElevationArt className="absolute inset-0 h-full w-full text-gilt/40" />
            )}
            <span className="eyebrow absolute left-4 top-4 text-fg drop-shadow">{ROMAN[i] ?? i + 1}</span>
          </div>
          <h3 className="display mt-6 text-[1.75rem] leading-tight">
            {it.href ? (
              <Link href={it.href} className="after:absolute after:inset-0 focus-visible:outline-none">
                {it.title}
              </Link>
            ) : (
              it.title
            )}
          </h3>
          <p className="mt-3 text-[17px] leading-relaxed text-stone-600">{it.description}</p>
          {it.href ? (
            <span className="eyebrow mt-auto pt-5 text-accent" aria-hidden="true">
              {it.link_label || "Detaylı bilgi"} <span className="inline-block transition-transform duration-500 group-hover:translate-x-1">→</span>
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

export function StreamField({
  blocks,
  hasH1 = false,
  showcase = false,
}: {
  blocks: StreamBlock[];
  hasH1?: boolean;
  /** Ana sayfa: hero proje vitrinine dönüşür, kentsel dönüşüm mesajı altına iner */
  showcase?: boolean;
}) {
  // Sayfada tek H1: yalnız ilk hero bloğu (sayfa başlığı ayrıca H1 değilse)
  const h1HeroId = hasH1 ? null : (blocks.find((b) => b.type === "hero")?.id ?? null);
  let n = 0; // başlıklı bölümlerin sıra numarası
  return (
    <>
      {blocks.map((b) => {
        const v = b.value as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
        // Bölüm numarası yalnız ana sayfa gibi hero'lu akışta; iç sayfada birden çok StreamField numarayı yeniden başlatırdı
        const idx = !hasH1 && v.heading && b.type !== "hero" && b.type !== "cta_banner" ? ++n : undefined;
        switch (b.type) {
          case "hero":
            return <Hero key={b.id} v={v} isFirst={b.id === h1HeroId} showcase={showcase && b.id === h1HeroId} />;
          case "rich_text":
            // Hakkımızda > Tarihçemiz: kuruluş yılı büyük rakamla, metin panelden
            if (v.anchor === "tarihce")
              return (
                <section key={b.id} id="tarihce" data-tone="raised" className="sec scroll-mt-20 bg-raised text-fg">
                  <div className="container-x grid gap-8 py-12 md:py-20 lg:grid-cols-12 lg:gap-12">
                    <div className="lg:col-span-4">
                      <p className="display text-[5.5rem] leading-none text-gilt md:text-[8.5rem]" aria-hidden="true">
                        {FOUNDING.year}
                      </p>
                      <p className="eyebrow mt-3 text-stone-500">Kurucu {FOUNDING.founder} · 2. nesil {FOUNDING.leader}</p>
                    </div>
                    <div className="lg:col-span-8">
                      <h2 className="display text-[2.2rem] leading-[1.06] md:text-6xl">{v.heading}</h2>
                      <div className="mt-6 [&_.prose-ykm]:text-xl [&_.prose-ykm]:text-stone-700">
                        <RichText html={v.body} />
                      </div>
                    </div>
                  </div>
                </section>
              );
            return (
              <Section key={b.id} anchor={v.anchor} index={idx} heading={v.heading}>
                <div className="lg:ml-[25%]">
                  <RichText html={v.body} />
                </div>
              </Section>
            );
          case "stats":
            return (
              <Section key={b.id} anchor={v.anchor} index={idx} heading={v.heading} tone="raised">
                <dl className="grid border-t hairline sm:grid-cols-2 lg:grid-cols-4">
                  {v.items.map((s: { value: string; label: string; source_note?: string }) => (
                    <div key={s.label} className="border-b hairline py-8 pr-6 sm:border-r">
                      <dd className="display text-6xl text-fg">{s.value}</dd>
                      <dt className="eyebrow mt-4 text-stone-600">{s.label}</dt>
                      {s.source_note ? <dd className="mt-2 text-sm text-stone-500">{s.source_note}</dd> : null}
                    </div>
                  ))}
                </dl>
              </Section>
            );
          case "process_steps":
            return (
              <Section key={b.id} anchor={v.anchor} index={idx} heading={v.heading} intro={v.intro} tone="night">
                <ol className="-mx-6 flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 [scrollbar-width:none] md:mx-0 md:grid md:gap-0 md:overflow-visible md:border-t md:px-0 hairline-light md:grid-cols-2 lg:grid-cols-3">
                  {v.steps.map((s: { title: string; description: string; duration?: string }, i: number) => (
                    <li key={s.title} className="w-[78%] shrink-0 snap-start border hairline-light p-6 md:w-auto md:border-0 md:border-b md:px-0 md:py-10 md:pr-10 lg:[&:nth-child(3n+2)]:px-10 lg:[&:nth-child(3n)]:pl-10">
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="display text-4xl text-gilt md:text-6xl" aria-hidden="true">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        {s.duration ? <span className="eyebrow text-stone-500">{s.duration}</span> : null}
                      </div>
                      <h3 className="mt-3 text-lg font-normal tracking-wide text-fg md:mt-6">{s.title}</h3>
                      <p className="mt-2 text-[17px] leading-relaxed text-stone-500 md:mt-3">{s.description}</p>
                    </li>
                  ))}
                </ol>
              </Section>
            );
          case "faq":
            return (
              <Section key={b.id} anchor={v.anchor} index={idx} heading={v.heading}>
                <div className="border-t hairline lg:ml-[25%]">
                  {v.items.map((q: { question: string; answer: string }, qi: number) => (
                    // <details> içerik HTML'de bulunur: tarayıcı ve AI tarayıcıları cevabı okuyabilir.
                    // Mobilde ilk 4 soru görünür (sayfa boyu); diğerleri HTML'de kalır, "Tüm sorular" ile SSS sayfası.
                    <details key={q.question} className={`group border-b hairline ${qi >= 4 ? "max-md:hidden" : ""}`}>
                      <summary className="flex cursor-pointer list-none items-start justify-between gap-8 py-5 md:py-7 [&::-webkit-details-marker]:hidden">
                        <h3 className="display text-[1.35rem] leading-snug md:text-[1.9rem]">{q.question}</h3>
                        <span className="relative mt-3 block h-4 w-4 shrink-0 text-accent" aria-hidden="true">
                          <span className="absolute inset-x-0 top-1/2 h-px bg-current" />
                          <span className="absolute inset-y-0 left-1/2 w-px bg-current transition-transform duration-500 group-open:scale-y-0" />
                        </span>
                      </summary>
                      <RichText html={q.answer} className="pb-8 pr-12 text-stone-600" />
                    </details>
                  ))}
                  {v.items.length > 4 ? (
                    <Link href="/sss/" className="link-line mt-8 text-fg md:hidden">
                      Tüm sorular <span aria-hidden="true">→</span>
                    </Link>
                  ) : null}
                </div>
              </Section>
            );
          case "gallery":
            return (
              <Section key={b.id} anchor={v.anchor} index={idx} heading={v.heading}>
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6">
                  {v.images.map((g: { image: Img; caption?: string; alt?: string }, i: number) =>
                    g.image ? (
                      <figure key={i} className={i % 5 === 0 ? "col-span-2 row-span-2" : ""}>
                        <Image
                          src={withBase(g.image.url)}
                          alt={g.alt || g.image.alt}
                          width={g.image.width}
                          height={g.image.height}
                          sizes="(min-width: 768px) 33vw, 50vw"
                          className="h-full w-full object-cover"
                        />
                        {g.caption ? <figcaption className="eyebrow mt-3 text-stone-500">{g.caption}</figcaption> : null}
                      </figure>
                    ) : null,
                  )}
                </div>
              </Section>
            );
          case "featured_projects": {
            type Chosen = { id: number; title: string; path: string; summary: string; status: ProjectCardData["status"]; district: string | null; unit_count?: number | null; is_demo?: boolean; thumb: Img; cover?: Img; photo_count?: number };
            const items = (v.projects as (Chosen | null)[]).filter((p): p is Chosen => Boolean(p));
            if (!items.length) return null;
            return (
              <Section
                key={b.id}
                anchor={v.anchor}
                index={idx}
                heading={v.heading}
                tone="raised"
                aside={
                  <Link href="/projeler/" className="link-line shrink-0 text-fg">
                    Tüm projeler
                  </Link>
                }
              >
                {v.stats?.projects ? <PortfolioStats stats={v.stats} /> : null}
                <ProjectGrid
                  scroller
                  items={items.map((p) => ({ id: p.id, title: p.title, path: p.path, summary: p.summary, status: p.status, district: p.district, unitCount: p.unit_count, isDemo: p.is_demo, thumb: p.thumb, cover: p.cover, photoCount: p.photo_count }))}
                />
              </Section>
            );
          }
          case "services": {
            const linked = v.items.some((it: { href?: string }) => it.href);
            const pictured = v.items.some((it: { image?: Img }) => it.image);
            return (
              <Section key={b.id} anchor={v.anchor} index={idx} heading={v.heading} intro={v.intro}>
                {pictured ? (
                  <ServiceCards items={v.items} />
                ) : linked ? (
                  // Bağlantılı hizmetler: satır listesi, tüm satır tıklanabilir
                  <ul className="border-t hairline lg:ml-[25%]">
                    {v.items.map((it: { title: string; description: string; href?: string; link_label?: string }, i: number) => (
                      <li key={it.title} className="group relative grid gap-3 border-b hairline py-9 md:grid-cols-[4rem_1fr_1.25fr_2rem] md:items-baseline md:gap-8">
                        <span className="eyebrow text-accent">{ROMAN[i] ?? i + 1}</span>
                        <h3 className="display text-3xl md:text-[2.1rem]">
                          {it.href ? (
                            <Link href={it.href} className="after:absolute after:inset-0 focus-visible:outline-none">
                              {it.title}
                            </Link>
                          ) : (
                            it.title
                          )}
                        </h3>
                        <p className="text-[17px] leading-relaxed text-stone-600">{it.description}</p>
                        {it.href ? (
                          <span className="hidden text-accent transition-transform duration-500 group-hover:translate-x-1 md:block" aria-hidden="true">
                            →
                          </span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : (
                  // İlke/değer listesi: yan yana sütunlar
                  <ul className={`grid gap-12 border-t hairline pt-10 md:grid-cols-2 ${v.items.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
                    {v.items.map((it: { title: string; description: string }, i: number) => (
                      <li key={it.title}>
                        <span className="eyebrow text-accent">{ROMAN[i] ?? i + 1}</span>
                        <h3 className="display mt-5 text-3xl">{it.title}</h3>
                        <p className="mt-4 max-w-sm text-[17px] leading-relaxed text-stone-600">{it.description}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </Section>
            );
          }
          case "testimonial":
            return v.testimonial ? (
              <Section key={b.id} anchor={v.anchor} tone="raised">
                <figure className="mx-auto max-w-4xl text-center">
                  <blockquote className="display text-3xl leading-snug md:text-5xl">“{v.testimonial.quote}”</blockquote>
                  <figcaption className="eyebrow mt-10 text-stone-600">
                    {v.testimonial.author_name}
                    {v.testimonial.context ? ` · ${v.testimonial.context}` : ""}
                  </figcaption>
                </figure>
              </Section>
            ) : null;
          case "documents":
            return (
              <Section key={b.id} anchor={v.anchor} index={idx} heading={v.heading}>
                <ul className="border-t hairline lg:ml-[25%]">
                  {v.documents.filter(Boolean).map((d: { title: string; url: string; file_extension: string }) => (
                    <li key={d.url} className="border-b hairline">
                      <a href={withBase(d.url)} className="flex items-baseline justify-between gap-6 py-5 hover:text-accent">
                        <span className="text-lg">{d.title}</span>
                        <span className="eyebrow text-stone-500">{d.file_extension.toUpperCase()} ↓</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </Section>
            );
          case "district_links": {
            type Group = { key: string; label: string; items: { name: string; path: string | null }[] };
            const groups = (v.groups as Group[]).filter((g) => g.items.length);
            if (!groups.length) return null;
            return (
              <Section key={b.id} anchor={v.anchor} index={idx} heading={v.heading} intro={v.intro} tone="raised">
                <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
                  {groups.map((g) => (
                    <div key={g.key}>
                      <h3 className="eyebrow flex items-center justify-between border-b border-fg pb-4 text-fg">
                        {g.label} <span className="text-stone-500">{String(g.items.length).padStart(2, "0")} ilçe</span>
                      </h3>
                      <ul className="grid grid-cols-2 sm:grid-cols-3">
                        {g.items.map((d) =>
                          d.path ? (
                            <li key={d.name} className="border-b hairline">
                              <Link href={d.path} className="group flex items-center justify-between gap-2 py-3.5 pr-4 text-[17px] text-stone-700 transition-colors hover:text-accent">
                                {d.name}
                                <span className="text-accent opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true">→</span>
                              </Link>
                            </li>
                          ) : null,
                        )}
                      </ul>
                    </div>
                  ))}
                </div>
              </Section>
            );
          }
          case "calculators":
            return (
              <Section key={b.id} anchor={v.anchor} index={idx} heading={v.heading} intro={v.intro} tone="raised">
                <Calculators />
              </Section>
            );
          case "cta_banner":
            return (
              <section key={b.id} id={v.anchor || undefined} className="bg-ground">
                <div className="container-x py-20 md:py-28">
                  <div className="grid gap-8 border-y hairline py-14 md:grid-cols-[1.5fr_1fr] md:items-center">
                    <div>
                      <h2 className="display text-4xl leading-tight md:text-5xl">
                        <Emph text={v.heading} />
                      </h2>
                      {v.text ? <p className="mt-4 max-w-xl text-lg text-stone-600">{v.text}</p> : null}
                    </div>
                    <div className="md:text-right">
                      <Link href={v.cta.href} className="btn btn-gilt">
                        {v.cta.label} <span aria-hidden="true">→</span>
                      </Link>
                    </div>
                  </div>
                </div>
              </section>
            );
          default:
            if (process.env.NODE_ENV !== "production") console.warn("Bilinmeyen blok:", b.type);
            return null;
        }
      })}
    </>
  );
}

type Stats = { projects: number; completed: number; districts: number };

/** Portföy sayaçları: backend'in saydığı gerçek, yayındaki projeler (elle yazılmış rakam yok). */
function PortfolioStats({ stats }: { stats: Stats }) {
  const rows = [
    [stats.completed, "tamamlanan proje"],
    [stats.projects, "proje portföyü"],
    [stats.districts, "İstanbul ilçesi"],
  ].filter(([n]) => Number(n) > 0) as [number, string][];
  return (
    <dl className="mb-12 grid grid-cols-3 gap-4 border-y hairline py-8 md:mb-16 md:gap-10">
      {rows.map(([n, label]) => (
        <div key={label} className="flex flex-col">
          <dt className="eyebrow order-2 mt-2 block !text-xs text-stone-500">{label}</dt>
          <dd className="phone order-1 text-4xl md:text-6xl">{String(n).padStart(2, "0")}</dd>
        </div>
      ))}
    </dl>
  );
}
