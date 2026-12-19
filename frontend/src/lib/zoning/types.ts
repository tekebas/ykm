import type { LegalVersions } from "@/lib/types";

/**
 * Ada / parsel imar durumu sorgulama: servis sözleşmesi (yalnız İstanbul).
 *
 * Veri backend'deki `apps.zoning` servisinden gelir (İBB e-Plan + ilçe belediyesi e-İmar; ayrıntı
 * `backend/apps/zoning/istanbul.py`). Sayfa `/kentsel-donusum/imar-durumu/` yayında (12/2026, site sahibi onayı):
 * ana menü, KD_SECTIONS, alt bilgi, ana sayfa (ZoningTeaser), ilçe rehberleri, sitemap ve llms.txt'den bağlı.
 */
export type ZoningQuery = {
  /** Yalnız İstanbul desteklenir */
  province: "İstanbul";
  /** İlçe slug'ı (locations API ile aynı), ör. "bahcelievler" */
  district: string;
  /** Tapu mahallesi: aynı ada/parsel ilçede birden çok tapu mahallesinde varsa seçilir */
  tapuMahalle?: string;
  /** Ada (block) no */
  block: string;
  /** Parsel no */
  parcel: string;
};

export type ZoningInfo = {
  /** Tapu mahallesi / idari mahalle */
  tapuNeighbourhood: string | null;
  neighbourhood: string | null;
  /** Parsel alanı (m², tapu) */
  plotAreaM2: number | null;
  /** Uygulama imar planındaki kullanım: konut, ticaret… */
  landUse: string | null;
  /** Emsal (KAKS) */
  far: number | null;
  /** TAKS */
  coverage: number | null;
  maxFloors: number | null;
  maxHeightM: number | null;
  /** İnşaat nizamı: ayrık, bitişik, ikiz, blok… */
  buildingOrder: string | null;
  setbacksM: { front: number | null; side: number | null; rear: number | null };
  planName: string | null;
  planDate: string | null;
  /** İBB 1/5000 nazım plan kararı ve brüt yoğunluk (kişi/ha) */
  masterPlanUse: string | null;
  masterPlanName: string | null;
  densityPerHa: number | null;
  heritageSite: boolean;
  /** Parsel sınırı (WGS84 [enlem, boylam] halkaları) ve merkezi; harita için */
  polygon: [number, number][][];
  center: [number, number] | null;
  /** İlçe belediyesi uygulama planı verisi alınabildi mi */
  municipalData: "ok" | "missing";
  notes: string[];
  /** Verinin kaynağı ve tarihi (ziyaretçiye gösterilir) */
  source: { name: string; date: string | null; url?: string };
};

/** Her sorguda zorunlu iletişim bilgisi ve KVKK aydınlatma onayı (sorgu panelde "İmar sorguları"na kaydedilir) */
export type ZoningContact = {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  kvkkNoticeAck: boolean;
  /** Kullanıcıya gösterilen aydınlatma metninin parmak izi */
  kvkkNoticeHash: string;
  website?: string;
};

export type ZoningResult =
  | { status: "ok"; query: ZoningQuery; info: ZoningInfo }
  | { status: "not_found"; query: ZoningQuery }
  /** Aynı ada/parsel birden çok tapu mahallesinde: ziyaretçi seçer */
  | { status: "multiple"; query: ZoningQuery; options: string[] }
  /** Kaynak servis yanıt vermedi ya da sağlayıcı bağlı değil */
  | { status: "unavailable"; query: ZoningQuery; message: string }
  /** İletişim alanlarında hata: alan → mesaj (firstName, lastName, phone, email, kvkkNoticeAck) */
  | { status: "invalid"; query: ZoningQuery; errors: Record<string, string> }
  /** Aydınlatma metni değişti: güncel sürümlerle yeniden onay istenir */
  | { status: "legal_changed"; query: ZoningQuery; legal: LegalVersions };

export interface ZoningProvider {
  readonly name: string;
  /** Veri seti bağlı mı? false ise arayüz "hazırlanıyor" durumunu gösterir. */
  readonly ready: boolean;
  lookup(query: ZoningQuery, ctx: { contact: ZoningContact; clientIp?: string; userAgent?: string }): Promise<ZoningResult>;
}
