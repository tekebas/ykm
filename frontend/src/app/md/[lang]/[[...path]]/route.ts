import { isLang, langPrefix } from "@/i18n/config";
import { buildPageMarkdown } from "@/lib/page-md";

export const dynamic = "force-static";
export const revalidate = 3600;

/** Derlemede üretilmez; ilk istekte üretilip önbelleğe alınır (ISR), panelde yayınlanınca tazelenir. */
export function generateStaticParams() {
  return [];
}

/**
 * Sayfanın Markdown sürümü. Dışarıdan doğrudan çağrılmaz: proxy `/<sayfa>.md` adreslerini ve
 * `Accept: text/markdown` isteklerini buraya yeniden yazar, yanıt başlıklarını da orada ekler.
 */
export async function GET(_: Request, { params }: { params: Promise<{ lang: string; path?: string[] }> }) {
  const { lang, path = [] } = await params;
  const headers = { "Content-Type": "text/markdown; charset=utf-8" };
  if (!isLang(lang)) return new Response("Not found\n", { status: 404, headers });
  const url = path.length ? `${langPrefix(lang)}/${path.map(decodeURIComponent).join("/")}/` : `${langPrefix(lang)}/`;
  const md = await buildPageMarkdown(lang, url);
  return md ? new Response(md, { headers }) : new Response("Not found\n", { status: 404, headers });
}
