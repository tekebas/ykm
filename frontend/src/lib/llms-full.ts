import "server-only";

import { DEFAULT_LANG, type Lang } from "@/i18n/config";
import { getLocalizer } from "@/i18n/paths";
import { makeT } from "@/i18n/translate";
import { emptyOnError, getSiteInfo, listAllPages, listLlmsFull, type IndexedPage, type LlmsFullPage } from "@/lib/cms";
import { entryMarkdown, kbEntries, kbPath } from "@/lib/kb";
import { apartmentSpec } from "@/lib/kb/apartment-spec";
import { joinLines, llmsHeader } from "@/lib/llms";
import { MEETING_FILM } from "@/lib/meeting";
import { isoDay, localizeMdLinks, meetingMarkdown, specMarkdown } from "@/lib/page-md";
import { absoluteUrl } from "@/lib/site";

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
  const links = (md: string) => localizeMdLinks(md, L);
  const sections = pages.flatMap((p) => [
    "",
    "---",
    "",
    `# ${p.title}`,
    "",
    `${t("Kaynak:")} ${absoluteUrl(p.path)}`,
    isoDay(p.lastmod) ? `${t("Son güncelleme:")} ${isoDay(p.lastmod)}` : "",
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
    ...specMarkdown(spec),
  ];
  const meetingMd = [
    "",
    "---",
    "",
    `# ${t("Kat malikleri toplantısı")}`,
    "",
    `${t("Kaynak:")} ${absoluteUrl(L(MEETING_FILM.page))}#${MEETING_FILM.anchor}`,
    "",
    ...meetingMarkdown(t),
  ];
  return joinLines([...llmsHeader(site, index, lang, L), ...sections, ...kb, ...specMd, ...meetingMd]);
}
