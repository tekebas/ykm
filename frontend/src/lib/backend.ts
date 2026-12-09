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

export function clientIpFrom(req: Request): string {
  // Barındırma ortamına göre doğrulanmalı: yalnız güvenilen proxy'nin eklediği ilk IP alınır.
  const xff = req.headers.get("x-forwarded-for") ?? "";
  return xff.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "";
}

export async function verifyTurnstile(token: string | undefined, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  // Anahtar yoksa yalnız canlı OLMAYAN ortamda atlanır; canlıda Turnstile zorunlu
  if (!secret) return process.env.SITE_ENV !== "production";
  if (!token) return false;
  const body = new URLSearchParams({ secret, response: token, remoteip: ip });
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
  const data = (await res.json().catch(() => ({}))) as { success?: boolean };
  return data.success === true;
}
