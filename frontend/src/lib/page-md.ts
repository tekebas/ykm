import "server-only";

import type { Lang } from "@/i18n/config";
import { getAlternates, getLocalizer } from "@/i18n/paths";
import { makeT, type TFunction } from "@/i18n/translate";
import { getSiteInfo, listAllPages, listLlmsFull, type IndexedPage } from "@/lib/cms";
import { entryMarkdown, KB_BASE, KB_INTRO, KB_TITLE, kbBySlugs, kbEntries, kbPath, plain, SUPPORT_QUESTIONS, type LocalKbEntry } from "@/lib/kb";
import { apartmentSpec, type ApartmentSpec } from "@/lib/kb/apartment-spec";
import { districtQuestions } from "@/lib/kb/district";
import { absolutizeLinks, joinLines } from "@/lib/llms";
import { MEETING_FILM, meetingLead, meetingTranscript } from "@/lib/meeting";
import { absoluteUrl, displayPhone } from "@/lib/site";
import type { SiteInfo } from "@/lib/types";
import { ZONING_FAQ, ZONING_LEAD } from "@/lib/zoning/faq";
import { ZONING_PATH } from "@/lib/zoning/path";

type Localizer = (href: string) => string;

export const isoDay = (d: string | null) => (d ? d.slice(0, 10) : null);

/** Site içi göreli bağlantılar önce dile, sonra mutlak adrese çevrilir. */
export const localizeMdLinks = (md: string, L: Localizer) => absolutizeLinks(md.replace(/\]\((\/[^)\s]*)\)/g, (_, p: string) => `](${L(p)})`));

export const specMarkdown = (spec: ApartmentSpec): string[] => [
  spec.intro,
  ...spec.groups.flatMap((g) => ["", `## ${g.title}`, "", ...g.rows.map(([k, v]) => `- **${k}:** ${v}`), ...(g.note ? ["", g.note] : [])]),
];

export const meetingMarkdown = (t: TFunction): string[] => [meetingLead(t), "", `**${t("Filmdeki konuşmalar:")}** ${meetingTranscript(t)}`];

type Doc = { title: string; updated: string | null; body: string[] };

const pageList = (pages: IndexedPage[]) => pages.map((p) => `- [${p.title}](${p.path})${p.search_description ? `: ${p.search_description}` : ""}`);
const kbList = (entries: LocalKbEntry[]) => entries.map((e) => `- [${e.title}](${kbPath(e.slug)}): ${plain(e.summary)}`);

function contactMarkdown(site: SiteInfo, t: TFunction): string[] {
  const o = site.organization;
  const address = [o.address.street_address, o.address.district, o.address.city].filter(Boolean).join(", ");
  return [
    address ? `- **${t("Merkez:")}** ${address}` : "",
    o.phone ? `- **${t("Telefon:")}** ${displayPhone(o.phone)}` : "",
    o.whatsapp ? `- **WhatsApp:** ${displayPhone(o.whatsapp)}` : "",
    o.email ? `- **${t("E-posta:")}** ${o.email}` : "",
    o.opening_hours ? `- **${t("Çalışma saatleri:")}** ${o.opening_hours}` : "",
  ].filter(Boolean);
}

/** Kod sayfaları (CMS dışı): bilgi bankası, daire yapıları, imar sorgusu. */
function codeDoc(lang: Lang, path: string, t: TFunction, L: Localizer): Doc | null {
  const kb = kbEntries(lang);
  const entry = kb.find((e) => L(kbPath(e.slug)) === path);
  if (entry) return { title: entry.title, updated: entry.updated, body: [entryMarkdown(entry, t)] };
  if (path === L(`${KB_BASE}/`)) {
    return { title: t(KB_TITLE), updated: kb.map((e) => e.updated).sort().at(-1) ?? null, body: [t(KB_INTRO), "", ...kbList(kb)] };
  }
  if (path === L("/kentsel-donusum/daire-yapilari/")) {
    const spec = apartmentSpec(lang);
    return { title: spec.title, updated: spec.updated, body: specMarkdown(spec) };
  }
  if (path === L(ZONING_PATH)) {
    const faq = ZONING_FAQ.flatMap((f) => ["", `## ${t(f.q)}`, "", t(f.a), ...(f.link ? ["", `[${t(f.link.label)}](${f.link.href})`] : [])]);
    return { title: t("Ada ve parsel ile imar durumu"), updated: null, body: [t(ZONING_LEAD), ...faq] };
  }
  return null;
}

/** Wagtail sayfası: backend'in Markdown gövdesi + sayfada frontend'in eklediği görünen bölümler. */
async function cmsDoc(lang: Lang, path: string, t: TFunction, site: SiteInfo): Promise<Doc | null> {
  // Hata yutulmaz: CMS'e ulaşılamazsa boş yanıt önbelleğe girmez, ISR son iyi sürümü sunar
  const [full, index, alternates] = await Promise.all([listLlmsFull(lang), listAllPages(lang), getAlternates(path)]);
  const page = full.find((p) => p.path === path);
  if (!page) {
    // noindex sayfa: içerik yazılmaz, ama Accept ile gelen araca "yok" da denmez; HTML adresi gösterilir
    const hidden = index.find((p) => p.path === path);
    return hidden ? { title: hidden.title, updated: null, body: [] } : null;
  }
  const visible = index.filter((p) => !p.noindex);
  const trPath = alternates.tr ?? path;
  const extra: string[] = [];
  if (page.type === "ProjectIndexPage") extra.push(...pageList(visible.filter((p) => p.type === "ProjectPage")));
  if (page.type === "DistrictIndexPage") extra.push(...pageList(visible.filter((p) => p.type === "DistrictGuidePage")));
  if (page.type === "DistrictGuidePage") {
    const district = site.served_districts.find((d) => d.guide_path === path)?.name;
    if (district) extra.push(...districtQuestions(district, lang).flatMap((q) => [`### ${q.q}`, "", `${q.a} [${q.more.label}](${q.more.path})`, ""]));
  }
  if (trPath === "/iletisim/") extra.push(...contactMarkdown(site, t));
  if (trPath === "/sss/") extra.push(`## ${t("Bilgi bankası")}`, "", ...kbList(kbEntries(lang)));
  if (trPath === "/devlet-destekleri/") extra.push(`## ${t("Sık sorulan sorular")}`, "", ...kbList(kbBySlugs(SUPPORT_QUESTIONS, lang)));
  if (trPath === MEETING_FILM.page) extra.push(`## ${t("Kat malikleri toplantısı")}`, "", ...meetingMarkdown(t));
  return { title: page.title, updated: isoDay(page.lastmod), body: [page.markdown || page.description, "", ...extra] };
}

/**
 * Tek sayfanın Markdown sürümü; ziyaretçinin HTML'de gördüğü metinle aynı kaynaktan üretilir (ayrı kopya tutulmaz).
 * `path`: sayfanın dil önekli genel adresi. Sayfa yoksa null.
 */
export async function buildPageMarkdown(lang: Lang, path: string): Promise<string | null> {
  const t = makeT(lang);
  const [site, L] = await Promise.all([getSiteInfo(lang), getLocalizer(lang)]);
  const doc = codeDoc(lang, path, t, L) ?? (await cmsDoc(lang, path, t, site));
  if (!doc) return null;
  const o = site.organization;
  return joinLines([
    `# ${doc.title}`,
    "",
    `${t("Kaynak:")} ${absoluteUrl(path)}`,
    doc.updated ? `${t("Son güncelleme:")} ${doc.updated}` : "",
    "",
    localizeMdLinks(doc.body.join("\n"), L),
    "",
    "---",
    "",
    [o.brand_name, o.phone ? `${t("Telefon:")} ${displayPhone(o.phone)}` : "", `${t("Ücretsiz ön analiz:")} ${absoluteUrl(L("/teklif-al/"))}`].filter(Boolean).join(" · "),
  ]);
}
