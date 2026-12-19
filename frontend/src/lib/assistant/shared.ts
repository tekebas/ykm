/** Asistanın tarayıcı ve sunucu ortak sınırları (lib/assistant). */
export type AssistantMode = "ai" | "search";

export type ChatMessage = { role: "user" | "assistant"; content: string };

export const LIMITS = {
  /** Ziyaretçi mesajı en çok bu kadar karakter */
  userChars: 1500,
  /** Bir konuşmada en çok bu kadar ziyaretçi mesajı; sonra ekibe yönlendirilir */
  userTurns: 12,
  /** Önceki asistan yanıtı en çok (istemciden geri gelen geçmiş) */
  assistantChars: 6000,
  maxOutputTokens: 4000,
} as const;

export const ASSISTANT_API = "/api/asistan/";

/** Gövdeyi doğrular: kullanıcıyla başlayıp kullanıcıyla biten, sırayla değişen roller; boyut sınırları. */
export function parseChat(body: unknown): ChatMessage[] | null {
  if (!body || typeof body !== "object") return null;
  const raw = (body as { messages?: unknown }).messages;
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > LIMITS.userTurns * 2 - 1) return null;
  const out: ChatMessage[] = [];
  for (const [i, m] of raw.entries()) {
    if (!m || typeof m !== "object") return null;
    const { role, content } = m as { role?: unknown; content?: unknown };
    const expected = i % 2 === 0 ? "user" : "assistant";
    if (role !== expected || typeof content !== "string") return null;
    const text = content.trim();
    if (!text || text.length > (role === "user" ? LIMITS.userChars : LIMITS.assistantChars)) return null;
    out.push({ role: expected, content: text });
  }
  return out[out.length - 1].role === "user" ? out : null;
}
