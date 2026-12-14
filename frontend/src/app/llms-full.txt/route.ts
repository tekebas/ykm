import { emptyOnError, getSiteInfo, listAllPages, listLlmsFull, type IndexedPage, type LlmsFullPage } from "@/lib/cms";
import { absolutizeLinks, joinLines, llmsHeader, LLMS_HEADERS } from "@/lib/llms";
import { absoluteUrl } from "@/lib/site";

export const revalidate = 3600;

const date = (d: string | null) => (d ? d.slice(0, 10) : null);

/**
 * /llms-full.txt — indekslenebilir her sayfanın görünen metni tek dosyada (Wagtail'den otomatik).
 * Temsili projeler, noindex sayfalar ve editörün pasife aldığı bloklar backend'de zaten çıkarılır.
 * Her bölüm kaynak URL'si ve son güncelleme tarihiyle başlar: yapay zekâ yanıtında atıf yapılabilsin.
 */
export async function GET() {
  const [site, pages, index] = await Promise.all([
    getSiteInfo(),
    listLlmsFull().catch(emptyOnError<LlmsFullPage>),
    listAllPages().catch(emptyOnError<IndexedPage>),
  ]);
  const sections = pages.flatMap((p) => [
    "",
    "---",
    "",
    `# ${p.title}`,
    "",
    `Kaynak: ${absoluteUrl(p.path)}`,
    date(p.lastmod) ? `Son güncelleme: ${date(p.lastmod)}` : "",
    "",
    // Backend blok başlıklarını ## ve altından yazar; sayfa başlığı # olarak kalır
    p.markdown ? absolutizeLinks(p.markdown) : p.description,
  ]);
  return new Response(joinLines([...llmsHeader(site, index), ...sections]), { headers: LLMS_HEADERS });
}
