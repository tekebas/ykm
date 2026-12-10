import { NextResponse, type NextRequest } from "next/server";

import { clientIpFrom, leadsApi } from "@/lib/backend";

export async function GET(req: NextRequest, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!/^[A-Za-z0-9_-]{16,40}$/.test(key)) return new NextResponse("Bulunamadı", { status: 404 });
  const res = await leadsApi(`prequotes/${key}/pdf/`, { clientIp: clientIpFrom(req) });
  if (!res.ok) return new NextResponse("Teklif bulunamadı", { status: res.status });
  return new NextResponse(res.body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": res.headers.get("Content-Disposition") ?? "inline",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
