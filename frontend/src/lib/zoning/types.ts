/**
 * Ada / parsel imar durumu sorgulama: SERVİS SÖZLEŞMESİ (backlog).
 *
 * TODO(imar-verisi): Önceki projeden gelecek dosya ile yalnız İSTANBUL ili imar bilgileri bağlanacak.
 *   1. Dosya geldiğinde `providers/` altına yeni bir sağlayıcı yazın (ZoningProvider'ı uygular).
 *   2. `index.ts` içindeki `provider` satırını değiştirin; arayüz, API rotası ve sayfa aynı kalır.
 *   3. `/kentsel-donusum/imar-durumu/` sayfasındaki `noindex` ve "hazırlanıyor" bandını kaldırın,
 *      sayfayı KD_SECTIONS, sitemap ve llms.txt'ye ekleyin.
 * Ayrıntı: CLAUDE.md > Bekleyen entegrasyonlar.
 */
export type ZoningQuery = {
  /** Yalnız İstanbul desteklenir */
  province: "İstanbul";
  /** İlçe slug'ı (locations API ile aynı), ör. "bahcelievler" */
  district: string;
  /** Mahalle slug'ı (isteğe bağlı; aynı ada numarası farklı mahallelerde olabilir) */
  neighbourhood?: string;
  /** Ada (block) no */
  block: string;
  /** Parsel no */
  parcel: string;
};

export type ZoningInfo = {
  /** Emsal (KAKS) */
  far: number | null;
  /** TAKS */
  coverage: number | null;
  /** İzin verilen kat adedi veya yükseklik */
  maxFloors: number | null;
  maxHeightM: number | null;
  /** Kullanım: konut, ticaret+konut… */
  landUse: string | null;
  /** Parsel alanı (m²) */
  plotAreaM2: number | null;
  /** Plan adı / onay tarihi */
  planName: string | null;
  planDate: string | null;
  notes: string[];
  /** Verinin kaynağı ve tarihi (ziyaretçiye gösterilir) */
  source: { name: string; date: string | null; url?: string };
};

export type ZoningResult =
  | { status: "ok"; query: ZoningQuery; info: ZoningInfo }
  | { status: "not_found"; query: ZoningQuery }
  /** Veri seti henüz bağlanmadı (mock sağlayıcı) */
  | { status: "unavailable"; query: ZoningQuery; message: string };

export interface ZoningProvider {
  readonly name: string;
  /** Veri seti bağlı mı? false ise arayüz "hazırlanıyor" durumunu gösterir. */
  readonly ready: boolean;
  lookup(query: ZoningQuery): Promise<ZoningResult>;
}
