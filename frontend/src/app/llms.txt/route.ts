import { getSiteInfo, listAllPages } from "@/lib/cms";
import { absoluteUrl } from "@/lib/site";

export const revalidate = 3600;

/** /llms.txt — llmstxt.org biçimi. Düşük öncelikli, zararsız bir ek; içerik CMS'ten otomatik üretilir. */
export async function GET() {
  const [site, pages] = await Promise.all([getSiteInfo(), listAllPages().catch(() => [])]);
  const o = site.organization;
  const line = (p: (typeof pages)[number]) =>
    p.noindex ? null : `- [${p.title}](${absoluteUrl(p.path)})${p.search_description ? `: ${p.search_description}` : ""}`;
  const by = (types: string[]) => pages.filter((p) => types.includes(p.type)).map(line).filter(Boolean);

  const body = [
    `# ${o.brand_name}`,
    "",
    `> ${o.short_description || "İstanbul'da kentsel dönüşüm ve inşaat hizmetleri."}`,
    "",
    site.serves_all_istanbul
      ? "Hizmet bölgesi: İstanbul'un tüm ilçeleri."
      : site.served_districts.length
      ? `Hizmet bölgeleri: ${site.served_districts.map((d) => d.name).join(", ")} (İstanbul).`
      : "",
    o.phone ? `İletişim: ${o.phone}${o.email ? `, ${o.email}` : ""}.` : "",
    "",
    "## Kurumsal ve süreç",
    ...by(["HomePage", "FlexPage"]),
    "",
    "## İlçe rehberleri",
    ...by(["DistrictIndexPage", "DistrictGuidePage", "NeighbourhoodGuidePage"]),
    "",
    "## Projeler",
    ...by(["ProjectIndexPage", "ProjectPage"]),
    "",
    "## Optional",
    `- [Ücretsiz ön analiz formu](${absoluteUrl("/teklif-al/")})`,
    "",
  ]
    .filter((l, i, arr) => !(l === "" && arr[i - 1] === ""))
    .join("\n");

  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
