import type { MetadataRoute } from "next";

import { DEFAULT_LANG, LANGS, langPrefix, publicStaticPath, type Lang } from "@/i18n/config";
import { makeT } from "@/i18n/translate";
import { emptyOnError, listAllPagesAnyLang, type IndexedPage } from "@/lib/cms";
import { KB_BASE, kbEntries, kbPath, kbTranslationsOf } from "@/lib/kb";
import { apartmentSpec } from "@/lib/kb/apartment-spec";
import { MEETING_FILM, meetingLead } from "@/lib/meeting";
import { absoluteMediaUrl, absoluteUrl } from "@/lib/site";

export const revalidate = 3600;

type Alts = Partial<Record<Lang, string>>;

/** hreflang eşleri (mutlak) + x-default Türkçe. Tek dilli sayfada alternatif yazılmaz. */
function languages(alts: Alts): Record<string, string> | undefined {
  const langs = LANGS.filter((l) => alts[l]);
  if (langs.length < 2) return undefined;
  const out: Record<string, string> = Object.fromEntries(langs.map((l) => [l, absoluteUrl(alts[l]!)]));
  if (alts[DEFAULT_LANG]) out["x-default"] = absoluteUrl(alts[DEFAULT_LANG]!);
  return out;
}

/** Her dilin adresi ayrı kayıt; her kayıt tüm dil eşlerini taşır (Google'ın önerdiği sitemap hreflang biçimi). */
function withAlternates(alts: Alts, extra: Omit<MetadataRoute.Sitemap[number], "url"> = {}): MetadataRoute.Sitemap {
  const langs = languages(alts);
  return LANGS.filter((l) => alts[l]).map((l) => ({ url: absoluteUrl(alts[l]!), ...extra, ...(langs ? { alternates: { languages: langs } } : {}) }));
}

/** Kod sayfasının (CMS dışı) tüm dillerdeki adresleri. */
function staticAlts(trPath: string): Alts {
  return Object.fromEntries(LANGS.map((l) => [l, l === DEFAULT_LANG ? trPath : `${langPrefix(l)}${publicStaticPath(trPath, l)}`])) as Alts;
}

/** Next, sitemap metinlerini XML'e kaçışsız yazar; panelden gelen "&" ya da "<" dosyayı bozmasın. */
const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

type Videos = NonNullable<MetadataRoute.Sitemap[number]["videos"]>;

/**
 * Sayfadaki filmlerin video sitemap kayıtları; ad, açıklama ve kapak sayfadaki VideoObject ile aynı metinlerden.
 * Ana sayfa vitrinindeki sessiz, yazısız kurgu dekoratiftir, yazılmaz; toplantı filmi yalnız Kentsel Dönüşüm sayfasında.
 */
function videosOf(p: IndexedPage, trPath: string | undefined): Videos {
  const t = makeT(p.locale ?? DEFAULT_LANG);
  const videos: Videos = [];
  if (trPath === MEETING_FILM.page) {
    videos.push({
      title: xml(t("Kat malikleri toplantısı")),
      description: xml(meetingLead(t)),
      thumbnail_loc: absoluteMediaUrl(MEETING_FILM.poster),
      content_loc: absoluteMediaUrl(MEETING_FILM.video),
      duration: MEETING_FILM.seconds,
      publication_date: MEETING_FILM.uploadDate,
    });
  }
  if (p.video) {
    videos.push({
      title: xml(t("{title} tanıtım filmi", { title: p.title })),
      description: xml(p.video.description || p.search_description || p.title),
      thumbnail_loc: xml(absoluteMediaUrl(p.video.thumbnail)),
      content_loc: xml(absoluteMediaUrl(p.video.url)),
      ...(p.video.published ? { publication_date: p.video.published } : {}),
    });
  }
  return videos;
}

/**
 * Dinamik sitemap (tüm diller): Wagtail'de yayında ve indekslenebilir her sayfa (kurumsal, rehberler, 39 ilçe,
 * projeler, yasal) ve çevirileri, hreflang eşleriyle birlikte. Temsili/noindex sayfalar girmez.
 * Projelerde kapak, galeri ve kat planı görselleri image sitemap, filmler video sitemap olarak eklenir.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = (await listAllPagesAnyLang().catch(emptyOnError<IndexedPage>)).filter((p) => !p.noindex);
  const groups = new Map<string, IndexedPage[]>();
  for (const p of pages) {
    const key = p.translation_key ?? `id-${p.id}`;
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  const entries: MetadataRoute.Sitemap = [];
  for (const group of groups.values()) {
    const alts: Alts = Object.fromEntries(group.map((p) => [(p.locale ?? DEFAULT_LANG) as Lang, p.path]));
    const langs = languages(alts);
    for (const p of group) {
      const videos = videosOf(p, alts[DEFAULT_LANG]);
      entries.push({
        url: absoluteUrl(p.path),
        lastModified: p.lastmod ?? undefined,
        ...(p.images?.length ? { images: p.images.map((src) => (src.startsWith("http") ? src : absoluteUrl(src))) } : {}),
        ...(videos.length ? { videos } : {}),
        ...(langs ? { alternates: { languages: langs } } : {}),
      });
    }
  }
  // Kod sayfaları: sihirbaz (yalnız parametresiz URL), daire yapıları, hesaplama, imar sorgusu
  entries.push(
    ...withAlternates(staticAlts("/teklif-al/")),
    ...withAlternates(staticAlts("/kentsel-donusum/daire-yapilari/"), { lastModified: apartmentSpec().updated }),
    ...withAlternates(staticAlts("/kentsel-donusum/hesaplama/")),
    ...withAlternates(staticAlts("/kentsel-donusum/imar-durumu/")),
  );
  // Bilgi deposu: yalnız editörün yayına aldığı maddeler ve onların çevirileri
  const kb = kbEntries();
  const kbIndexAlts: Alts = { tr: `${KB_BASE}/` };
  for (const l of LANGS) if (l !== DEFAULT_LANG && kbEntries(l).length) kbIndexAlts[l] = `${langPrefix(l)}${publicStaticPath(`${KB_BASE}/`, l)}`;
  entries.push(...withAlternates(kbIndexAlts, { lastModified: kb.map((e) => e.updated).sort().at(-1) }));
  for (const e of kb) {
    const alts: Alts = { tr: kbPath(e.slug) };
    for (const tr of kbTranslationsOf(e.slug)) alts[tr.lang] = `${langPrefix(tr.lang)}${publicStaticPath(kbPath(e.slug), tr.lang)}`;
    entries.push(...withAlternates(alts, { lastModified: e.updated }));
  }
  return entries;
}
