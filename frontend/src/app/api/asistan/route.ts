import { NextResponse } from "next/server";

import { allow } from "@/lib/assistant/rate-limit";
import { answerFromSite } from "@/lib/assistant/search";
import { assistantMode, errorMessage, streamAnswer } from "@/lib/assistant/server";
import { parseChat } from "@/lib/assistant/shared";
import { DEFAULT_LANG, isLang } from "@/i18n/config";
import { clientIpFrom } from "@/lib/backend";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const NO_STORE = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
const TEXT = { ...NO_STORE, "Content-Type": "text/plain; charset=utf-8" };

/** GET /api/asistan/ → { enabled, mode }: "search" ücretsiz site içi yanıtlar, "ai" Claude. */
export function GET() {
  const mode = assistantMode();
  return NextResponse.json({ enabled: Boolean(mode), mode }, { headers: { "Cache-Control": "public, max-age=300", "X-Robots-Tag": "noindex" } });
}

/**
 * POST /api/asistan/  { consent?, messages: [{role, content}, …] }  →  düz metin (Markdown alt kümesi).
 * "ai" modunda consent: true zorunlu (mesajlar yurt dışındaki yapay zekâ hizmetine gider, KVKK m.9).
 * "search" modunda hiçbir veri dışarı çıkmaz, yalnız son soru sitedeki yanıtlarla eşleştirilir.
 */
export async function POST(request: Request) {
  const mode = assistantMode();
  if (!mode) return NextResponse.json({ error: "Asistan kapalı." }, { status: 404, headers: NO_STORE });
  const body = await request.json().catch(() => null);
  const messages = parseChat(body);
  if (!messages) return NextResponse.json({ error: "Mesaj okunamadı ya da çok uzun." }, { status: 400, headers: NO_STORE });

  if (mode === "search") {
    const raw = (body as { lang?: unknown }).lang;
    const lang = typeof raw === "string" && isLang(raw) ? raw : DEFAULT_LANG;
    const answer = await answerFromSite(messages[messages.length - 1].content, lang);
    return new Response(answer, { headers: TEXT });
  }

  if ((body as { consent?: unknown }).consent !== true) {
    return NextResponse.json({ error: "Devam etmek için onay kutusunu işaretleyin." }, { status: 400, headers: NO_STORE });
  }
  const gate = allow(clientIpFrom(request));
  if (!gate.ok) {
    const error =
      gate.reason === "visitor"
        ? "Kısa sürede çok soru geldi. Biraz sonra tekrar deneyin ya da bizi arayın."
        : "Asistan bugün için yoğun. Sorunuzu ekibimize iletebilirsiniz.";
    return NextResponse.json({ error }, { status: 429, headers: NO_STORE });
  }

  try {
    const stream = await streamAnswer(messages, request.signal);
    return new Response(stream, { headers: TEXT });
  } catch (err) {
    const { status, message } = errorMessage(err);
    return NextResponse.json({ error: message }, { status, headers: NO_STORE });
  }
}
