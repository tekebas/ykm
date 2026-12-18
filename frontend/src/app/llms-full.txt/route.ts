import { emptyOnError, getSiteInfo, listAllPages, listLlmsFull, type IndexedPage, type LlmsFullPage } from "@/lib/cms";
import { absolutizeLinks, joinLines, llmsHeader, LLMS_HEADERS } from "@/lib/llms";
import { entryMarkdown, kbEntries, kbPath } from "@/lib/kb";
import { absoluteUrl } from "@/lib/site";

import spec from "../../../content/kentsel-donusum/daire-yapilari.json";

export const revalidate = 3600;

const date = (d: string | null) => (d ? d.slice(0, 10) : null);

/**
 * /llms-full.txt — indekslenebilir her sayfanın görünen metni tek dosyada (Wagtail'den otomatik).
 * Temsili projeler, noindex sayfalar ve editörün pasife aldığı bloklar backend'de zaten çıkarılır.
 * Her bölüm kaynak URL'si ve son güncelleme tarihiyle başlar: yapay zekâ yanıtında atıf yapılabilsin.
 */
export async function GET() {
  const [site, pages, index] = await Promise.all([
    getSiteInfo(),
    listLlmsFull().catch(emptyOnError<LlmsFullPage>),
    listAllPages().catch(emptyOnError<IndexedPage>),
  ]);
  const sections = pages.flatMap((p) => [
    "",
    "---",
    "",
    `# ${p.title}`,
    "",
    `Kaynak: ${absoluteUrl(p.path)}`,
    date(p.lastmod) ? `Son güncelleme: ${date(p.lastmod)}` : "",
    "",
    // Backend blok başlıklarını ## ve altından yazar; sayfa başlığı # olarak kalır
    p.markdown ? absolutizeLinks(p.markdown) : p.description,
  ]);
  // Bilgi deposu (koddaki içerik): bilgi bankası maddeleri ve daire yapıları
  const kb = kbEntries().flatMap((e) => [
    "",
    "---",
    "",
    `# ${e.title}`,
    "",
    `Kaynak: ${absoluteUrl(kbPath(e.slug))}`,
    `Son güncelleme: ${e.updated}`,
    "",
    absolutizeLinks(entryMarkdown(e)),
  ]);
  const specMd = [
    "",
    "---",
    "",
    `# ${spec.title}`,
    "",
    `Kaynak: ${absoluteUrl("/kentsel-donusum/daire-yapilari/")}`,
    `Son güncelleme: ${spec.updated}`,
    "",
    spec.intro,
    ...(spec.groups as { title: string; rows: string[][]; note?: string }[]).flatMap((g) => ["", `## ${g.title}`, "", ...g.rows.map(([k, v]) => `- **${k}:** ${v}`), ...(g.note ? ["", g.note] : [])]),
  ];
  return new Response(joinLines([...llmsHeader(site, index), ...sections, ...kb, ...specMd]), { headers: LLMS_HEADERS });
}
