import { NextResponse, type NextRequest } from "next/server";

import { clientIpFrom, leadsApi } from "@/lib/backend";

const KEY_RE = /^[A-Za-z0-9_-]{16,40}$/;

export async function POST(req: NextRequest, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!KEY_RE.test(key)) return NextResponse.json({ detail: "Bulunamadı" }, { status: 404 });
  const raw = await req.text();
  if (raw.length > 4000) return NextResponse.json({ detail: "İstek çok büyük." }, { status: 413 });
  let body: { accepted?: unknown; note?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ detail: "Geçersiz istek." }, { status: 400 });
  }
  const res = await leadsApi(`prequotes/${key}/respond/`, {
    method: "POST",
    body: JSON.stringify({ accepted: body.accepted === true, note: String(body.note ?? "").slice(0, 1000) }),
    clientIp: clientIpFrom(req),
  });
  const json = await res.json().catch(() => ({ detail: "Sunucu hatası" }));
  return NextResponse.json(json, { status: res.status, headers: { "Cache-Control": "no-store" } });
}
