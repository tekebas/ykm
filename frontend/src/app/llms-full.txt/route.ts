import { LLMS_HEADERS } from "@/lib/llms";
import { buildLlmsFull } from "@/lib/llms-full";

export const revalidate = 3600;

/**
 * /llms-full.txt — indekslenebilir her sayfanın görünen metni tek dosyada (lib/llms-full).
 * Aynı metin sitedeki yapay zekâ asistanının da bilgi kaynağıdır.
 */
export async function GET() {
  return new Response(await buildLlmsFull(), { headers: LLMS_HEADERS });
}
