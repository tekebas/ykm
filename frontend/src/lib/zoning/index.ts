import "server-only";

import { backendProvider } from "./providers/backend";
import type { ZoningProvider, ZoningQuery } from "./types";

export * from "./types";

/** Yayında (site sahibi onayı 19.12.2026): indekslenir, menü ve iç sayfalardan bağlanır. */
export const ZONING_PUBLIC = true;

export const zoningProvider: ZoningProvider = backendProvider;

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const NUM = /^\d{1,6}$/;
const TAPU = /^[A-Za-zÇĞİÖŞÜÂÎÛçğıöşüâîû0-9 ().\-/]{1,80}$/;

/** İstek gövdesini doğrular; geçersizse null. */
export function parseZoningQuery(body: unknown): ZoningQuery | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const district = String(b.district ?? "");
  const tapuMahalle = b.tapuMahalle ? String(b.tapuMahalle).trim() : undefined;
  const block = String(b.block ?? "").trim();
  const parcel = String(b.parcel ?? "").trim();
  if (!SLUG.test(district) || (tapuMahalle && !TAPU.test(tapuMahalle)) || !NUM.test(block) || !NUM.test(parcel)) return null;
  return { province: "İstanbul", district, tapuMahalle, block, parcel };
}
