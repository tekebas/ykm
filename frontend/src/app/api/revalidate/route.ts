import { revalidatePath, revalidateTag } from "next/cache";
import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

/** Wagtail yayın sinyali (Huey görevi) buraya POST eder. */
export async function POST(req: NextRequest) {
  const secret = process.env.FRONTEND_REVALIDATE_SECRET ?? "";
  const given = req.headers.get("x-revalidate-secret") ?? "";
  if (!secret || given.length !== secret.length || !timingSafeEqual(Buffer.from(given), Buffer.from(secret))) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const { paths = [], tags = [] } = (await req.json().catch(() => ({}))) as { paths?: string[]; tags?: string[] };
  for (const t of [...tags, "sitemap", "site"]) revalidateTag(t, "max");
  for (const p of paths) {
    revalidateTag(`path:${p}`, "max");
    revalidatePath(p);
  }
  return NextResponse.json({ ok: true, paths, tags });
}
