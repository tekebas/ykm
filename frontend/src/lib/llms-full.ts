import "server-only";

import { DEFAULT_LANG, type Lang } from "@/i18n/config";
import { getLocalizer } from "@/i18n/paths";
import { makeT } from "@/i18n/translate";
import { emptyOnError, getSiteInfo, listAllPages, listLlmsFull, type IndexedPage, type LlmsFullPage } from "@/lib/cms";
import { entryMarkdown, kbEntries, kbPath } from "@/lib/kb";
import { apartmentSpec } from "@/lib/kb/apartment-spec";
import { absolutizeLinks, joinLines, llmsHeader } from "@/lib/llms";
import { MEETING_FILM, meetingLead, meetingTranscript } from "@/lib/meeting";
import { absoluteUrl } from "@/lib/site";

const date = (d: string | null) => (d ? d.slice(0, 10) : null);

/**
 * Sitenin tüm görünen metni tek Markdown dosyasında: /llms-full.txt ve sitedeki yapay zekâ asistanının bilgi kaynağı.
 * İndekslenebilir Wagtail sayfaları (temsili projeler, noindex sayfalar, pasif bloklar backend'de çıkarılır),
 * yayındaki bilgi bankası maddeleri ve daire yapıları. Her bölüm kaynak URL'si ve son güncelleme tarihiyle başlar.
 */
export async function buildLlmsFull(lang: Lang = DEFAULT_LANG): Promise<string> {
  const t = makeT(lang);
  const [site, pages, index, L] = await Promise.all([
    getSiteInfo(lang),
    listLlmsFull(lang).catch(emptyOnError<LlmsFullPage>),
    listAllPages(lang).catch(emptyOnError<IndexedPage>),
    getLocalizer(lang),
  ]);
  const spec = apartmentSpec(lang);
  // Site içi göreli bağlantılar önce dile, sonra mutlak adrese çevrilir
  const links = (md: string) => absolutizeLinks(md.replace(/\]\((\/[^)\s]*)\)/g, (_, p: string) => `](${L(p)})`));
  const sections = pages.flatMap((p) => [
    "",
    "---",
    "",
    `# ${p.title}`,
    "",
    `${t("Kaynak:")} ${absoluteUrl(p.path)}`,
    date(p.lastmod) ? `${t("Son güncelleme:")} ${date(p.lastmod)}` : "",
    "",
    // Backend blok başlıklarını ## ve altından yazar; sayfa başlığı # olarak kalır
    p.markdown ? links(p.markdown) : p.description,
  ]);
  const kb = kbEntries(lang).flatMap((e) => [
    "",
    "---",
    "",
    `# ${e.title}`,
    "",
    `${t("Kaynak:")} ${absoluteUrl(L(kbPath(e.slug)))}`,
    `${t("Son güncelleme:")} ${e.updated}`,
    "",
    links(entryMarkdown(e, t)),
  ]);
  const specMd = [
    "",
    "---",
    "",
    `# ${spec.title}`,
    "",
    `${t("Kaynak:")} ${absoluteUrl(L("/kentsel-donusum/daire-yapilari/"))}`,
    `${t("Son güncelleme:")} ${spec.updated}`,
    "",
    spec.intro,
    ...spec.groups.flatMap((g) => ["", `## ${g.title}`, "", ...g.rows.map(([k, v]) => `- **${k}:** ${v}`), ...(g.note ? ["", g.note] : [])]),
  ];
  const meetingMd = [
    "",
    "---",
    "",
    `# ${t("Kat malikleri toplantısı")}`,
    "",
    `${t("Kaynak:")} ${absoluteUrl(L(MEETING_FILM.page))}#${MEETING_FILM.anchor}`,
    "",
    meetingLead(t),
    "",
    `**${t("Filmdeki konuşmalar:")}** ${meetingTranscript(t)}`,
  ];
  return joinLines([...llmsHeader(site, index, lang, L), ...sections, ...kb, ...specMd, ...meetingMd]);
}
