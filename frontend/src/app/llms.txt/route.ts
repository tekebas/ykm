import { emptyOnError, getSiteInfo, listAllPages, type IndexedPage } from "@/lib/cms";
import { indexable, joinLines, llmsHeader, LLMS_HEADERS } from "@/lib/llms";
import { absoluteUrl } from "@/lib/site";

export const revalidate = 3600;

const SECTIONS: { title: string; types: string[] }[] = [
  { title: "Kurumsal ve süreç", types: ["HomePage", "FlexPage"] },
  { title: "İlçe rehberleri", types: ["DistrictIndexPage", "DistrictGuidePage", "NeighbourhoodGuidePage"] },
  { title: "Projeler", types: ["ProjectIndexPage", "ProjectPage"] },
];

const line = (p: IndexedPage) =>
  `- [${p.title}](${absoluteUrl(p.path)})${p.search_description ? `: ${p.search_description.replace(/\s+/g, " ").trim()}` : ""}`;

/**
 * /llms.txt — llmstxt.org biçimi, Wagtail'den otomatik. Yalnız yayında ve indekslenebilir sayfalar;
 * temsili projeler (noindex) ve boş bölümler yazılmaz. Google için gerekli değil, zararsız bir ek.
 */
export async function GET() {
  const [site, pages] = await Promise.all([getSiteInfo(), listAllPages().catch(emptyOnError<IndexedPage>)]);
  const visible = indexable(pages);
  const sections = SECTIONS.flatMap(({ title, types }) => {
    const items = visible.filter((p) => types.includes(p.type)).map(line);
    return items.length ? ["", `## ${title}`, ...items] : [];
  });
  const legal = visible.filter((p) => p.type === "LegalPage").map(line);

  const body = joinLines([
    ...llmsHeader(site),
    ...sections,
    "",
    "## Optional",
    `- [Tüm içerik tek dosyada](${absoluteUrl("/llms-full.txt")}): yukarıdaki sayfaların tam metni (Markdown)`,
    `- [Ücretsiz ön analiz formu](${absoluteUrl("/teklif-al/")})`,
    `- [Hesaplama araçları](${absoluteUrl("/kentsel-donusum/#hesaplama")}): emsal ve daire kapasitesi, kat karşılığı payı, inşaat maliyeti, devlet destekleri`,
    ...legal,
  ]);
  return new Response(body, { headers: LLMS_HEADERS });
}
