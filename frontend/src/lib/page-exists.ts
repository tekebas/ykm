import { internalStaticPath, splitLang, STATIC_SEGMENTS } from "@/i18n/config";
import { KB_SLUGS } from "@/lib/kb/slugs.generated";

/**
 * Proxy için: bu adreste sayfa var mı? Olmayan adres gerçek 404 sayfasına (app/[lang]/sayfa-yok) yazılır.
 * Neden: sayfa içinde `notFound()` çağrılınca Next.js 404 kodunu doğru verir ama gövdeyi boş gönderir;
 * "Sayfa bulunamadı" yazısı yalnız tarayıcıda JavaScript ile çizilir ve botlar boş sayfa görür.
 */
const KB_BASE = "/kentsel-donusum/bilgi-bankasi/";
const INDEX_TTL = 5 * 60_000;
const TIMEOUT = 3_000;

const cms = () => (process.env.CMS_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

/** Kodda tanımlı (CMS dışı) sayfa: true/false; CMS'e sorulması gereken adreste null. */
export function codePageExists(path: string): boolean | null {
  const { lang, rest } = splitLang(path);
  const internal = internalStaticPath(rest) ?? rest;
  if (internal === "/" || internal.startsWith("/on-teklif/")) return true;
  if (STATIC_SEGMENTS.some((s) => s.tr === internal)) return true;
  if (!internal.startsWith(KB_BASE)) return null;
  const slug = internal.slice(KB_BASE.length).replace(/\/$/, "");
  return lang === "tr" ? slug in KB_SLUGS : Object.values(KB_SLUGS).some((s) => s[lang] === slug);
}

let known = new Set<string>();
let loadedAt = 0;
let loading: Promise<void> | null = null;

/** Yayındaki sayfaların listesi bellekte tutulur; var olan sayfalar CMS'e sorulmadan geçer. */
function refreshIndex(): Promise<void> {
  loading ??= fetch(`${cms()}/api/v1/pages/index/`, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT) })
    .then(async (res) => {
      if (res.ok) known = new Set(((await res.json()) as { path: string }[]).map((p) => p.path));
    })
    .catch(() => {})
    .finally(() => {
      loadedAt = Date.now(); // hata olursa da süre dolana kadar yeniden denenmez
      loading = null;
    });
  return loading;
}

/** Yalnız CMS kesin olarak "yok" derse false. CMS'e ulaşılamazsa true: karar sayfanın kendisine kalır. */
export async function pageExists(pathname: string): Promise<boolean> {
  const path = pathname.endsWith("/") ? pathname : `${pathname}/`;
  const code = codePageExists(path);
  if (code !== null) return code;

  if (Date.now() - loadedAt > INDEX_TTL) {
    const pending = refreshIndex();
    if (!known.size) await pending; // ilk istek bekler, sonrakiler eski listeyle devam eder
  }
  let decoded: string;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    return false; // bozuk %XX dizisi
  }
  if (known.has(decoded)) return true;

  // Listede yok: az önce yayınlanmış olabilir, sayfanın da kullandığı uçtan kesinleştir
  try {
    const res = await fetch(`${cms()}/api/v2/pages/find/?html_path=${encodeURIComponent(decoded)}`, {
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT),
    });
    return res.status !== 404;
  } catch {
    return true;
  }
}
