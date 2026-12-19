import "server-only";

const CMS = (process.env.CMS_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

/** Next.js sunucusundan DRF leads API'sine servis anahtarıyla istek. Tarayıcı backend'i hiç görmez. */
export async function leadsApi(path: string, init: RequestInit & { clientIp?: string; userAgent?: string } = {}) {
  const { clientIp, userAgent, headers, ...rest } = init;
  return fetch(`${CMS}/api/v1/${path}`, {
    ...rest,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Service ${process.env.LEADS_SERVICE_TOKEN ?? ""}`,
      ...(clientIp ? { "X-Client-IP": clientIp } : {}),
      ...(userAgent ? { "X-Client-UA": userAgent.slice(0, 200) } : {}),
      ...headers,
    },
  });
}

/**
 * Gerçek istemci IP'si (hız sınırı ve IP özeti için). X-Forwarded-For'un ilk değeri istemcinin kendisi
 * yazabildiği için güvenilmez; sağdan TRUSTED_PROXY_COUNT'uncu değer alınır (her güvenilen proxy bir IP
 * ekler). Örnek: yalnız Caddy/Nginx → 1; Cloudflare + Caddy → 2.
 */
export function clientIpFrom(req: Request): string {
  const hops = Math.max(1, Number(process.env.TRUSTED_PROXY_COUNT ?? "1") || 1);
  const xff = (req.headers.get("x-forwarded-for") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return xff[xff.length - hops] ?? xff[0] ?? req.headers.get("x-real-ip") ?? "";
}

export const TURNSTILE_ACTION = "quote_submit";
export const TURNSTILE_ZONING_ACTION = "imar_sorgu";

type SiteverifyResult = { success?: boolean; action?: string; hostname?: string; "error-codes"?: string[] };

/**
 * Cloudflare Turnstile sunucu doğrulaması. Belirteç tek kullanımlıktır ve 300 sn geçerlidir.
 * Canlıda ek olarak hostname ve action eşleşmesi aranır (başka siteden/formdan alınmış belirteç geçmez).
 * Cloudflare'e ulaşılamazsa kapalı başarısız olur (fail-closed); kullanıcı yeniden dener.
 */
export async function verifyTurnstile(
  token: string | undefined,
  ip: string,
  idempotencyKey?: string,
  action: string = TURNSTILE_ACTION,
): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  const production = process.env.SITE_ENV === "production";
  // Anahtar yoksa yalnız canlı OLMAYAN ortamda atlanır; canlıda Turnstile zorunlu
  if (!secret) return !production;
  if (!token || token.length > 2048) return false;
  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set("remoteip", ip);
  // Ağ hatasında aynı belirteçle güvenli yeniden deneme için (Cloudflare idempotency_key, UUID biçimi)
  if (idempotencyKey && /^[0-9a-f]{32}$/.test(idempotencyKey)) {
    const k = idempotencyKey;
    body.set("idempotency_key", `${k.slice(0, 8)}-${k.slice(8, 12)}-${k.slice(12, 16)}-${k.slice(16, 20)}-${k.slice(20)}`);
  }
  let data: SiteverifyResult;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    data = (await res.json()) as SiteverifyResult;
  } catch {
    return false;
  }
  if (data.success !== true) return false;
  if (data.action && data.action !== action) return false;
  if (production) {
    const expected = process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL).hostname : "";
    if (expected && data.hostname !== expected) return false;
  }
  return true;
}
