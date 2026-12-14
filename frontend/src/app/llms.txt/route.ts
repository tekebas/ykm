import { emptyOnError, getSiteInfo, listAllPages, type IndexedPage } from "@/lib/cms";
import { indexable, joinLines, llmsHeader, LLMS_HEADERS } from "@/lib/llms";
import { absoluteUrl } from "@/lib/site";

export const revalidate = 3600;

const clean = (s: string) => s.replace(/\s+/g, " ").trim();

const line = (p: IndexedPage) => `- [${p.title}](${absoluteUrl(p.path)})${p.search_description ? `: ${clean(p.search_description)}` : ""}`;

/** Proje satırı: künye (ilçe · durum · bağımsız bölüm · kat planı) + açıklama. */
const projectLine = (p: IndexedPage) => {
  const f = p.project;
  const facts = f
    ? [f.district, f.status, f.unit_count ? `${f.unit_count} bağımsız bölüm` : null, f.plan_count ? `${f.plan_count} kat/daire planı` : null]
    : [];
  const meta = facts.filter(Boolean).join(" · ");
  return `- [${p.title}](${absoluteUrl(p.path)}): ${[meta, p.search_description ? clean(p.search_description) : ""].filter(Boolean).join(". ")}`;
};

/**
 * /llms.txt — llmstxt.org biçimi. Giriş (künye, hizmetler, kısa yanıtlar) lib/geo.ts'ten; sayfa listeleri
 * Wagtail'den otomatik. Yalnız yayında ve indekslenebilir sayfalar; temsili projeler (noindex) yazılmaz.
 */
export async function GET() {
  const [site, pages] = await Promise.all([getSiteInfo(), listAllPages().catch(emptyOnError<IndexedPage>)]);
  const visible = indexable(pages);
  const of = (...types: string[]) => visible.filter((p) => types.includes(p.type));
  const section = (title: string, items: string[]) => (items.length ? ["", `## ${title}`, "", ...items] : []);

  const core = of("HomePage", "FlexPage");
  const support = core.filter((p) => p.path.startsWith("/devlet-destekleri"));
  const body = joinLines([
    ...llmsHeader(site, pages),
    ...section("Kentsel dönüşüm rehberi", [
      ...core.filter((p) => !support.includes(p)).map(line),
      `- [Kentsel dönüşüm hesaplama araçları](${absoluteUrl("/kentsel-donusum/#hesaplama")}): emsal ve daire kapasitesi, kat karşılığı paylaşımı, inşaat maliyeti ve devlet desteği hesaplayıcıları.`,
    ]),
    ...section("Devlet destekleri", support.map(line)),
    ...section("Projeler", [...of("ProjectIndexPage").map(line), ...of("ProjectPage").map(projectLine)]),
    ...section("İstanbul ilçe rehberleri", of("DistrictIndexPage", "DistrictGuidePage", "NeighbourhoodGuidePage").map(line)),
    "",
    "## Optional",
    "",
    `- [Tüm içerik tek dosyada](${absoluteUrl("/llms-full.txt")}): yukarıdaki sayfaların tam metni, proje künyeleri ve kat planı alanları (Markdown)`,
    `- [Site haritası](${absoluteUrl("/sitemap.xml")})`,
    ...of("LegalPage").map(line),
  ]);
  return new Response(body, { headers: LLMS_HEADERS });
}
