import "server-only";

import { backendProvider } from "./providers/backend";
import type { ZoningContact, ZoningProvider, ZoningQuery } from "./types";

export * from "./types";

/** Yayında (site sahibi onayı 19.12.2026): indekslenir, menü ve iç sayfalardan bağlanır. */
export const ZONING_PUBLIC = true;

export const zoningProvider: ZoningProvider = backendProvider;

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const NUM = /^\d{1,6}$/;
const TAPU = /^[A-Za-zÇĞİÖŞÜÂÎÛçğıöşüâîû0-9 ().\-/]{1,80}$/;

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
const HASH = /^[0-9a-f]{64}$/;

/** İletişim bilgisi biçim denetimi (asıl doğrulama backend'de; burada yalnız açık bozuk istek elenir). */
export function parseZoningContact(body: unknown): ZoningContact | null {
  if (!body || typeof body !== "object") return null;
  const c = (body as Record<string, unknown>).contact as Record<string, unknown> | undefined;
  if (!c || typeof c !== "object") return null;
  const str = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
  const contact: ZoningContact = {
    firstName: str(c.firstName, 40),
    lastName: str(c.lastName, 40),
    phone: str(c.phone, 30),
    email: str(c.email, 254),
    kvkkNoticeAck: c.kvkkNoticeAck === true,
    kvkkNoticeHash: str(c.kvkkNoticeHash, 64),
    website: str(c.website, 200),
  };
  if (contact.email && !EMAIL.test(contact.email)) return null;
  if (contact.kvkkNoticeHash && !HASH.test(contact.kvkkNoticeHash)) return null;
  return contact;
}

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
