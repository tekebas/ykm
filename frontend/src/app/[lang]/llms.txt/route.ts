import { DEFAULT_LANG, isLang, LANGS } from "@/i18n/config";
import { LLMS_HEADERS } from "@/lib/llms";
import { buildLlmsIndex } from "@/lib/llms-index";

export const revalidate = 3600;
export const dynamicParams = false;

export function generateStaticParams() {
  return LANGS.filter((l) => l !== DEFAULT_LANG).map((lang) => ({ lang }));
}

/** /en/llms.txt, /ar/llms.txt: llms.txt'nin o dildeki sayfalarla çevirisi. */
export async function GET(_: Request, { params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLang(lang) || lang === DEFAULT_LANG) return new Response("Not found", { status: 404 });
  return new Response(await buildLlmsIndex(lang), { headers: LLMS_HEADERS });
}
