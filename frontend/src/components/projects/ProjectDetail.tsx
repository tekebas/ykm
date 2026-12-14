import Image, { getImageProps } from "next/image";
import Link from "next/link";

import { StreamField } from "@/components/blocks/StreamField";
import { JsonLd } from "@/components/JsonLd";
import { Breadcrumbs, fmtDate } from "@/components/PageChrome";
import { projectLd } from "@/lib/jsonld";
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
function galleryOf(blocks: StreamBlock[]): { heading: string; anchor: string; items: GalleryItem[] } | null {
  const b = blocks.find((x) => x.type === "gallery" && (x.value as GalleryValue).is_active !== false);
  if (!b) return null;
  const v = b.value as GalleryValue;
  const items = v.images
    .filter((g) => g.image)
    .map((g) => ({ url: g.image!.url, width: g.image!.width, height: g.image!.height, alt: g.alt || "", caption: g.caption || "" }));
  return items.length ? { heading: v.heading || "Proje görselleri", anchor: v.anchor || "galeri", items } : null;
}

export async function ProjectDetail({ page: p, path }: { page: ProjectPage; path: string }) {
  const place = [p.neighbourhood?.name, p.district?.name].filter(Boolean).join(", ");
  const facts: [string, string | number | null | undefined][] = [
    ["Konum", place ? `${place}, İstanbul` : null],
    ["Durum", STATUS_LABEL[p.status] || null],
    ["Dönüşüm modeli", DELIVERY_LABEL[p.delivery_type]],
    ["Bağımsız bölüm", p.unit_count],
    ["Kat sayısı", p.floor_count],
    ["Başlangıç", fmtDate(p.started_on, "month")],
    [p.status === "completed" || !p.status ? "Teslim" : "Planlanan teslim", fmtDate(p.delivered_on, "month")],
  ];
  const shownFacts = facts.filter(([, v]) => v !== null && v !== undefined && v !== "");
  const gallery = galleryOf(p.gallery);
  const plans = (p.floor_plans ?? []).filter((b) => b.type === "plan").map((b) => b.value as unknown as FloorPlan).filter((x) => x.image);
  const sections: [string, string][] = [
    ["proje-hakkinda", "Proje hakkında"],
    ...(plans.length ? ([["kat-planlari", "Kat planları"]] as [string, string][]) : []),
    ...(p.video_url ? ([["tanitim-filmi", "Tanıtım filmi"]] as [string, string][]) : []),
    ...(gallery ? ([[gallery.anchor, "Galeri"]] as [string, string][]) : []),
    ["bilgi-al", "Bilgi al"],
  ];

  // Sonraki proje: listedeki sıraya göre bir sonraki (sonda başa döner)
  const all = await listProjects();
  const at = all.findIndex((x) => x.id === p.id);
  const next = all.length > 1 ? all[(at + 1) % all.length] : null;

  const qs = new URLSearchParams();
  if (p.district) qs.set("ilce", p.district.slug);
  if (p.delivery_type) qs.set("tur", p.delivery_type);
  const quoteHref = `/teklif-al/${qs.size ? `?${qs}` : ""}`;

  return (
    <>
      {/* Tam genişlik kapak: başlık fotoğrafın üstünde (rakip vitrinlerindeki düzen) */}
      <header className="relative isolate flex min-h-[560px] flex-col bg-night text-[#ede7dc] md:h-[86svh] md:max-h-[920px]">
        {p.cover_image ? (
          <Image
            src={withBase(p.cover_image.url)}
            alt={p.cover_image.alt}
            fill
            priority
            sizes="100vw"
            className="-z-10 object-cover"
          />
        ) : null}
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-night/70 via-night/20 via-45% to-night/95" aria-hidden="true" />
        {/* Mobilde kapak kısa, başlık fotoğrafın ortasına düşer: ek karartma */}
        <div className="absolute inset-0 -z-10 bg-night/40 md:hidden" aria-hidden="true" />
        <div className="container-x pt-8 md:pt-10">
          <Breadcrumbs page={p} path={path} tone="dark" />
        </div>
        <div className="container-x mt-auto pb-12 pt-24 md:pb-16">
          <div className="mb-6 flex flex-wrap items-center gap-6">
            {p.district ? <span className="eyebrow text-[#ede7dc]/85">{p.district.name}</span> : null}
            <StatusBadge status={p.status} tone="dark" />
            {p.is_demo ? <DemoBadge /> : null}
            {p.is_visualization ? <span className="eyebrow !text-[10px] text-[#ede7dc]/70">3D görselleştirme</span> : null}
          </div>
          <div className="flex flex-col justify-between gap-10 lg:flex-row lg:items-end">
            <h1 className="display rise max-w-5xl text-[3rem] leading-[0.98] md:text-[5.6rem]">{p.title}</h1>
            {p.video_url ? (
              <a href="#tanitim-filmi" className="btn btn-outline-light shrink-0 self-start lg:self-auto">
                <span aria-hidden="true">▶</span> Tanıtım filmini izle
              </a>
            ) : gallery ? (
              <a href={`#${gallery.anchor}`} className="btn btn-outline-light shrink-0 self-start lg:self-auto">
                {gallery.items.length} fotoğraf <span aria-hidden="true">↓</span>
              </a>
            ) : null}
          </div>
          {shownFacts.length ? (
            // Künye hero'nun altında (rakip vitrinlerindeki gibi): yalnız panelde dolu alanlar
            <dl className="rise rise-2 mt-12 grid grid-cols-2 border-t hairline-light sm:grid-cols-3 lg:flex">
              {shownFacts.map(([k, v]) => (
                <div key={k} className="pr-6 pt-6 lg:flex-1 lg:border-l lg:border-white/15 lg:px-8 lg:first:border-0 lg:first:pl-0">
                  <dt className="eyebrow !text-[10px] text-[#a69d8e]">{k}</dt>
                  <dd className="display mt-2 text-2xl md:text-[1.7rem]">{String(v)}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      </header>

      {/* Sayfa içi bölüm menüsü: uzun proje sayfasında hızlı geçiş (yalnız var olan bölümler) */}
      <nav aria-label="Proje bölümleri" className="sticky top-20 z-30 border-b hairline bg-paper/95 backdrop-blur">
        <div className="container-x flex items-center justify-between gap-6">
          <ul className="-mx-3 flex overflow-x-auto [scrollbar-width:none]">
            {sections.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="eyebrow block whitespace-nowrap px-3 py-5 !text-[10px] text-stone-600 transition-colors hover:text-brand">
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <Link href={quoteHref} className="eyebrow hidden shrink-0 !text-[10px] text-brand md:block">
            Ücretsiz ön analiz →
          </Link>
        </div>
      </nav>

      {p.is_demo ? (
        <div role="note" className="container-x mt-10">
          <p className="border-l-2 border-brand bg-stone-100 px-5 py-4 text-sm text-stone-700">
            <strong className="font-medium">Temsili proje:</strong> Bu sayfa, sitenin tasarımını ve içerik yapısını göstermek için eklenmiş örnek
            içeriktir; gerçek bir projeyi anlatmaz. Arama motorlarına kapalıdır.
          </p>
        </div>
      ) : null}

      <section id="proje-hakkinda" aria-labelledby="proje-hakkinda-baslik" className="container-x grid scroll-mt-40 gap-14 py-20 md:py-28 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2 id="proje-hakkinda-baslik" className="eyebrow flex items-center gap-4 text-brand">
            Proje hakkında <span className="h-px w-12 bg-brand/40" aria-hidden="true" />
          </h2>
          <p className="display reveal mt-8 text-3xl leading-[1.25] text-ink md:text-[2.6rem]">{p.summary}</p>
          {shownFacts.length ? (
            <dl className="reveal mt-12 grid border-t hairline sm:grid-cols-2">
              {shownFacts.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b hairline py-4 text-[15px] sm:odd:pr-6 sm:even:pl-6">
                  <dt className="text-stone-500">{k}</dt>
                  <dd className="text-right text-ink">{String(v)}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
        <aside className="space-y-8 lg:col-span-4 lg:col-start-9">
          <div id="bilgi-al" className="scroll-mt-40 bg-night p-8 text-[#ede7dc] md:p-10">
            <p className="eyebrow text-gilt">Bilgi al</p>
            <p className="display mt-4 text-3xl leading-tight">Benzer bir binanız mı var?</p>
            <p className="mt-3 text-sm font-light leading-relaxed text-[#bdb3a2]">
              Bina bilgilerinizi paylaşın, size uygun dönüşüm modelini birlikte çıkaralım.
            </p>
            <Link href={quoteHref} className="btn btn-gilt mt-8">
              Ücretsiz ön analiz <span aria-hidden="true">→</span>
            </Link>
          </div>
          {p.district?.guide_path ? (
            <Link href={p.district.guide_path} className="group block border-t hairline pt-6">
              <span className="display text-2xl group-hover:text-brand">{p.district.name} kentsel dönüşüm rehberi</span>
              <span className="mt-2 block text-sm text-stone-600">İlçeye özel süreç, belediye ve destek bilgileri →</span>
            </Link>
          ) : null}
        </aside>
      </section>

      {plans.length ? (
        <section id="kat-planlari" aria-labelledby="kat-planlari-baslik" className="scroll-mt-32 bg-sand">
          <div className="container-x py-20 md:py-28">
            <div className="reveal mb-10 grid gap-6 border-t hairline pt-10 md:mb-14 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-7">
                <p className="eyebrow flex items-center gap-4 text-brand">
                  Kat planları <span className="h-px w-12 bg-brand/40" aria-hidden="true" />
                </p>
                <h2 id="kat-planlari-baslik" className="display mt-5 text-4xl leading-[1.05] md:text-6xl">
                  Yaşayacağınız evi <em className="text-brand">metrekaresiyle</em> görün
                </h2>
              </div>
              <div className="flex flex-wrap gap-x-10 gap-y-4 lg:col-span-5 lg:justify-end">
                <p className="hidden max-w-xs text-[15px] font-light leading-relaxed text-stone-600 md:block">
                  Planı seçin, büyütüp inceleyin; mekânların alanları tabloda.
                </p>
                <p>
                  <span className="eyebrow block !text-[10px] text-stone-500">Plan</span>
                  <span className="phone mt-1 block text-3xl">{String(plans.length).padStart(2, "0")}</span>
                </p>
              </div>
            </div>
            <FloorPlans plans={plans} title={p.title} />
            <div className="mt-12 flex flex-col items-start justify-between gap-5 border-t hairline pt-8 md:flex-row md:items-center">
              <p className="max-w-xl text-[15px] font-light leading-relaxed text-stone-600">
                Planlar mimari projeden alınmıştır; uygulama projesinde küçük ölçü farkları olabilir. Daire ve fiyat bilgisi için bize yazın.
              </p>
              <Link href="/iletisim/" className="btn btn-ink shrink-0">
                Bu proje için bilgi al <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      {p.video_url ? (
        <section id="tanitim-filmi" aria-labelledby="film-baslik" className="scroll-mt-32 bg-night text-[#ede7dc]">
          <div className="container-x py-20 md:py-28">
            <div className="reveal mb-10 flex items-end justify-between gap-6 border-t hairline-light pt-10">
              <h2 id="film-baslik" className="display text-4xl md:text-5xl">Tanıtım filmi</h2>
              {p.is_visualization ? <p className="eyebrow !text-[10px] text-[#a69d8e]">3D görselleştirme</p> : null}
            </div>
            <video
              controls
              playsInline
              preload="none"
              poster={p.cover_image ? posterSrc(p.cover_image.url) : undefined}
              className="aspect-video w-full bg-black"
            >
              <source src={p.video_url.startsWith("/") ? withBase(p.video_url) : p.video_url} type="video/mp4" />
              Tarayıcınız video oynatmayı desteklemiyor.
            </video>
          </div>
        </section>
      ) : null}

      {gallery ? (
        <section id={gallery.anchor} aria-labelledby="galeri-baslik" className="scroll-mt-32 bg-paper">
          <div className="container-x pb-24 md:pb-32">
            <div className="reveal mb-10 flex items-end justify-between gap-6 border-t hairline pt-10">
              <h2 id="galeri-baslik" className="display text-4xl md:text-5xl">{gallery.heading}</h2>
              <p className="eyebrow !text-[10px] text-stone-500">{String(gallery.items.length).padStart(2, "0")} fotoğraf</p>
            </div>
            <ProjectGallery items={gallery.items} title={p.title} />
          </div>
        </section>
      ) : null}

      <StreamField blocks={p.body} hasH1 />

      {next ? (
        <nav aria-label="Diğer proje" className="relative isolate overflow-hidden bg-night text-[#ede7dc]">
          {next.cover ?? next.thumb ? (
            <Image src={withBase((next.cover ?? next.thumb)!.url)} alt="" fill sizes="100vw" className="-z-10 object-cover opacity-45" />
          ) : null}
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-night via-night/70 to-night/20" aria-hidden="true" />
          <Link href={next.path} className="group container-x flex flex-col justify-between gap-10 py-24 md:flex-row md:items-end md:py-32">
            <span>
              <span className="eyebrow text-gilt">Sonraki proje</span>
              <span className="display mt-5 block text-5xl leading-none md:text-7xl">{next.title}</span>
              {next.district ? <span className="eyebrow mt-5 block text-[#a69d8e]">{next.district}</span> : null}
            </span>
            <span
              className="flex h-16 w-16 shrink-0 items-center justify-center border border-white/30 text-xl transition-colors duration-500 group-hover:border-gilt group-hover:bg-gilt group-hover:text-night"
              aria-hidden="true"
            >
              →
            </span>
          </Link>
          <div className="container-x pb-10">
            <Link href="/projeler/" className="link-line text-[#ede7dc]">
              Tüm projeler
            </Link>
          </div>
        </nav>
      ) : null}

      {/* Temsili/noindex projeler için yapılandırılmış veri üretilmez */}
      {!p.is_demo && !p.noindex ? (
        <JsonLd
          data={projectLd({
            name: p.title,
            description: p.summary,
            path,
            image: p.cover_image?.url,
            images: gallery?.items.map((g) => g.url),
            district: p.district?.name,
            units: p.unit_count,
          })}
        />
      ) : null}
    </>
  );
}
