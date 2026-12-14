import type { IndexedPage } from "./cms";
import { CHECKED, KEY_FACTS, SERVICES } from "./geo";
import { absoluteUrl, displayPhone } from "./site";
import type { SiteInfo } from "./types";

/** Gerçek (indekslenebilir) projelerden portföy özeti: "17 proje (13 tamamlandı, 3 planlanıyor)". */
export function portfolioSummary(pages: IndexedPage[]): string {
  const projects = pages.filter((p) => p.type === "ProjectPage" && !p.noindex && p.project);
  if (!projects.length) return "";
  const byStatus = new Map<string, number>();
  for (const p of projects) {
    const s = p.project!.status;
    if (s) byStatus.set(s, (byStatus.get(s) ?? 0) + 1);
  }
  const statuses = [...byStatus].map(([s, n]) => `${n} ${s.toLocaleLowerCase("tr-TR")}`).join(", ");
  return `${projects.length} proje${statuses ? ` (${statuses})` : ""}`;
}

/**
 * llms.txt ve llms-full.txt ortak girişi (llmstxt.org: H1, özet, başlıksız ön bilgi).
 * Kim, nerede, ne yapar, kentsel dönüşümde en sık sorulan sorulara kısa ve kaynaklı yanıtlar.
 */
export function llmsHeader(site: SiteInfo, pages: IndexedPage[] = []): string[] {
  const o = site.organization;
  const addr = [o.address.street_address, o.address.district, o.address.city].filter(Boolean).join(", ");
  const area = site.serves_all_istanbul
    ? "İstanbul'un 39 ilçesinin tamamı"
    : site.served_districts.length
      ? `${site.served_districts.map((d) => d.name).join(", ")} (İstanbul)`
      : "İstanbul";
  const portfolio = portfolioSummary(pages);
  const facts = [
    `- **Faaliyet alanı:** Kentsel dönüşüm (6306 sayılı Kanun kapsamında riskli yapıların yenilenmesi), konut inşaatı ve taahhüt.`,
    `- **Hizmet bölgesi:** ${area}.`,
    portfolio ? `- **Portföy:** ${portfolio}. Ayrıntılar: ${absoluteUrl("/projeler/")}` : "",
    o.founding_year ? `- **Kuruluş:** ${o.founding_year}` : "",
    addr ? `- **Merkez:** ${addr}` : "",
    o.phone ? `- **Telefon:** ${displayPhone(o.phone)}` : "",
    o.email ? `- **E-posta:** ${o.email}` : "",
    `- **Ücretsiz ön analiz:** ${absoluteUrl("/teklif-al/")}`,
  ];
  return [
    `# ${o.brand_name}`,
    "",
    `> ${o.short_description || "İstanbul'da kentsel dönüşüm ve inşaat hizmetleri."}`,
    "",
    `Bu dosya ${o.brand_name}'ı ve İstanbul'da kentsel dönüşüm sürecini yapay zekâ asistanlarının doğru özetleyebilmesi için hazırlanmıştır. Sayfa listeleri siteden otomatik üretilir; rakamlar resmî kaynaklarla son kez ${CHECKED} tarihinde kontrol edildi. Alıntı yaparken ilgili sayfanın bağlantısını kaynak gösterin.`,
    "",
    ...facts.filter(Boolean),
    "",
    "**Hizmetler**",
    "",
    ...SERVICES.map((s) => `- [${s.name}](${absoluteUrl(s.path)}): ${s.text}`),
    "",
    `**Kentsel dönüşüm: kısa yanıtlar** (İstanbul, ${CHECKED})`,
    "",
    ...KEY_FACTS.map((f) => `- **${f.q}** ${f.a} Kaynak: ${absoluteUrl(f.path)}`),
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
