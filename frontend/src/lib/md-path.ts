import { internalStaticPath, langPrefix, splitLang } from "@/i18n/config";

/**
 * Sayfaların Markdown sürümü (12/2026 denemesi): /hakkimizda/ → /hakkimizda.md, /en/ → /en/index.md.
 * Proxy ve sunucu birlikte kullanır: yalnız saf fonksiyonlar.
 */

/** Metni değil aracı olan sayfalar (iç Türkçe yol): Markdown sürümü üretilmez, her istemciye HTML gider. */
const NO_MARKDOWN = ["/teklif-al/", "/kentsel-donusum/hesaplama/", "/on-teklif/"];

export function hasMarkdown(path: string): boolean {
  const { rest } = splitLang(path);
  const internal = internalStaticPath(rest) ?? rest;
  return !NO_MARKDOWN.some((p) => internal.startsWith(p));
}

/** Sayfa yolu → Markdown yolu. */
export function toMdPath(path: string): string {
  const { lang, rest } = splitLang(path);
  return rest === "/" ? `${langPrefix(lang)}/index.md` : `${path.replace(/\/$/, "")}.md`;
}

/** Markdown yolu → sayfa yolu; .md ile bitmiyorsa null. */
export function fromMdPath(path: string): string | null {
  if (!path.endsWith(".md")) return null;
  const base = path.slice(0, -3);
  return /^(\/(en|ar))?\/index$/.test(base) ? base.slice(0, -"index".length) : `${base}/`;
}

/**
 * İstemci HTML yerine Markdown istiyor mu? Yalnız `Accept: text/markdown` yazan araçlar (Claude Code, Cursor…).
 * Bilerek User-Agent'a bakılmaz: bota özel içerik sunmak arama motorlarının gizleme (cloaking) kuralına takılır.
 */
export function prefersMarkdown(accept: string | null): boolean {
  if (!accept?.includes("text/markdown")) return false;
  const q = new Map(
    accept.split(",").map((part): [string, number] => {
      const [type = "", ...params] = part.trim().toLowerCase().split(";");
      const raw = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      const value = raw ? Number(raw.slice(2)) : 1;
      return [type.trim(), Number.isFinite(value) ? value : 0];
    }),
  );
  const md = q.get("text/markdown") ?? 0;
  return md > 0 && md >= (q.get("text/html") ?? 0);
}
