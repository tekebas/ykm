import "server-only";

import { DEFAULT_LANG, langPrefix, type Lang } from "@/i18n/config";
import { getLocalizer } from "@/i18n/paths";
import { makeT } from "@/i18n/translate";
import { emptyOnError, getSiteInfo, listAllPages, type IndexedPage } from "@/lib/cms";
import { categoryLabel, KB_BASE, kbEntries, kbPath } from "@/lib/kb";
import { indexable, joinLines, llmsHeader } from "@/lib/llms";
import { toMdPath } from "@/lib/md-path";
import { MEETING_FILM } from "@/lib/meeting";
import { absoluteUrl } from "@/lib/site";

const clean = (s: string) => s.replace(/\s+/g, " ").trim();

/**
 * llms.txt (llmstxt.org biçimi), her dil için ayrı: /llms.txt, /en/llms.txt, /ar/llms.txt. Giriş (künye, hizmetler,
 * kısa yanıtlar) lib/geo.ts'ten ve sözlükten; sayfa listeleri o dilin Wagtail ağacından otomatik. Yalnız yayında ve
 * indekslenebilir sayfalar; temsili projeler (noindex) yazılmaz.
 */
export async function buildLlmsIndex(lang: Lang = DEFAULT_LANG): Promise<string> {
  const t = makeT(lang);
  const [site, pages, L] = await Promise.all([getSiteInfo(lang), listAllPages(lang).catch(emptyOnError<IndexedPage>), getLocalizer(lang)]);
  const visible = indexable(pages);
  const of = (...types: string[]) => visible.filter((p) => types.includes(p.type));
  const section = (title: string, items: string[]) => (items.length ? ["", `## ${title}`, "", ...items] : []);
  const line = (p: IndexedPage) => `- [${p.title}](${absoluteUrl(p.path)})${p.search_description ? `: ${clean(p.search_description)}` : ""}`;
  /** Proje satırı: künye (ilçe · durum · daire · kat planı) + açıklama. */
  const projectLine = (p: IndexedPage) => {
    const f = p.project;
    const facts = f
      ? [
          f.district ? t(f.district) : null,
          f.status ? t(f.status) : null,
          f.unit_count ? t("{n} daire", { n: f.unit_count }) : null,
          f.plan_count ? t("{n} kat/daire planı", { n: f.plan_count }) : null,
        ]
      : [];
    const meta = facts.filter(Boolean).join(" · ");
    return `- [${p.title}](${absoluteUrl(p.path)}): ${[meta, p.search_description ? clean(p.search_description) : ""].filter(Boolean).join(". ")}`;
  };

  const core = of("HomePage", "FlexPage");
  const supportPath = L("/devlet-destekleri/");
  const support = core.filter((p) => p.path.startsWith(supportPath));
  const kb = kbEntries(lang);
  return joinLines([
    ...llmsHeader(site, pages, lang, L),
    "",
    t("İçerik sayfalarının Markdown sürümü vardır: adresin sonundaki / yerine .md yazın (ör. {example}). Kaynak gösterirken web sayfasının adresini kullanın.", { example: absoluteUrl(toMdPath(L("/kentsel-donusum/"))) }),
    ...section(t("Kentsel dönüşüm rehberi"), [
      ...core.filter((p) => !support.includes(p)).map(line),
      `- [${t("Kentsel dönüşüm hesaplama araçları")}](${absoluteUrl(L("/kentsel-donusum/hesaplama/"))}): ${t("emsal ve daire kapasitesi, inşaat maliyeti, devlet desteği ve 3 milyon TL kredi taksiti hesaplayıcıları.")}`,
      `- [${t("İstanbul ada parsel imar durumu sorgulama")}](${absoluteUrl(L("/kentsel-donusum/imar-durumu/"))}): ${t("İstanbul'un 39 ilçesinde ada ve parsel numarasıyla parsel sınırı (harita), tapu alanı, uygulama ve nazım imar planı kararı; ilçe belediyesi verisi olan ilçelerde emsal, TAKS, kat adedi ve inşaat nizamı. Kaynak: İBB e-Plan ve ilçe belediyelerinin e-İmar sistemleri; bilgi amaçlıdır.")}`,
    ]),
    ...section(t("Devlet destekleri"), support.map(line)),
    ...section(t("Kentsel dönüşüm bilgi bankası"), [
      ...(kb.length
        ? [
            `- [${t("Bilgi bankası")}](${absoluteUrl(L(`${KB_BASE}/`))}): ${t("İstanbul'da kentsel dönüşümle ilgili soru-cevaplar: süreç ve süreler, maliyet, daire paylaşımı, kiracılar, anlaşmayan malik, sözleşme, tahliye, kira yardımı ve krediler. 6306 sayılı Kanun ve Bakanlık kaynaklarına dayanır.")}`,
            ...kb.map((e) => `- [${e.title}](${absoluteUrl(L(kbPath(e.slug)))}) (${t(categoryLabel(e.category))}): ${clean(e.summary)}`),
          ]
        : []),
      `- [${t("Daire yapılarımız")}](${absoluteUrl(L("/kentsel-donusum/daire-yapilari/"))}): ${t("dairelerimizi yaparken kullandığımız beton, yalıtım, doğrama ve tesisat; ölçü ve detaylar proje mimarisine göre değişir.")}`,
    ]),
    ...section(t("Projeler"), [...of("ProjectIndexPage").map(line), ...of("ProjectPage").map(projectLine)]),
    ...section(t("Videolar"), [
      `- [${t("Kat malikleri toplantısı")}](${absoluteUrl(L(MEETING_FILM.page))}#${MEETING_FILM.anchor}): ${t("Kanca İnşaat'ın kat malikleriyle yaptığı toplantıdan {n} saniyelik film; konuşma dili Türkçe. Konuşulanlar: 1992'den beri süren inşaat işi, malzeme ve markaların yazılı olduğu teknik şartname, bütün dairelerde aynı kalite, teminat, maliklerin belirlediği heyetin aylık denetimi ve kararın maliklere ait olması.", { n: MEETING_FILM.seconds })}`,
      ...of("ProjectPage")
        .filter((p) => p.video)
        .map((p) => `- [${t("{title} tanıtım filmi", { title: p.title })}](${absoluteUrl(p.path)}#tanitim-filmi)`),
    ]),
    ...section(t("İstanbul ilçe rehberleri"), of("DistrictIndexPage", "DistrictGuidePage", "NeighbourhoodGuidePage").map(line)),
    "",
    "## Optional",
    "",
    `- [${t("Tüm içerik tek dosyada")}](${absoluteUrl(`${langPrefix(lang)}/llms-full.txt`)}): ${t("yukarıdaki sayfaların tam metni, proje künyeleri ve kat planı alanları (Markdown)")}`,
    `- [${t("Site haritası")}](${absoluteUrl("/sitemap.xml")})`,
    ...of("LegalPage").map(line),
  ]);
}
