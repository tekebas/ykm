import type { IndexedPage } from "./cms";
import { absoluteUrl, displayPhone } from "./site";
import type { SiteInfo } from "./types";

/** llms.txt ve llms-full.txt ortak başlığı: kim, nerede, nasıl ulaşılır (yalnız Kurum bilgilerinden). */
export function llmsHeader(site: SiteInfo): string[] {
  const o = site.organization;
  const addr = [o.address.street_address, o.address.district, o.address.city].filter(Boolean).join(", ");
  const facts = [
    site.serves_all_istanbul
      ? "- Hizmet bölgesi: İstanbul'un tüm ilçeleri."
      : site.served_districts.length
        ? `- Hizmet bölgeleri: ${site.served_districts.map((d) => d.name).join(", ")} (İstanbul).`
        : "",
    addr ? `- Merkez adresi: ${addr}` : "",
    o.phone ? `- Telefon: ${displayPhone(o.phone)}` : "",
    o.email ? `- E-posta: ${o.email}` : "",
    `- Ücretsiz ön analiz formu: ${absoluteUrl("/teklif-al/")}`,
  ].filter(Boolean);
  return [
    `# ${o.brand_name}`,
    "",
    `> ${o.short_description || "İstanbul'da kentsel dönüşüm ve inşaat hizmetleri."}`,
    "",
    ...facts,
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
