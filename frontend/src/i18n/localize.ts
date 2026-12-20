import { DEFAULT_LANG, langPrefix, publicStaticPath, type Lang } from "./config";

/** Saf yardımcı (istemci + sunucu): sunucu tarafındaki `localize` ile aynı kurallar, CMS haritası verilen kadar. */
export function localizeWith(href: string, lang: Lang, links: Record<string, string>): string {
  if (lang === DEFAULT_LANG || !href.startsWith("/") || href.startsWith("//")) return href;
  const m = href.match(/^([^?#]*)(.*)$/);
  const path = m?.[1] ?? href;
  const tail = m?.[2] ?? "";
  if (path === "/" || path === "") return `${langPrefix(lang)}/${tail}`;
  if (links[path]) return links[path] + tail;
  const stat = publicStaticPath(path, lang);
  if (stat) return `${langPrefix(lang)}${stat}${tail}`;
  return href;
}
