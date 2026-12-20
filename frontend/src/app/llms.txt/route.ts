import { LLMS_HEADERS } from "@/lib/llms";
import { buildLlmsIndex } from "@/lib/llms-index";

export const revalidate = 3600;

/** /llms.txt (Türkçe). Çevirileri: /en/llms.txt, /ar/llms.txt (app/[lang]/llms.txt). */
export async function GET() {
  return new Response(await buildLlmsIndex("tr"), { headers: LLMS_HEADERS });
}
