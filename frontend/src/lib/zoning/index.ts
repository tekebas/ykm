import type { ZoningProvider, ZoningQuery, ZoningResult } from "./types";

export * from "./types";

/** Yer tutucu sağlayıcı: veri dosyası gelene kadar her sorguya "hazırlanıyor" yanıtı verir. */
const mockProvider: ZoningProvider = {
  name: "mock",
  ready: false,
  async lookup(query: ZoningQuery): Promise<ZoningResult> {
    return {
      status: "unavailable",
      query,
      message: "İmar durumu sorgulama hazırlanıyor. Ada ve parselinizi bize iletin, imar durumunu sizin için çıkaralım.",
    };
  },
};

// TODO(imar-verisi): gerçek sağlayıcı bağlanınca bu satır değişir (bkz. types.ts).
export const zoningProvider: ZoningProvider = mockProvider;

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const NUM = /^\d{1,6}$/;

/** İstek gövdesini doğrular; geçersizse null. */
export function parseZoningQuery(body: unknown): ZoningQuery | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const district = String(b.district ?? "");
  const neighbourhood = b.neighbourhood ? String(b.neighbourhood) : undefined;
  const block = String(b.block ?? "").trim();
  const parcel = String(b.parcel ?? "").trim();
  if (!SLUG.test(district) || (neighbourhood && !SLUG.test(neighbourhood)) || !NUM.test(block) || !NUM.test(parcel)) return null;
  return { province: "İstanbul", district, neighbourhood, block, parcel };
}
