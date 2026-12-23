import Image, { getImageProps } from "next/image";
import Link from "next/link";

import { StreamField } from "@/components/blocks/StreamField";
import { JsonLd } from "@/components/JsonLd";
import { Breadcrumbs, fmtDate } from "@/components/PageChrome";
import { LANG_META } from "@/i18n/config";
import { getLocalizer } from "@/i18n/paths";
import { getLang, getT } from "@/i18n/server";
import { projectLd, videoLd } from "@/lib/jsonld";
import { withBase } from "@/lib/site";
import type { Image as Img, ProjectPage, StreamBlock } from "@/lib/types";

import { listProjects } from "./data";
import { FloorPlans, type FloorPlan } from "./FloorPlans";
import { DELIVERY_LABEL, DemoBadge, STATUS_LABEL, StatusBadge } from "./ProjectCard";
import { ProjectGallery, type GalleryItem } from "./ProjectGallery";

/** Video kapağı: ham 1600px yerine küçültülmüş WebP (poster, preload="none" olsa da hemen indirilir). */
function posterSrc(url: string) {
  return getImageProps({ src: withBase(url), alt: "", width: 1280, height: 720, quality: 70 }).props.src;
}

type GalleryValue = { is_active?: boolean; anchor?: string; heading?: string; images: { image: Img; caption?: string; alt?: string }[] };

/** Proje galerisi bloğu → görüntüleyici öğeleri (pasif blok ve boş görsel atlanır). */
function galleryOf(blocks: StreamBlock[], fallbackHeading: string, cmsAlt: boolean): { heading: string; anchor: string; items: GalleryItem[] } | null {
  const b = blocks.find((x) => x.type === "gallery" && (x.value as GalleryValue).is_active !== false);
  if (!b) return null;
  const v = b.value as GalleryValue;
  const items = v.images
    .filter((g) => g.image)
    .map((g) => ({ url: g.image!.url, width: g.image!.width, height: g.image!.height, alt: cmsAlt ? g.alt || "" : "", caption: g.caption || "" }));
  return items.length ? { heading: v.heading || fallbackHeading, anchor: v.anchor || "galeri", items } : null;
}

// Durum kapakta rozet olarak zaten görünür; yerine başlangıç/bitiş tarihleri
const HERO_FACTS = new Set(["Konum", "Daire", "Kat", "Yapım", "Başlangıç", "Bitiş", "Planlanan bitiş"]);

/** Dükkân künyesi: adet ve/veya toplam alan ("2", "1.500 m²", "2 · 1.500 m²"). */
function shops(count?: number | null, area?: number | null, intl = "tr-TR") {
  const parts = [count ? String(count) : "", area ? `${area.toLocaleString(intl)} m²` : ""].filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}

export async function ProjectDetail({ page: p, path }: { page: ProjectPage; path: string }) {
  const [lang, t, L] = await Promise.all([getLang(), getT(), getLocalizer()]);
  const intl = LANG_META[lang].intl;
  const place = [p.neighbourhood?.name, p.district?.name ? t(p.district.name) : null].filter(Boolean).join(t(", "));
  const facts: [string, string | number | null | undefined][] = [
    ["Konum", place ? `${place}${t(", ")}${t("İstanbul")}` : null],
    ["Durum", STATUS_LABEL[p.status] ? t(STATUS_LABEL[p.status]) : null],
    ["Dönüşüm modeli", DELIVERY_LABEL[p.delivery_type] ? t(DELIVERY_LABEL[p.delivery_type]) : undefined],
    ["Daire", p.unit_count],
    ["Daire tipleri", p.unit_mix],
    ["Dükkân", shops(p.shop_count, p.commercial_area, intl)],
    ["Blok", p.block_count],
    ["Kat", p.floors_label || p.floor_count],
    ["Kapalı otopark", p.parking_floors ? t("{n} kat", { n: p.parking_floors }) : null],
    // Yapım yılları (ör. 2014–2015) girildiyse tarihlerin yerine geçer
    ...((p.build_years
      ? [["Yapım", p.build_years]]
      : [
          ["Başlangıç", fmtDate(p.started_on, "long", lang)],
          [p.status === "completed" || !p.status ? "Bitiş" : "Planlanan bitiş", fmtDate(p.delivered_on, "long", lang)],
        ]) as [string, string | null | undefined][]),
  ];
  const shownFacts = facts.filter(([, v]) => v !== null && v !== undefined && v !== "");
  // Kapakta yalnız ana künye (en çok 5); tamamı "Proje hakkında" bölümündeki listede
  const heroFacts = shownFacts.filter(([k]) => HERO_FACTS.has(k)).slice(0, 5);
  const gallery = galleryOf(p.gallery, t("Proje görselleri"), lang === "tr");
  const plans = (p.floor_plans ?? []).filter((b) => b.type === "plan").map((b) => b.value as unknown as FloorPlan).filter((x) => x.image);
  const sections: [string, string][] = [
    ["proje-hakkinda", t("Proje hakkında")],
    ...(plans.length ? ([["kat-planlari", t("Kat planları")]] as [string, string][]) : []),
    ...(p.video_url ? ([["tanitim-filmi", t("Tanıtım filmi")]] as [string, string][]) : []),
    ...(gallery ? ([[gallery.anchor, t("Galeri")]] as [string, string][]) : []),
    ["bilgi-al", t("Bilgi al")],
  ];

  // Sonraki proje: listedeki sıraya göre bir sonraki (sonda başa döner)
  const all = await listProjects(undefined, lang);
  const at = all.findIndex((x) => x.id === p.id);
  const next = all.length > 1 ? all[(at + 1) % all.length] : null;

  const qs = new URLSearchParams();
  if (p.district) qs.set("ilce", p.district.slug);
  if (p.delivery_type) qs.set("tur", p.delivery_type);
  const quoteHref = L(`/teklif-al/${qs.size ? `?${qs}` : ""}`);

  return (
    <>
      {/* Tam genişlik kapak: başlık fotoğrafın üstünde (rakip vitrinlerindeki düzen) */}
      <header className="relative isolate flex min-h-[560px] flex-col bg-night text-fg md:h-[86svh] md:max-h-[920px]">
        {p.cover_image ? (
          <Image
            src={withBase(p.cover_image.url)}
            alt={lang === "tr" ? p.cover_image.alt : p.title}
            fill
            priority
            sizes="100vw"
            className="-z-10 object-cover"
          />
        ) : null}
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-night/60 via-transparent via-40% to-night/90" aria-hidden="true" />
        {/* Mobilde kapak kısa, başlık fotoğrafın ortasına düşer: ek karartma */}
        <div className="absolute inset-0 -z-10 bg-night/25 md:hidden" aria-hidden="true" />
        <div className="container-x pt-8 md:pt-10">
          <Breadcrumbs page={p} path={path} tone="dark" />
        </div>
        <div className="container-x mt-auto pb-12 pt-24 md:pb-16">
          <div className="mb-6 flex flex-wrap items-center gap-6">
            {p.district ? <span className="eyebrow text-fg/85">{t(p.district.name)}</span> : null}
            <StatusBadge status={p.status} tone="dark" />
            {p.is_demo ? <DemoBadge /> : null}
          </div>
          <div className="flex flex-col justify-between gap-10 lg:flex-row lg:items-end">
            <h1 className="display rise max-w-5xl text-[3rem] font-semibold leading-[0.96] md:text-[6.5rem]">{p.title}</h1>
            {p.video_url ? (
              <a href="#tanitim-filmi" className="btn btn-outline-light shrink-0 self-start lg:self-auto">
                <span aria-hidden="true">▶</span> {t("Tanıtım filmini izle")}
              </a>
            ) : gallery ? (
              <a href={`#${gallery.anchor}`} className="btn btn-outline-light shrink-0 self-start lg:self-auto">
                {t("Galeriyi incele")} <span aria-hidden="true">↓</span>
              </a>
            ) : null}
          </div>
          {heroFacts.length ? (
            // Künye hero'nun altında (rakip vitrinlerindeki gibi): yalnız panelde dolu alanlar
            <dl className="rise rise-2 mt-12 grid grid-cols-2 border-t hairline-light sm:grid-cols-3 lg:flex">
              {heroFacts.map(([k, v]) => (
                <div key={k} className="pe-6 pt-6 lg:flex-1 lg:border-s lg:border-white/15 lg:px-8 lg:first:border-0 lg:first:ps-0">
                  <dt className="eyebrow !text-xs text-stone-500">{t(k)}</dt>
                  <dd className="display mt-2 text-2xl md:text-[1.7rem]">{String(v)}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      </header>

      <div className="tone-ivory bg-ground text-fg">
      {/* Sayfa içi bölüm menüsü: uzun proje sayfasında hızlı geçiş (yalnız var olan bölümler) */}
      <nav aria-label={t("Proje bölümleri")} className="sticky top-20 z-30 border-b hairline bg-ground/95 backdrop-blur">
        <div className="container-x flex items-center justify-between gap-6">
          <ul className="-mx-3 flex overflow-x-auto [scrollbar-width:none]">
            {sections.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="eyebrow block whitespace-nowrap px-3 py-5 !text-xs text-stone-600 transition-colors hover:text-accent">
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <Link href={L("/iletisim/")} className="eyebrow hidden shrink-0 !text-xs text-accent md:block">
            {t("İletişime geç")} <span className="dir-arrow inline-block">→</span>
          </Link>
        </div>
      </nav>

      {p.is_demo ? (
        <div role="note" className="container-x mt-10">
          <p className="border-s-2 border-accent bg-stone-100 px-5 py-4 text-[15px] text-stone-700">
            <strong className="font-medium">{t("Temsili proje:")}</strong>{" "}
            {t("Bu sayfa, sitenin tasarımını ve içerik yapısını göstermek için eklenmiş örnek içeriktir; gerçek bir projeyi anlatmaz. Arama motorlarına kapalıdır.")}
          </p>
        </div>
      ) : null}

      <section id="proje-hakkinda" aria-labelledby="proje-hakkinda-baslik" className="container-x grid scroll-mt-40 gap-10 py-14 md:py-20 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2 id="proje-hakkinda-baslik" className="eyebrow flex items-center gap-4 text-accent">
            {t("Proje hakkında")} <span className="h-px w-12 bg-accent/40" aria-hidden="true" />
          </h2>
          <p className="display reveal mt-8 text-3xl leading-[1.25] text-fg md:text-[2.6rem]">{p.summary}</p>
          {shownFacts.length ? (
            <dl className="reveal mt-12 grid border-t hairline sm:grid-cols-2">
              {shownFacts.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b hairline py-4 text-[17px] sm:odd:pe-6 sm:even:ps-6">
                  <dt className="text-stone-500">{t(k)}</dt>
                  <dd className="text-end text-fg">{String(v)}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
        <aside className="space-y-8 lg:col-span-4 lg:col-start-9">
          <div id="bilgi-al" className="scroll-mt-40 bg-night p-8 text-fg md:p-10">
            <p className="eyebrow text-gilt">{t("Bilgi al")}</p>
            <p className="display mt-4 text-3xl leading-tight">{t("Bu proje hakkında bilgi alın")}</p>
            <p className="mt-3 text-[15px] leading-relaxed text-stone-600">
              {t("Daire, fiyat ve teslim bilgisi için bize ulaşın; ekibimiz size dönüş yapsın.")}
            </p>
            <Link href={L("/iletisim/")} className="btn btn-gilt mt-8">
              {t("İletişime geç")} <span className="dir-arrow inline-block" aria-hidden="true">→</span>
            </Link>
            <div className="mt-6">
              <Link href={quoteHref} className="link-line text-stone-700 hover:text-gilt">
                {t("Kendi binanız için ön analiz")}
              </Link>
            </div>
          </div>
          {p.district?.guide_path ? (
            <Link href={p.district.guide_path} className="group block border-t hairline pt-6">
              <span className="display text-2xl group-hover:text-accent">{t("{district} kentsel dönüşüm rehberi", { district: t(p.district.name) })}</span>
              <span className="mt-2 block text-[15px] text-stone-600">
                {t("İlçeye özel süreç, belediye ve destek bilgileri")} <span className="dir-arrow inline-block">→</span>
              </span>
            </Link>
          ) : null}
        </aside>
      </section>

      {plans.length ? (
        <section id="kat-planlari" aria-labelledby="kat-planlari-baslik" className="scroll-mt-32 bg-raised">
          <div className="container-x py-20 md:py-28">
            <div className="reveal mb-10 grid gap-6 border-t hairline pt-10 md:mb-14 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-7">
                <p className="eyebrow flex items-center gap-4 text-accent">
                  {t("Kat planları")} <span className="h-px w-12 bg-accent/40" aria-hidden="true" />
                </p>
                <h2 id="kat-planlari-baslik" className="display mt-5 text-4xl leading-[1.05] md:text-6xl">
                  {t("Yaşayacağınız evi")} <em className="text-accent">{t("metrekaresiyle")}</em> {t("görün")}
                </h2>
              </div>
              <div className="flex flex-wrap gap-x-10 gap-y-4 lg:col-span-5 lg:justify-end">
                <p className="hidden max-w-xs text-[17px] leading-relaxed text-stone-600 md:block">
                  {t("Planı seçin, büyütüp inceleyin; mekânların alanları tabloda.")}
                </p>
                <p>
                  <span className="eyebrow block !text-xs text-stone-500">{t("Plan")}</span>
                  <span className="phone mt-1 block text-3xl">{String(plans.length).padStart(2, "0")}</span>
                </p>
              </div>
            </div>
            <FloorPlans plans={plans} title={p.title} />
            <div className="mt-12 flex flex-col items-start justify-between gap-5 border-t hairline pt-8 md:flex-row md:items-center">
              <p className="max-w-xl text-[17px] leading-relaxed text-stone-600">
                {t("Planlar mimari projeden alınmıştır; uygulama projesinde küçük ölçü farkları olabilir. Daire ve fiyat bilgisi için bize yazın.")}
              </p>
              <Link href={L("/iletisim/")} className="btn btn-gilt shrink-0">
                {t("Bu proje için bilgi al")} <span className="dir-arrow inline-block" aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      {p.video_url ? (
        <section id="tanitim-filmi" aria-labelledby="film-baslik" className="scroll-mt-32 bg-night text-fg">
          <div className="container-x py-20 md:py-28">
            <div className="reveal mb-10 flex items-end justify-between gap-6 border-t hairline-light pt-10">
              <h2 id="film-baslik" className="display text-4xl md:text-5xl">{t("Tanıtım filmi")}</h2>
            </div>
            <video
              controls
              playsInline
              preload="none"
              poster={p.cover_image ? posterSrc(p.cover_image.url) : undefined}
              className="aspect-video w-full bg-black"
            >
              <source src={p.video_url.startsWith("/") ? withBase(p.video_url) : p.video_url} type="video/mp4" />
              {t("Tarayıcınız video oynatmayı desteklemiyor.")}
            </video>
          </div>
        </section>
      ) : null}

      {gallery ? (
        <section id={gallery.anchor} aria-labelledby="galeri-baslik" className="scroll-mt-32 bg-ground">
          <div className="container-x pb-24 md:pb-32">
            <div className="reveal mb-10 flex items-end justify-between gap-6 border-t hairline pt-10">
              <h2 id="galeri-baslik" className="display text-4xl md:text-5xl">{gallery.heading}</h2>
            </div>
            <ProjectGallery items={gallery.items} title={p.title} />
          </div>
        </section>
      ) : null}

      <StreamField blocks={p.body} hasH1 />
      </div>

      {next ? (
        <nav aria-label={t("Diğer proje")} className="relative isolate overflow-hidden bg-night text-fg">
          {next.cover ?? next.thumb ? (
            <Image src={withBase((next.cover ?? next.thumb)!.url)} alt="" fill sizes="100vw" className="-z-10 object-cover opacity-70" />
          ) : null}
          <div className="absolute inset-0 -z-10 bg-gradient-to-r rtl:bg-gradient-to-l from-night/90 via-night/50 to-transparent" aria-hidden="true" />
          <Link href={next.path} className="group container-x flex flex-col justify-between gap-10 py-16 md:flex-row md:items-end md:py-24">
            <span>
              <span className="eyebrow text-gilt">{t("Sonraki proje")}</span>
              <span className="display mt-5 block text-5xl font-semibold leading-none md:text-8xl">{next.title}</span>
              {next.district ? <span className="eyebrow mt-5 block text-stone-500">{t(next.district)}</span> : null}
            </span>
            <span
              className="flex h-16 w-16 shrink-0 items-center justify-center border border-white/30 text-xl transition-colors duration-500 group-hover:border-gilt group-hover:bg-gilt group-hover:text-night"
              aria-hidden="true"
            >
              <span className="dir-arrow">→</span>
            </span>
          </Link>
          <div className="container-x pb-10">
            <Link href={L("/projeler/")} className="link-line text-fg">
              {t("Tüm projeler")}
            </Link>
          </div>
        </nav>
      ) : null}

      {/* Temsili/noindex projeler için yapılandırılmış veri üretilmez */}
      {!p.is_demo && !p.noindex ? (
        <JsonLd
          data={projectLd({
            lang,
            name: p.title,
            description: p.summary,
            path,
            image: p.cover_image?.url,
            images: gallery?.items.map((g) => g.url),
            district: p.district?.name ? t(p.district.name) : undefined,
            units: p.unit_count,
          })}
        />
      ) : null}
      {!p.is_demo && !p.noindex && p.video_url ? (
        <JsonLd
          data={videoLd({
            name: t("{title} tanıtım filmi", { title: p.title }),
            description: p.summary,
            contentUrl: p.video_url,
            thumbnail: p.cover_image?.url,
            uploadDate: p.meta.first_published_at,
            path,
          })}
        />
      ) : null}
    </>
  );
}
