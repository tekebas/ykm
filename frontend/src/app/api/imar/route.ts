import { NextResponse } from "next/server";

import { clientIpFrom } from "@/lib/backend";
import { parseZoningQuery, zoningProvider } from "@/lib/zoning";

export const maxDuration = 60;

/**
 * POST /api/imar/  { district, block, parcel, tapuMahalle? }  →  ZoningResult
 * Yalnız İstanbul; veri backend `apps.zoning` servisinden gelir (lib/zoning).
 * POST: ada/parsel URL'ye yazılmaz (indeks hijyeni, günlüklerde parametre birikmez).
 */
export async function POST(request: Request) {
  const query = parseZoningQuery(await request.json().catch(() => null));
  if (!query) return NextResponse.json({ error: "Geçersiz ilçe, ada veya parsel." }, { status: 400 });
  const result = await zoningProvider.lookup(query, { clientIp: clientIpFrom(request) });
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
