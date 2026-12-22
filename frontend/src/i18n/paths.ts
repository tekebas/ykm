import "server-only";

import { cache } from "react";

import { listAllPagesAnyLang, type IndexedPage } from "@/lib/cms";
import { kbEntries, kbPath, kbTranslationsOf } from "@/lib/kb";

import { DEFAULT_LANG, LANGS, langPrefix, publicStaticPath, type Lang } from "./config";
import { getLang } from "./server";

export type Alternates = Partial<Record<Lang, string>>;

type PathIndex = {
  /** Herhangi bir dildeki yol → o sayfanın tüm dillerdeki yolları */
  byPath: Map<string, Alternates>;
};

/** CMS sayfalarının dil eşleşmeleri (aynı translation_key) + bilgi bankası maddeleri; istek başına bir kez. */
export const getPathIndex = cache(async (): Promise<PathIndex> => {
  let pages: IndexedPage[] = [];
  try {
    pages = await listAllPagesAnyLang();
  } catch {
    pages = [];
  }
  const groups = new Map<string, Alternates>();
  for (const p of pages) {
    const key = p.translation_key ?? String(p.id);
    const lang = (p.locale ?? DEFAULT_LANG) as Lang;
    groups.set(key, { ...groups.get(key), [lang]: p.path });
  }
  const byPath = new Map<string, Alternates>();
  for (const alts of groups.values()) for (const path of Object.values(alts)) if (path) byPath.set(path, alts);
  for (const e of kbEntries()) {
    const alts: Alternates = { tr: kbPath(e.slug) };
    for (const t of kbTranslationsOf(e.slug)) alts[t.lang] = `${langPrefix(t.lang)}${publicStaticPath(kbPath(e.slug), t.lang)}`;
    for (const path of Object.values(alts)) if (path) byPath.set(path, alts);
  }
  return { byPath };
});

/** Türkçe site içi yol → `lang` dilindeki yol. Çevirisi olmayan CMS sayfası Türkçe adresinde kalır. */
export function localizeWithIndex(href: string, lang: Lang, index: PathIndex): string {
  if (lang === DEFAULT_LANG || !href.startsWith("/") || href.startsWith("//")) return href;
  const m = href.match(/^([^?#]*)(.*)$/);
  const path = m?.[1] || "/";
  const tail = m?.[2] ?? "";
  if (path === "/") return `${langPrefix(lang)}/${tail}`;
  const own = index.byPath.get(path)?.[lang];
  if (own) return own + tail;
  const stat = publicStaticPath(path, lang);
  if (stat) return `${langPrefix(lang)}${stat}${tail}`;
  return href;
}

/** Sunucu bileşenleri: `const L = await getLocalizer(); <Link href={L("/iletisim/")}>`. */
export async function getLocalizer(lang?: Lang) {
  const [l, index] = await Promise.all([lang ? Promise.resolve(lang) : getLang(), getPathIndex()]);
  return (href: string) => localizeWithIndex(href, l, index);
}

/** CMS zengin metnindeki site içi bağlantıları (`href="/..."`) dile çevirir. */
export function localizeHtml(html: string, L: (href: string) => string): string {
  return html.replace(/href="(\/[^"]*)"/g, (_, href: string) => `href="${L(href)}"`);
}

/**
 * Bir sayfanın tüm dillerdeki adresleri (hreflang, dil seçici). `path` herhangi bir dildeki yol olabilir;
 * kod sayfaları (hesaplama, imar sorgusu, sihirbaz) her dilde vardır.
 */
export async function getAlternates(path: string): Promise<Alternates> {
  const index = await getPathIndex();
  const found = index.byPath.get(path);
  if (found) return found;
  // Kod sayfası: Türkçe iç yoldan her dile
  if (publicStaticPath(path)) {
    const out: Alternates = {};
    for (const l of LANGS) out[l] = l === DEFAULT_LANG ? path : `${langPrefix(l)}${publicStaticPath(path, l)}`;
    return out;
  }
  if (path === "/") return Object.fromEntries(LANGS.map((l) => [l, `${langPrefix(l)}/`])) as Alternates;
  return { [DEFAULT_LANG]: path };
}

/** Dilin CMS'teki kısa yolları (istemci bileşenleri için): Türkçe yol → bu dildeki yol. İlçe rehberleri dizini dahil; tek tek rehberler ve projeler hariç. */
export async function clientLinks(lang: Lang): Promise<Record<string, string>> {
  if (lang === DEFAULT_LANG) return {};
  const index = await getPathIndex();
  const out: Record<string, string> = {};
  for (const alts of index.byPath.values()) {
    const tr = alts.tr;
    const own = alts[lang];
    if (tr && own && (tr === "/kentsel-donusum/istanbul/" || tr.split("/").filter(Boolean).length <= 1)) out[tr] = own;
  }
  return out;
}
