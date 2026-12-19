import "server-only";

import { emptyOnError, getSiteInfo, listAllPages, listLlmsFull, type IndexedPage, type LlmsFullPage } from "@/lib/cms";
import { entryMarkdown, kbEntries, kbPath } from "@/lib/kb";
import { absolutizeLinks, joinLines, llmsHeader } from "@/lib/llms";
import { absoluteUrl } from "@/lib/site";

import spec from "../../content/kentsel-donusum/daire-yapilari.json";

const date = (d: string | null) => (d ? d.slice(0, 10) : null);

/**
 * Sitenin tüm görünen metni tek Markdown dosyasında: /llms-full.txt ve sitedeki yapay zekâ asistanının bilgi kaynağı.
 * İndekslenebilir Wagtail sayfaları (temsili projeler, noindex sayfalar, pasif bloklar backend'de çıkarılır),
 * yayındaki bilgi bankası maddeleri ve daire yapıları. Her bölüm kaynak URL'si ve son güncelleme tarihiyle başlar.
 */
export async function buildLlmsFull(): Promise<string> {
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
  return joinLines([...llmsHeader(site, index), ...sections, ...kb, ...specMd]);
}
