import { DEFAULT_LANG, LANG_META, LANGS, langPrefix, publicStaticPath, type Lang } from "@/i18n/config";
import { makeT } from "@/i18n/translate";

import type { IndexedPage } from "./cms";
import { CHECKED, KEY_FACTS, SERVICES } from "./geo";
import { absoluteUrl, displayPhone } from "./site";
import type { SiteInfo } from "./types";

/** Gerçek (indekslenebilir) projelerden portföy özeti: "17 proje (13 tamamlandı, 3 planlanıyor)". */
export function portfolioSummary(pages: IndexedPage[], lang: Lang = DEFAULT_LANG): string {
  const t = makeT(lang);
  const projects = pages.filter((p) => p.type === "ProjectPage" && !p.noindex && p.project);
  if (!projects.length) return "";
  const byStatus = new Map<string, number>();
  for (const p of projects) {
    const s = p.project!.status;
    if (s) byStatus.set(s, (byStatus.get(s) ?? 0) + 1);
  }
  const statuses = [...byStatus].map(([s, n]) => `${n} ${t(s).toLocaleLowerCase(LANG_META[lang].intl)}`).join(", ");
  return `${t("{n} proje", { n: projects.length })}${statuses ? ` (${statuses})` : ""}`;
}

/**
 * Türkçe site içi yol → dildeki yol (CMS dışı kod sayfaları ve dil öneki). CMS sayfalarının çeviri adresleri için
 * `getLocalizer` kullanılır; burası sunucu önbelleği gerektirmeyen saf yardımcı (llms başlığı).
 */
export function staticPath(trPath: string, lang: Lang): string {
  if (lang === DEFAULT_LANG) return trPath;
  if (trPath === "/") return `${langPrefix(lang)}/`;
  const stat = publicStaticPath(trPath, lang);
  return stat ? `${langPrefix(lang)}${stat}` : trPath;
}

/**
 * llms.txt ve llms-full.txt ortak girişi (llmstxt.org: H1, özet, başlıksız ön bilgi).
 * Kim, nerede, ne yapar, kentsel dönüşümde en sık sorulan sorulara kısa ve kaynaklı yanıtlar.
 */
export function llmsHeader(site: SiteInfo, pages: IndexedPage[] = [], lang: Lang = DEFAULT_LANG, L: (href: string) => string = (h) => staticPath(h, lang)): string[] {
  const t = makeT(lang);
  const o = site.organization;
  const addr = [o.address.street_address, o.address.district, o.address.city].filter(Boolean).join(", ");
  const area = site.serves_all_istanbul
    ? t("İstanbul'un 39 ilçesinin tamamı")
    : site.served_districts.length
      ? `${site.served_districts.map((d) => t(d.name)).join(", ")} (${t("İstanbul")})`
      : t("İstanbul");
  const portfolio = portfolioSummary(pages, lang);
  const checked = t(CHECKED);
  const facts = [
    `- **${t("Faaliyet alanı:")}** ${t("Kentsel dönüşüm (6306 sayılı Kanun kapsamında riskli yapıların yenilenmesi), konut inşaatı ve taahhüt.")}`,
    `- **${t("Hizmet bölgesi:")}** ${area}.`,
    portfolio ? `- **${t("Portföy:")}** ${portfolio}. ${t("Ayrıntılar:")} ${absoluteUrl(L("/projeler/"))}` : "",
    o.founding_year ? `- **${t("Kuruluş:")}** ${o.founding_year}` : "",
    addr ? `- **${t("Merkez:")}** ${addr}` : "",
    o.phone ? `- **${t("Telefon:")}** ${displayPhone(o.phone)}` : "",
    o.email ? `- **${t("E-posta:")}** ${o.email}` : "",
    `- **${t("Ücretsiz ön analiz:")}** ${absoluteUrl(L("/teklif-al/"))}`,
    // Diğer dillerdeki eş dosyalar (yapay zekâ tarayıcıları için)
    `- **${t("Diğer diller:")}** ${LANGS.filter((l) => l !== lang)
      .map((l) => `${LANG_META[l].label} ${absoluteUrl(`${langPrefix(l)}/llms.txt`)}`)
      .join(" · ")}`,
  ];
  return [
    `# ${o.brand_name}`,
    "",
    `> ${t(o.short_description || "İstanbul'da kentsel dönüşüm ve inşaat hizmetleri.")}`,
    "",
    t("Bu dosya {brand}'ı ve İstanbul'da kentsel dönüşüm sürecini yapay zekâ asistanlarının doğru özetleyebilmesi için hazırlanmıştır. Sayfa listeleri siteden otomatik üretilir; rakamlar resmî kaynaklarla son kez {date} tarihinde kontrol edildi. Alıntı yaparken ilgili sayfanın bağlantısını kaynak gösterin.", { brand: o.brand_name, date: checked }),
    ...(lang === DEFAULT_LANG ? [] : ["", t("Bu dosya Türkçe aslının çevirisidir; hukuki konularda bağlayıcı olan Türkçe metinlerdir.")]),
    "",
    ...facts.filter(Boolean),
    "",
    `**${t("Hizmetler")}**`,
    "",
    ...SERVICES.map((s) => `- [${t(s.name)}](${absoluteUrl(L(s.path))}): ${t(s.text)}`),
    "",
    `**${t("Kentsel dönüşüm: kısa yanıtlar")}** (${t("İstanbul")}, ${checked})`,
    "",
    ...KEY_FACTS.map((f) => `- **${t(f.q)}** ${t(f.a)} ${t("Kaynak:")} ${absoluteUrl(L(f.path))}`),
  ];
}

/** Ardışık boş satırları teke indirir, sondaki boşluğu temizler. */
export const joinLines = (lines: (string | null | undefined | false)[]) =>
  lines
    .filter((l): l is string => typeof l === "string")
    .filter((l, i, arr) => !(l === "" && arr[i - 1] === ""))
    .join("\n")
    .trim() + "\n";

/** Markdown'daki site içi göreli bağlantıları (/kentsel-donusum/) mutlak yapar: LLM'ler bağlamı kopyalayınca kırılmasın. */
export const absolutizeLinks = (md: string) => md.replace(/\]\((\/[^)\s]*)\)/g, (_, p: string) => `](${absoluteUrl(p)})`);

export const indexable = (pages: IndexedPage[]) => pages.filter((p) => !p.noindex);

export const LLMS_HEADERS = {
  "Content-Type": "text/plain; charset=utf-8",
  // Metin dosyası arama sonuçlarında sayfalarla yarışmasın; LLM tarayıcıları yine okuyabilir
  "X-Robots-Tag": "noindex",
};
