import { NextResponse, type NextRequest } from "next/server";

import { clientIpFrom, leadsApi } from "@/lib/backend";

/** Sayfa tarayıcıda açılınca istemciden gelir; link önizleme botları JS çalıştırmadığı için sayılmaz. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  if (!/^[A-Za-z0-9_-]{16,40}$/.test(key)) return new NextResponse(null, { status: 404 });
  const res = await leadsApi(`prequotes/${key}/viewed/`, { method: "POST", clientIp: clientIpFrom(req) });
  return new NextResponse(null, { status: res.status === 204 ? 204 : res.status });
}
