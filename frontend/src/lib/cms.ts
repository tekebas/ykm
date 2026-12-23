import "server-only";

import { unstable_rethrow } from "next/navigation";
import { connection } from "next/server";

import { DEFAULT_LANG, type Lang } from "@/i18n/config";

import type { AnyPage, LegalVersions, SiteInfo } from "./types";

const IS_BUILD = process.env.NEXT_PHASE === "phase-production-build";
/**
 * Derleme anında CMS'e başka adresten ulaşılabilir (Docker derlemesi iç ağı görmez; sunucuda
 * CMS_BUILD_API_URL=http://127.0.0.1:8201 + build network host). Böylece sayfalar derlemede statik/ISR
 * üretilir ve her istekte yeniden render edilmez (mobilde açılış hızı).
 */
const CMS = ((IS_BUILD && process.env.CMS_BUILD_API_URL) || process.env.CMS_API_URL || "http://localhost:8000").replace(/\/$/, "");
const DEFAULT_REVALIDATE = 3600; // yayın sinyali gelmese bile 1 saatte bir tazelenir

type FetchOpts = { tags?: string[]; revalidate?: number };

/**
 * CMS'e ağ düzeyinde ulaşılamadı (DNS/bağlantı). `next build` sırasında bu olursa (ör. Docker imajı CMS
 * ayakta değilken derleniyor) sayfa boş/yedek veriyle önceden üretilip önbelleğe yazılmasın diye rota
 * dinamiğe çevrilir (`connection()`): sayfa ilk istekte CMS'ten üretilir, veri önbelleği yine etiketlerle
 * çalışır. Çalışma anında hata olduğu gibi fırlar.
 */
async function cmsRequest(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (err) {
    if (IS_BUILD) await connection();
    throw err;
  }
}

/** Liste çağrıları için `.catch(emptyOnError)`: çalışma anında boş liste, derlemede dinamik işareti geçer. */
export function emptyOnError<T>(err: unknown): T[] {
  unstable_rethrow(err);
  return [];
}

async function cmsFetch<T>(path: string, { tags = [], revalidate = DEFAULT_REVALIDATE }: FetchOpts = {}) {
  const res = await cmsRequest(`${CMS}${path}`, {
    headers: { Accept: "application/json" },
    next: { revalidate, tags: ["cms", ...tags] },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`CMS ${res.status} ${path}`);
  return (await res.json()) as T;
}

/** Wagtail `find` ucu: path → sayfa detayı (tüm api_fields dahil). */
export async function getPageByPath(path: string): Promise<AnyPage | null> {
  const normalized = path.endsWith("/") ? path : `${path}/`;
  const tags = ["cms", `path:${normalized}`];
  // `find` detay ucuna yönlendirir; Location'daki host, iç ağ adresiyle uyuşmayabilir
  // (Docker/K8s). Bu yüzden yönlendirmeyi elle izleyip yalnız yolunu kullanırız.
  const res = await cmsRequest(`${CMS}/api/v2/pages/find/?html_path=${encodeURIComponent(normalized)}`, {
    redirect: "manual",
    next: { revalidate: DEFAULT_REVALIDATE, tags },
  });
  if (res.status === 404) return null;
  const location = res.headers.get("location");
  if (res.status >= 300 && res.status < 400 && location) {
    const u = new URL(location, CMS);
    return cmsFetch<AnyPage>(`${u.pathname}${u.search}`, { tags: tags.slice(1) });
  }
  if (!res.ok) throw new Error(`CMS ${res.status} find ${normalized}`);
  return (await res.json()) as AnyPage;
}

type ListResponse<T> = { meta: { total_count: number }; items: T[] };

export type PageListItem = {
  id: number;
  title: string;
  meta: { type: string; html_url: string | null; slug: string; last_published_at?: string | null };
  noindex?: boolean;
  [k: string]: unknown;
};

/** Wagtail v2 listesi. `locale` verilmezse yalnız Türkçe sayfalar (çeviriler ayrı ağaçtadır). */
export async function listPages(params: Record<string, string>, tags: string[] = [], lang: Lang = DEFAULT_LANG) {
  const qs = new URLSearchParams({ limit: "100", locale: lang, ...params });
  return cmsFetch<ListResponse<PageListItem>>(`/api/v2/pages/?${qs}`, { tags });
}

export type IndexedPage = {
  id: number;
  title: string;
  type: string;
  path: string;
  noindex: boolean;
  search_description: string;
  lastmod: string | null;
  /** Image sitemap için içerik görselleri (site köküne göre yol); yalnız projelerde dolu */
  images?: string[];
  /** Video sitemap ve llms.txt için proje tanıtım filmi; filmi olmayan sayfada null */
  video?: { url: string; thumbnail: string; description: string; published: string | null } | null;
  /** Sayfanın dili (tr/en/ar) ve çevirileri birbirine bağlayan anahtar (hreflang) */
  locale?: Lang;
  translation_key?: string;
  /** Yalnız proje sayfalarında: llms.txt künyesi */
  project?: { district: string | null; status: string | null; unit_count: number | null; plan_count: number } | null;
};

/** Tüm dillerdeki yayındaki sayfalar (sitemap, hreflang, generateStaticParams) — tek çağrı. */
export async function listAllPagesAnyLang(): Promise<IndexedPage[]> {
  return (await cmsFetch<IndexedPage[]>("/api/v1/pages/index/", { tags: ["sitemap"] })) ?? [];
}

/** Bir dildeki yayındaki sayfalar (varsayılan Türkçe). */
export async function listAllPages(lang: Lang = DEFAULT_LANG): Promise<IndexedPage[]> {
  return (await listAllPagesAnyLang()).filter((p) => (p.locale ?? DEFAULT_LANG) === lang);
}

export type LlmsFullPage = {
  title: string;
  type: string;
  path: string;
  description: string;
  lastmod: string | null;
  markdown: string;
};

/** /llms-full.txt: indekslenebilir sayfaların görünen içeriği (temsili projeler ve noindex hariç). */
export async function listLlmsFull(lang: Lang = DEFAULT_LANG): Promise<LlmsFullPage[]> {
  return (await cmsFetch<LlmsFullPage[]>(`/api/v1/pages/llms-full/?locale=${lang}`, { tags: ["sitemap"] })) ?? [];
}

/** Kurum bilgisi + hizmet ilçeleri; `lang` ilçe rehberi yollarını o dildeki rehbere çevirir. */
export async function getSiteInfo(lang: Lang = DEFAULT_LANG): Promise<SiteInfo> {
  const fallback: SiteInfo = {
    organization: {
      legal_name: "Kanca İnşaat",
      brand_name: "Kanca İnşaat",
      short_description: "",
      phone: "",
      whatsapp: "",
      email: "",
      address: { street_address: "", district: "", city: "İstanbul", postal_code: "", country: "TR" },
      geo: null,
      founding_year: null,
      opening_hours: "",
      same_as: [],
    },
    served_districts: [],
  };
  try {
    return (await cmsFetch<SiteInfo>(`/api/v1/site/?locale=${lang}`, { tags: ["site"], revalidate: 600 })) ?? fallback;
  } catch (err) {
    unstable_rethrow(err); // derlemede "dinamik render" işareti yutulmasın
    return fallback; // CMS kısa süre erişilemezse site yine render edilir
  }
}

/**
 * Yayındaki aydınlatma / açık rıza metni sürümleri. Hukuki metin sayfası yayınlanınca
 * `type:LegalPage` etiketiyle yenilenir; sihirbaz bu parmak izlerini gönderir.
 */
export async function getLegalVersions(): Promise<LegalVersions> {
  try {
    return (
      (await cmsFetch<LegalVersions>("/api/v1/legal/current/", { tags: ["type:LegalPage"], revalidate: 300 })) ?? {
        aydinlatma: null,
        acik_riza_pazarlama: null,
      }
    );
  } catch (err) {
    unstable_rethrow(err);
    return { aydinlatma: null, acik_riza_pazarlama: null };
  }
}

/** Wagtail html_url (backend hostu içerir) → Next.js yolu. */
export function toPath(htmlUrl: string | null | undefined): string | null {
  if (!htmlUrl) return null;
  try {
    return new URL(htmlUrl).pathname;
  } catch {
    return htmlUrl.startsWith("/") ? htmlUrl : null;
  }
}

export const pageType = (p: { meta: { type: string } }) => p.meta.type.replace(/^pages\./, "");

/** Breadcrumb için atalar (dil kökü hariç), kökten yaprağa sıralı. */
export async function getAncestors(pageId: number, lang: Lang = DEFAULT_LANG) {
  const res = await listPages({ ancestor_of: String(pageId), fields: "_,title,html_url" }, [`page:${pageId}`], lang).catch(() => null);
  return (res?.items ?? [])
    .map((p) => ({ name: p.title, path: toPath(p.meta.html_url) ?? "/" }))
    .filter((p) => p.path !== "/" && !/^\/(en|ar)\/$/.test(p.path));
}
