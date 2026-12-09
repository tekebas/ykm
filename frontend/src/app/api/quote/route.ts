import { NextResponse, type NextRequest } from "next/server";

import { clientIpFrom, leadsApi, verifyTurnstile } from "@/lib/backend";

const MAX_BODY = 20_000;

export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (raw.length > MAX_BODY) return NextResponse.json({ detail: "İstek çok büyük." }, { status: 413 });

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ detail: "Geçersiz istek." }, { status: 400 });
  }
  const ip = clientIpFrom(req);
  const { turnstileToken, idempotencyKey, ...data } = body as {
    turnstileToken?: string;
    idempotencyKey?: string;
  } & Record<string, unknown>;

  if (!(await verifyTurnstile(turnstileToken, ip, String(idempotencyKey ?? "")))) {
    return NextResponse.json(
      { detail: "Güvenlik doğrulaması başarısız oldu, lütfen tekrar deneyin.", code: "turnstile" },
      { status: 400 },
    );
  }

  const res = await leadsApi("quote-requests/", {
    method: "POST",
    body: JSON.stringify(data),
    headers: { "Idempotency-Key": String(idempotencyKey ?? "") },
    clientIp: ip,
    userAgent: req.headers.get("user-agent") ?? "",
  });
  const json = await res.json().catch(() => ({ detail: "Sunucu hatası" }));
  return NextResponse.json(json, { status: res.status, headers: { "Cache-Control": "no-store" } });
}
