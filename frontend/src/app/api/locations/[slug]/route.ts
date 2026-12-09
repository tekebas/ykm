import { NextResponse } from "next/server";

const CMS = (process.env.CMS_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

/** Seçilen ilçenin mahalleleri (sihirbaz ilçe seçilince çeker). */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{2,80}$/.test(slug)) return NextResponse.json([], { status: 400 });
  const res = await fetch(`${CMS}/api/v1/locations/districts/${slug}/neighbourhoods/`, {
    next: { revalidate: 86400, tags: ["locations"] },
  });
  if (!res.ok) return NextResponse.json([], { status: res.status });
  return NextResponse.json(await res.json(), {
    headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800" },
  });
}
