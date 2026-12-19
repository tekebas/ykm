import "server-only";

import { leadsApi } from "@/lib/backend";

import type { LegalVersions } from "@/lib/types";

import type { ZoningInfo, ZoningProvider, ZoningQuery, ZoningResult } from "../types";

/** backend alan adı → arayüz alan adı */
const FIELD: Record<string, string> = {
  first_name: "firstName",
  last_name: "lastName",
  phone: "phone",
  email: "email",
  kvkk_notice_ack: "kvkkNoticeAck",
  kvkk_notice_hash: "kvkkNoticeAck",
};

/** backend `apps.zoning.istanbul.Zoning` alanları */
type Raw = {
  ada: string;
  parsel: string;
  ilce: string;
  tapu_mahalle: string | null;
  idari_mahalle: string | null;
  alan_m2: number | null;
  fonksiyon: string | null;
  emsal: number | null;
  taks: number | null;
  kat_adedi: number | null;
  hmax_m: number | null;
  insaat_nizami: string | null;
  on_bahce_m: number | null;
  yan_bahce_m: number | null;
  arka_bahce_m: number | null;
  plan_adi: string | null;
  plan_tarihi: string | null;
  nazim_fonksiyon: string | null;
  nazim_plan_adi: string | null;
  yogunluk: number | null;
  sit_alani: boolean;
  polygon: [number, number][][];
  center: [number, number] | null;
  kaynaklar: string[];
  belediye_durumu: "ok" | "bulunamadi" | "hata" | "desteklenmiyor";
};

type Response =
  | { status: "ok"; data: Raw }
  | { status: "not_found" }
  | { status: "multiple"; options: string[] }
  | { status: "error" };

const UNAVAILABLE = "İmar bilgisi şu anda alınamadı. Ada ve parselinizi bize iletin, imar durumunu sizin için çıkaralım.";

/**
 * Sayfada büyük harfli kayıtları okunur kılar ("KONUT ALANI" → "Konut alanı"). İBB kayıtlarının bir kısmı
 * Türkçe harfsiz (ASCII) yazılmış; onları küçültmek "ı/i" hatası doğurur, olduğu gibi bırakılır.
 */
function tidy(v: string | null): string | null {
  if (!v) return null;
  const letters = v.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü]/g, "");
  if (!letters || letters !== letters.toLocaleUpperCase("tr-TR") || !/[ÇĞİÖŞÜ]/.test(letters)) return v;
  const lower = v.toLocaleLowerCase("tr-TR");
  return lower.charAt(0).toLocaleUpperCase("tr-TR") + lower.slice(1);
}

function toInfo(r: Raw): ZoningInfo {
  const notes: string[] = [];
  const municipal = r.belediye_durumu === "ok";
  if (!municipal) {
    notes.push(
      "Bu parsel için ilçe belediyesinin uygulama imar planı verisi otomatik alınamadı; emsal, TAKS ve kat bilgisi eksik olabilir.",
    );
  }
  if (r.sit_alani) notes.push("Parsel sit alanı sınırları içinde: yapılaşma koruma kurulu kararlarına bağlıdır.");
  return {
    tapuNeighbourhood: tidy(r.tapu_mahalle),
    neighbourhood: tidy(r.idari_mahalle),
    plotAreaM2: r.alan_m2,
    landUse: tidy(r.fonksiyon),
    far: r.emsal,
    coverage: r.taks,
    maxFloors: r.kat_adedi,
    maxHeightM: r.hmax_m,
    buildingOrder: tidy(r.insaat_nizami),
    setbacksM: { front: r.on_bahce_m, side: r.yan_bahce_m, rear: r.arka_bahce_m },
    planName: tidy(r.plan_adi),
    planDate: r.plan_tarihi,
    masterPlanUse: tidy(r.nazim_fonksiyon),
    masterPlanName: tidy(r.nazim_plan_adi),
    densityPerHa: r.yogunluk,
    heritageSite: r.sit_alani,
    polygon: r.polygon ?? [],
    center: r.center ?? null,
    municipalData: municipal ? "ok" : "missing",
    notes,
    source: { name: r.kaynaklar.join(" ve ") || "İBB e-Plan", date: null },
  };
}

/** Next.js sunucusundan backend `POST /api/v1/zoning/istanbul/` (servis anahtarıyla). */
export const backendProvider: ZoningProvider = {
  name: "backend",
  ready: true,
  async lookup(query: ZoningQuery, ctx): Promise<ZoningResult> {
    let res: globalThis.Response;
    try {
      res = await leadsApi("zoning/istanbul/", {
        method: "POST",
        clientIp: ctx.clientIp,
        userAgent: ctx.userAgent,
        body: JSON.stringify({
          district: query.district,
          block: query.block,
          parcel: query.parcel,
          ...(query.tapuMahalle ? { tapu_mahalle: query.tapuMahalle } : {}),
          first_name: ctx.contact.firstName,
          last_name: ctx.contact.lastName,
          phone: ctx.contact.phone,
          email: ctx.contact.email,
          kvkk_notice_ack: ctx.contact.kvkkNoticeAck,
          kvkk_notice_hash: ctx.contact.kvkkNoticeHash,
          website: ctx.contact.website ?? "",
        }),
        signal: AbortSignal.timeout(45_000),
      });
    } catch {
      return { status: "unavailable", query, message: UNAVAILABLE };
    }
    if (res.status === 404) return { status: "not_found", query };
    if (res.status === 400) {
      const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      const errors: Record<string, string> = {};
      for (const [k, v] of Object.entries(body)) {
        const key = FIELD[k];
        if (key && !errors[key]) errors[key] = Array.isArray(v) ? String(v[0]) : String(v);
      }
      if (!Object.keys(errors).length) errors.form = "Bilgileri kontrol edip tekrar deneyin.";
      return { status: "invalid", query, errors };
    }
    if (res.status === 409) {
      const body = (await res.json().catch(() => ({}))) as { legal?: LegalVersions };
      if (body.legal) return { status: "legal_changed", query, legal: body.legal };
    }
    if (res.status === 429) {
      return { status: "unavailable", query, message: "Çok sayıda sorgu yapıldı. Lütfen biraz sonra tekrar deneyin." };
    }
    if (!res.ok) return { status: "unavailable", query, message: UNAVAILABLE };
    const data = (await res.json()) as Response;
    switch (data.status) {
      case "ok":
        return { status: "ok", query, info: toInfo(data.data) };
      case "not_found":
        return { status: "not_found", query };
      case "multiple":
        return { status: "multiple", query, options: data.options };
      default:
        return { status: "unavailable", query, message: UNAVAILABLE };
    }
  },
};
