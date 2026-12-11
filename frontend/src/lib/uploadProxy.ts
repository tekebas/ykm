import "server-only";

import { NextResponse, type NextRequest } from "next/server";

import { clientIpFrom, leadsApi } from "@/lib/backend";

// Eski önizleme talepleri YKM- ile başlar; yeni marka KNC- (Kanca)
const REF_RE = /^(KNC|YKM)-\d{4}-\d{5,}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const MAX_BODY = 2_000;

/** Belge yükleme çağrılarını DRF'ye iletir. Dosyanın kendisi buradan geçmez; tarayıcı imzalı POST ile S3'e yükler. */
export async function proxyUpload(req: NextRequest, ref: string, attachmentId?: string) {
  if (!REF_RE.test(ref) || (attachmentId !== undefined && !UUID_RE.test(attachmentId))) {
    return NextResponse.json({ detail: "Geçersiz istek." }, { status: 400 });
  }
  const raw = await req.text();
  if (raw.length > MAX_BODY) return NextResponse.json({ detail: "İstek çok büyük." }, { status: 413 });
  const path = attachmentId
    ? `quote-requests/${ref}/attachments/${attachmentId}/complete/`
    : `quote-requests/${ref}/attachments/presign/`;
  const res = await leadsApi(path, {
    method: "POST",
    body: raw,
    clientIp: clientIpFrom(req),
    userAgent: req.headers.get("user-agent") ?? "",
  });
  const json = await res.json().catch(() => ({ detail: "Sunucu hatası" }));
  return NextResponse.json(json, { status: res.status, headers: { "Cache-Control": "no-store" } });
}
