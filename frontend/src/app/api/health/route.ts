/** Konteyner/yük dengeleyici sağlık kontrolü. CMS'e gitmez: CMS kapalıyken de site önbellekten sunulabilir. */
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
}
