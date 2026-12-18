import { NextResponse } from "next/server";

import { parseZoningQuery, zoningProvider } from "@/lib/zoning";

/**
 * POST /api/imar/  { district, neighbourhood?, block, parcel }  →  ZoningResult
 * Yalnız İstanbul. Veri seti bağlanana kadar `status: "unavailable"` döner (lib/zoning).
 * POST: ada/parsel URL'ye yazılmaz (indeks hijyeni, günlüklerde parametre birikmez).
 */
export async function POST(request: Request) {
  const query = parseZoningQuery(await request.json().catch(() => null));
  if (!query) return NextResponse.json({ error: "Geçersiz ilçe, ada veya parsel." }, { status: 400 });
  const result = await zoningProvider.lookup(query);
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
