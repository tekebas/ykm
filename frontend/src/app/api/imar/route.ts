import { NextResponse } from "next/server";

import { clientIpFrom, TURNSTILE_ZONING_ACTION, verifyTurnstile } from "@/lib/backend";
import { parseZoningContact, parseZoningQuery, zoningProvider } from "@/lib/zoning";

export const maxDuration = 60;

/**
 * POST /api/imar/  { district, block, parcel, tapuMahalle?, contact }  →  ZoningResult
 * Her sorguda ad, soyad, telefon, e-posta ve KVKK aydınlatma onayı zorunlu; backend sorguyu kaydeder.
 * Yalnız İstanbul; veri backend `apps.zoning` servisinden gelir (lib/zoning).
 * POST: ada/parsel URL'ye yazılmaz (indeks hijyeni, günlüklerde parametre birikmez).
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const query = parseZoningQuery(body);
  const contact = parseZoningContact(body);
  if (!query || !contact) return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  const ip = clientIpFrom(request);
  // Bot koruması (Cloudflare Turnstile): belirteç yoksa ya da geçersizse sorgu yapılmaz ve kaydedilmez
  const token = typeof (body as { turnstileToken?: unknown }).turnstileToken === "string" ? (body as { turnstileToken: string }).turnstileToken : undefined;
  if (!(await verifyTurnstile(token, ip, undefined, TURNSTILE_ZONING_ACTION))) {
    return NextResponse.json(
      { status: "invalid", query, errors: { form: "Güvenlik doğrulaması başarısız oldu, lütfen tekrar deneyin." }, code: "turnstile" },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
  const result = await zoningProvider.lookup(query, {
    contact,
    clientIp: ip,
    userAgent: request.headers.get("user-agent") ?? "",
  });
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
