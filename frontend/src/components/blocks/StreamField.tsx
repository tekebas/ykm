import { Fragment } from "react";

import Image from "next/image";
import Link from "next/link";

import { ProjectGrid, type ProjectCardData } from "@/components/projects/ProjectCard";
import { ElevationArt } from "@/components/art/ElevationArt";
import { HeroRotator } from "./HeroRotator";
import { HeroSlider, type HeroSlide } from "./HeroSlider";
import { heroFilm } from "@/lib/hero-films";
import { withBase } from "@/lib/site";
import type { Image as Img, StreamBlock } from "@/lib/types";

import { RichText } from "./RichText";
import { FOUNDING } from "@/lib/brands";
import { CountUp } from "@/components/motion/CountUp";
import { getLocalizer, localizeHtml } from "@/i18n/paths";
import { getLang, getT } from "@/i18n/server";
import type { TFunction } from "@/i18n/translate";

/** Çeviri ve adres yerelleştirme: StreamField bir kez alır, yardımcı bileşenlere geçer. */
/** `tr`: panelde yazılan görsel açıklamaları (alt) Türkçedir; başka dillerde gösterilmez. */
type I18n = { t: TFunction; L: (href: string) => string; tr: boolean };

/** Kentsel Dönüşüm sayfasındaki hesaplama girişi: araçların kendisi /kentsel-donusum/hesaplama/ sayfasında. */
const CALC_TOOLS = [
  { href: "/kentsel-donusum/hesaplama/#kapasite", title: "Daire kapasitesi", desc: "Arsanıza emsale göre kaç daire sığar?" },
  { href: "/kentsel-donusum/hesaplama/#maliyet", title: "İnşaat maliyeti", desc: "Yeni binanın kabaca yapım bedeli." },
  { href: "/kentsel-donusum/hesaplama/#destek", title: "Devlet destekleri", desc: "Kira yardımı, hibe ve kredi taksiti." },
] as const;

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

function CtaLink({ cta, onDark = false, i18n }: { cta: Cta; onDark?: boolean; i18n: I18n }) {
  const primary = cta.variant === "primary";
  const cls = primary ? (onDark ? "btn btn-gilt" : "btn btn-gilt") : onDark ? "link-line text-fg" : "link-line text-fg";
  const body = (
    <>
      {cta.label}
      {primary ? <span className="dir-arrow" aria-hidden="true">→</span> : null}
    </>
  );
  return cta.href.startsWith("/") ? (
    <Link href={i18n.L(cta.href)} className={cls}>
      {body}
    </Link>
  ) : (
    <a href={withBase(cta.href)} rel="noopener" className={cls}>
      {body}
    </a>
  );
}

function Hero({
  v,
  isFirst,
  showcase = false,
  introExtra,
  i18n,
}: {
  v: Record<string, unknown>;
  isFirst: boolean;
  showcase?: boolean;
  introExtra?: React.ReactNode;
  i18n: I18n;
}) {
  const { t } = i18n;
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
    hero_tall?: Img;
    cover?: Img;
    thumb?: Img;
  };
  const slides: HeroSlide[] = ((v.projects as (Chosen | null)[] | undefined) ?? [])
    .filter((p): p is Chosen => Boolean(p && (p.hero || p.cover || p.thumb)))
    .map((p) => ({
      id: p.id,
      title: p.title,
      path: p.path,
      district: p.district ? t(p.district) : p.district,
      neighbourhood: p.neighbourhood,
      status: p.status,
      facts: [
        p.unit_count ? t("{n} daire", { n: p.unit_count }) : "",
        p.floor_count ? t("{n} kat", { n: p.floor_count }) : "",
      ].filter(Boolean),
      url: (p.hero ?? p.cover ?? p.thumb)!.url,
      tallUrl: p.hero_tall?.url,
      film: showcase ? heroFilm(p.path) : undefined,
    }));

  // Ana sayfa: açılış ekranı gayrimenkul projesi vitrini; kentsel dönüşüm mesajı hemen altındaki bölümde
  if (showcase && slides.length) {
    return (
      <>
        <HeroSlider slides={slides} eyebrow={t("Kanca İnşaat · Konut projeleri")} />
        <UrbanIntro v={v} H={H} highlights={highlights} extra={introExtra} i18n={i18n} />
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
            <CtaLink key={c.href + c.label} cta={c} onDark i18n={i18n} />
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
          <Image src={withBase(image.url)} alt={i18n.tr ? image.alt : ""} fill priority={isFirst} sizes="100vw" className="-z-20 object-cover" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r rtl:bg-gradient-to-l from-night via-night/80 to-night/20" aria-hidden="true" />
        </>
      ) : (
        // Görsel yoksa: özgün mimari çizim (statik SVG)
        <div className="absolute inset-y-0 end-0 -z-10 hidden w-[58%] md:block" aria-hidden="true">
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
function UrbanIntro({
  v,
  H,
  highlights,
  extra,
  i18n,
}: {
  v: Record<string, unknown>;
  H: "h1" | "h2";
  highlights: string[];
  /** Ana sayfa: başlığın hemen altında imar sorgusu kısa formu */
  extra?: React.ReactNode;
  i18n: I18n;
}) {
  const ctas = ((v.ctas as Cta[] | undefined) ?? []).filter((c) => !c.href.startsWith("/projeler"));
  return (
    <section id="kentsel-donusum" data-tone="ivory" className="sec tone-ivory scroll-mt-20 bg-ground text-fg">
      <div className="container-x py-14 md:py-20">
        <div className="grid gap-8 md:gap-12 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            {v.eyebrow ? (
              <p className="eyebrow flex items-center gap-4 text-accent">
                <span className="h-px w-10 bg-current" aria-hidden="true" />
                {String(v.eyebrow)}
              </p>
            ) : null}
            <H className="display mt-5 text-[2.75rem] font-semibold leading-[1] md:mt-6 md:text-7xl xl:text-[5.5rem]">
              <Emph text={String(v.heading)} />
            </H>
          </div>
          <div className="lg:col-span-4 lg:pb-3">
            {v.subheading ? <p className="text-xl leading-relaxed text-stone-600">{String(v.subheading)}</p> : null}
            {ctas.length ? (
              <div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-5 md:mt-9">
                {ctas.map((c, i) => (
                  <CtaLink key={c.href + c.label} cta={i === 0 ? { ...c, variant: "primary" } : c} i18n={i18n} />
                ))}
                <Link href={i18n.L("/kentsel-donusum/")} className="link-line text-fg">
                  {i18n.t("Kentsel dönüşüm süreci")}
                </Link>
              </div>
            ) : null}
          </div>
        </div>
        {extra}
        {highlights.length ? (
          <ul className={`mt-10 grid gap-4 md:mt-12 ${highlights.length === 4 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3"}`}>
            {highlights.map((h, i) => (
              <li key={h} className="group flex items-center gap-5 border hairline bg-surface px-6 py-5 transition-[transform,box-shadow] duration-500 hover:-translate-y-1 hover:shadow-[0_24px_50px_-28px_rgb(15_22_64/0.45)]">
                <span className="display text-5xl leading-none text-accent">{String(i + 1).padStart(2, "0")}</span>
                <span className="text-[17px] font-medium leading-snug">{h}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}

type Tone = "ivory" | "sand" | "ground" | "raised" | "night";
const TONE: Record<Tone, string> = {
  ivory: "tone-ivory bg-ground text-fg",
  sand: "tone-ivory bg-raised text-fg",
  ground: "tone-navy bg-ground text-fg",
  raised: "tone-navy bg-raised text-fg",
  night: "bg-night text-fg",
};

/**
 * Bölüm: üstte altın çizgili numara/etiket, büyük başlık, sağda isteğe bağlı bağlantı; içerik tam genişlik.
 * Zemin tonu (fildişi / lacivert) bölümden bölüme değişir; içerideki renkler tona göre kendiliğinden döner.
 */
function Section({
  anchor,
  index,
  tone = "ivory",
  heading,
  intro,
  aside,
  className = "",
  children,
}: {
  /** Ek sınıf (ör. mobilde gizleme) */
  className?: string;
  anchor?: string;
  index?: number;
  tone?: Tone;
  heading?: string;
  intro?: string;
  aside?: React.ReactNode;
  children?: React.ReactNode;
}) {
  // İç sayfalar (numarasız bölümler) daha sıkı: art arda gelen metin bölümleri arasında büyük boşluk kalmasın.
  // Aynı zemin rengindeki ardışık bölümlerde üst boşluk ayrıca kaldırılır (globals.css: .sec + .sec).
  const compact = index === undefined;
  return (
    <section id={anchor || undefined} data-tone={tone} className={`sec ${TONE[tone]} scroll-mt-20 ${className}`}>
      <div className={`container-x ${compact ? "py-12 md:py-16" : "py-14 md:py-20"}`}>
        {heading ? (
          <div className="reveal">
            {index ? (
              <p className="eyebrow mb-5 hidden items-center gap-4 text-accent md:mb-7 md:flex">
                <span className="h-px w-10 bg-current" aria-hidden="true" />
                {String(index).padStart(2, "0")}
              </p>
            ) : null}
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <h2 className={`display max-w-5xl font-semibold leading-[1.02] ${compact ? "text-[2.3rem] md:text-5xl" : "text-[2.6rem] md:text-6xl"}`}>
                <Emph text={heading} />
              </h2>
              {aside}
            </div>
            {intro ? <p className="mt-5 max-w-2xl text-lg leading-relaxed text-stone-600 md:mt-7 md:text-xl">{intro}</p> : null}
          </div>
        ) : null}
        <div className={heading ? (compact ? "mt-8 md:mt-10" : "mt-8 md:mt-12") : ""}>{children}</div>
      </div>
    </section>
  );
}

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

type ServiceItem = { title: string; description: string; href?: string; link_label?: string; image?: Img; image_is_illustrative?: boolean };

/** Fotoğraflı hizmet kartları. ("Temsili görsel" notu ufuk'un isteğiyle kaldırıldı, 2026-12-13.) */
function ServiceCards({ items, i18n }: { items: ServiceItem[]; i18n: I18n }) {
  return (
    // Mobilde yatay kaydırmalı şerit (sayfa boyunu ~1700 px kısaltır); md'den itibaren ızgara
    <ul
      className={`-mx-6 flex snap-x snap-mandatory scroll-px-6 gap-5 overflow-x-auto px-6 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:gap-6 md:overflow-visible md:px-0 md:pb-0 md:grid-cols-2 ${items.length === 4 ? "xl:grid-cols-4" : "lg:grid-cols-3"}`}
    >
      {items.map((it, i) => (
        <li
          key={it.title}
          className="reveal group relative flex w-[80%] shrink-0 snap-start flex-col border hairline bg-surface transition-[transform,box-shadow] duration-500 hover:-translate-y-1.5 hover:shadow-[0_30px_60px_-30px_rgb(15_22_64/0.5)] md:w-auto"
        >
          <div className="relative aspect-[4/3] overflow-hidden bg-night">
            {it.image ? (
              <Image
                src={withBase(it.image.url)}
                alt={i18n.tr ? it.image.alt || "" : it.title || ""}
                fill
                sizes="(min-width: 1280px) 25vw, (min-width: 768px) 50vw, 80vw"
                className="object-cover transition-transform duration-[1.6s] ease-out group-hover:scale-[1.06] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />
            ) : (
              <ElevationArt className="absolute inset-0 h-full w-full text-gilt/40" />
            )}
            <span className="tone-gold absolute start-0 top-0 flex h-12 w-12 items-center justify-center text-[15px] font-semibold">{String(i + 1).padStart(2, "0")}</span>
          </div>
          <div className="flex flex-1 flex-col p-6 md:p-7">
            <h3 className="display text-[1.85rem] font-semibold leading-tight">
              {it.href ? (
                <Link href={i18n.L(it.href)} className="after:absolute after:inset-0 focus-visible:outline-none">
                  {it.title}
                </Link>
              ) : (
                it.title
              )}
            </h3>
            <p className="mt-3 text-[17px] leading-relaxed text-stone-600">{it.description}</p>
            {it.href ? (
              <span className="eyebrow mt-auto pt-6 text-accent" aria-hidden="true">
                {it.link_label || i18n.t("Detaylı bilgi")} <span className="dir-arrow inline-block transition-transform duration-500 group-hover:translate-x-1.5 rtl:group-hover:-translate-x-1.5">→</span>
              </span>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}

export async function StreamField({
  blocks,
  hasH1 = false,
  showcase = false,
  introExtra,
  afterHero,
}: {
  blocks: StreamBlock[];
  hasH1?: boolean;
  /** Ana sayfa: hero proje vitrinine dönüşür, kentsel dönüşüm mesajı altına iner */
  showcase?: boolean;
  /** Ana sayfada kentsel dönüşüm mesajının altına eklenen içerik (imar sorgusu) */
  introExtra?: React.ReactNode;
  /** Açılış bloğunun hemen altına giren bölüm (ana sayfa: kat malikleri toplantısı filmi) */
  afterHero?: React.ReactNode;
}) {
  const [t, L, lang] = await Promise.all([getT(), getLocalizer(), getLang()]);
  const i18n: I18n = { t, L, tr: lang === "tr" };
  const html = (h: string) => localizeHtml(h ?? "", L);
  // Sayfada tek H1: yalnız ilk hero bloğu (sayfa başlığı ayrıca H1 değilse)
  const h1HeroId = hasH1 ? null : (blocks.find((b) => b.type === "hero")?.id ?? null);
  let n = 0; // başlıklı bölümlerin sıra numarası
  return (
    <>
      {blocks.map((b, bi) => {
        const v = b.value as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
        // Bölüm numarası yalnız ana sayfa gibi hero'lu akışta; iç sayfada birden çok StreamField numarayı yeniden başlatırdı
        const idx = !hasH1 && v.heading && b.type !== "hero" && b.type !== "cta_banner" ? ++n : undefined;
        switch (b.type) {
          case "hero":
            return (
              <Fragment key={b.id}>
                <Hero v={v} isFirst={b.id === h1HeroId} showcase={showcase && b.id === h1HeroId} introExtra={introExtra} i18n={i18n} />
                {b.id === h1HeroId ? afterHero : null}
              </Fragment>
            );
          case "rich_text":
            // Hakkımızda > Tarihçemiz: kuruluş yılı büyük rakamla, metin panelden
            if (v.anchor === "tarihce")
              return (
                <section key={b.id} id="tarihce" data-tone="raised" className="sec tone-navy scroll-mt-20 bg-raised text-fg">
                  <div className="container-x grid gap-8 py-12 md:py-16 lg:grid-cols-12 lg:gap-12">
                    <div className="lg:col-span-4">
                      <p className="display text-[5.5rem] leading-none text-gilt md:text-[8.5rem]" aria-hidden="true">
                        {FOUNDING.year}
                      </p>
                      <p className="eyebrow mt-3 text-stone-500">{t("Kurucu {f} · Bugün {l} ve {p}", { f: FOUNDING.founder, l: FOUNDING.leader, p: FOUNDING.partner })}</p>
                    </div>
                    <div className="lg:col-span-8">
                      <h2 className="display text-[2.2rem] leading-[1.06] md:text-6xl">{v.heading}</h2>
                      <div className="mt-6 [&_.prose-ykm]:text-xl [&_.prose-ykm]:text-stone-700">
                        <RichText html={html(v.body)} />
                      </div>
                    </div>
                  </div>
                </section>
              );
            return (
              <Section key={b.id} anchor={v.anchor} index={idx} heading={v.heading}>
                <div className="max-w-4xl">
                  <RichText html={html(v.body)} />
                </div>
              </Section>
            );
          case "stats":
            return (
              <Section key={b.id} anchor={v.anchor} index={idx} heading={v.heading} tone="night">
                <dl className="grid border-t hairline sm:grid-cols-2 lg:grid-cols-4">
                  {v.items.map((s: { value: string; label: string; source_note?: string }) => (
                    <div key={s.label} className="border-b hairline py-8 pe-6 sm:border-e">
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
              <Section key={b.id} anchor={v.anchor} index={idx} heading={v.heading} intro={v.intro} tone="ground">
                <ol className="-mx-6 flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto px-6 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-2 md:gap-5 md:overflow-visible md:px-0 lg:grid-cols-3">
                  {v.steps.map((s: { title: string; description: string; duration?: string }, i: number) => (
                    <li
                      key={s.title}
                      className="reveal group relative w-[78%] shrink-0 snap-start overflow-hidden border hairline bg-raised p-6 transition-colors duration-500 hover:border-gilt md:w-auto md:p-9"
                    >
                      <span className="outline-text display pointer-events-none absolute -end-2 -top-6 text-[8.5rem] font-semibold leading-none opacity-40 transition-opacity duration-500 group-hover:opacity-90" aria-hidden="true">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <p className="eyebrow flex items-center gap-3 text-gilt">
                        <span className="h-2 w-2 rotate-45 bg-current" aria-hidden="true" />
                        {s.duration || t("Adım {n}", { n: i + 1 })}
                      </p>
                      <h3 className="display relative mt-10 text-[1.9rem] font-semibold leading-tight text-fg md:mt-16">{s.title}</h3>
                      <p className="relative mt-3 text-[17px] leading-relaxed text-stone-600">{s.description}</p>
                    </li>
                  ))}
                </ol>
              </Section>
            );
          case "faq":
            return (
              <Section key={b.id} anchor={v.anchor} index={idx} heading={v.heading}>
                <div className="border-t hairline">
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
                      <RichText html={html(q.answer)} className="pb-8 pe-12 text-stone-600" />
                    </details>
                  ))}
                  {v.items.length > 4 ? (
                    <Link href={L("/sss/")} className="link-line mt-8 text-fg md:hidden">
                      {t("Tüm sorular")} <span className="dir-arrow" aria-hidden="true">→</span>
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
                tone="night"
                // Ana sayfada mobil vitrin zaten proje şeridi: ikinci bir proje şeridi mobilde tekrar olur
                aside={
                  <Link href={L("/projeler/")} className="link-line shrink-0 text-fg">
                    {t("Tüm projeler")}
                  </Link>
                }
              >
                {v.stats?.projects ? <PortfolioStats stats={v.stats} t={t} /> : null}
                <ProjectGrid
                  scroller
                  items={items.map((p) => ({ id: p.id, title: p.title, path: p.path, summary: p.summary, status: p.status, district: p.district ? t(p.district) : p.district, unitCount: p.unit_count, isDemo: p.is_demo, thumb: p.thumb, cover: p.cover, photoCount: p.photo_count }))}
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
                  <ServiceCards items={v.items} i18n={i18n} />
                ) : linked ? (
                  // Bağlantılı hizmetler: satır listesi, tüm satır tıklanabilir
                  <ul className="border-t hairline max-w-4xl">
                    {v.items.map((it: { title: string; description: string; href?: string; link_label?: string }, i: number) => (
                      <li key={it.title} className="group relative grid gap-3 border-b hairline py-9 md:grid-cols-[4rem_1fr_1.25fr_2rem] md:items-baseline md:gap-8">
                        <span className="eyebrow text-accent">{ROMAN[i] ?? i + 1}</span>
                        <h3 className="display text-3xl md:text-[2.1rem]">
                          {it.href ? (
                            <Link href={L(it.href)} className="after:absolute after:inset-0 focus-visible:outline-none">
                              {it.title}
                            </Link>
                          ) : (
                            it.title
                          )}
                        </h3>
                        <p className="text-[17px] leading-relaxed text-stone-600">{it.description}</p>
                        {it.href ? (
                          <span className="dir-arrow hidden text-accent transition-transform duration-500 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 md:block" aria-hidden="true">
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
                      <li key={it.title} className="reveal">
                        <span className="display text-6xl leading-none text-accent">{ROMAN[i] ?? i + 1}</span>
                        <h3 className="display mt-5 text-[2rem] font-semibold leading-tight">{it.title}</h3>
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
              <Section key={b.id} anchor={v.anchor} tone="sand">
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
                <ul className="border-t hairline max-w-4xl">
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
                        {t(g.label)} <span className="text-stone-500">{t("{n} ilçe", { n: String(g.items.length).padStart(2, "0") })}</span>
                      </h3>
                      <ul className="grid grid-cols-2 sm:grid-cols-3">
                        {g.items.map((d) =>
                          d.path ? (
                            <li key={d.name} className="border-b hairline">
                              <Link href={d.path} className="group flex items-center justify-between gap-2 py-3.5 pe-4 text-[17px] text-stone-700 transition-colors hover:text-accent">
                                {t(d.name)}
                                <span className="dir-arrow text-accent opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true">→</span>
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
                {/* Araçlar ayrı sayfada (/kentsel-donusum/hesaplama/): bu sayfa mobilde çok uzuyordu. Burada yalnız üç kısa giriş kartı. */}
                <ul className="grid gap-3 md:grid-cols-3 md:gap-4">
                  {CALC_TOOLS.map((tool, i) => (
                    // id: CMS metinlerindeki eski /kentsel-donusum/#destek gibi bağlantılar bu karta iner
                    <li key={tool.href} id={tool.href.split("#")[1]} className="scroll-mt-28">
                      <Link href={L(tool.href)} className="group flex h-full items-start gap-4 border hairline bg-surface p-5 transition-colors hover:border-gilt md:flex-col md:p-7">
                        <span className="eyebrow pt-1 text-accent" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                        <span className="flex-1">
                          <span className="display block text-2xl font-semibold leading-tight md:text-3xl">{t(tool.title)}</span>
                          <span className="mt-1.5 block text-base leading-snug text-stone-700">{t(tool.desc)}</span>
                        </span>
                        <span className="dir-arrow pt-1 text-accent transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" aria-hidden="true">→</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link href={L("/kentsel-donusum/hesaplama/")} className="btn btn-gilt mt-7">
                  {t("Hesaplama araçlarını aç")} <span className="dir-arrow" aria-hidden="true">→</span>
                </Link>
              </Section>
            );
          case "cta_banner":
            return (
              // Sayfanın son bloğuysa mobilde gizlenir: hemen altındaki alt bilgi bandı aynı çağrıyı yapar
              <section
                key={b.id}
                id={v.anchor || undefined}
                data-tone="sand"
                className={`sec tone-ivory bg-raised text-fg ${bi === blocks.length - 1 ? "hidden md:block" : ""}`}
              >
                <div className="container-x grid gap-8 py-14 md:grid-cols-[1.5fr_1fr] md:items-center md:py-16">
                  <div>
                    <h2 className="display text-4xl font-semibold leading-[1.04] md:text-6xl">
                      <Emph text={v.heading} />
                    </h2>
                    {v.text ? <p className="mt-4 max-w-xl text-lg text-stone-600">{v.text}</p> : null}
                  </div>
                  <div className="md:text-end">
                    <Link href={L(v.cta.href)} className="btn btn-gilt">
                      {v.cta.label} <span className="dir-arrow" aria-hidden="true">→</span>
                    </Link>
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
function PortfolioStats({ stats, t }: { stats: Stats; t: TFunction }) {
  const rows = [
    [stats.completed, t("tamamlanan proje")],
    [stats.projects, t("proje portföyü")],
    [stats.districts, t("İstanbul ilçesi")],
  ].filter(([n]) => Number(n) > 0) as [number, string][];
  return (
    <dl className="mb-8 grid grid-cols-3 gap-3 md:mb-10 md:gap-10">
      {rows.map(([n, label]) => (
        <div key={label} className="flex flex-col border-s-2 border-gilt ps-3 md:ps-6">
          <dt className="eyebrow order-2 mt-2 block !text-xs !tracking-[0.08em] text-stone-600 md:!text-[13px] md:!tracking-[0.18em]">{label}</dt>
          <dd className="display order-1 text-6xl font-semibold leading-none text-fg [font-variant-numeric:lining-nums] md:text-[5rem]">
            <CountUp value={n} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
