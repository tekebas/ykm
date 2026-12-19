import "server-only";

/**
 * Bellek içi hız sınırı (frontend tek kapsayıcı). Ziyaretçi başına 10 dakikada 15, günde 60 yanıt;
 * sunucu genelinde günlük ASSISTANT_DAILY_LIMIT (maliyet sigortası). Kapsayıcı yeniden başlarsa sayaç sıfırlanır.
 */
const WINDOW = 10 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;
const PER_WINDOW = 15;
const PER_DAY = 60;
const GLOBAL_DAY = Number(process.env.ASSISTANT_DAILY_LIMIT ?? "1500") || 1500;

const hits = new Map<string, number[]>();
let global = { day: 0, count: 0 };

export function allow(ip: string): { ok: true } | { ok: false; reason: "visitor" | "global" } {
  const now = Date.now();
  const today = Math.floor(now / DAY);
  if (global.day !== today) global = { day: today, count: 0 };
  if (global.count >= GLOBAL_DAY) return { ok: false, reason: "global" };

  const key = ip || "bilinmiyor";
  const list = (hits.get(key) ?? []).filter((t) => now - t < DAY);
  if (list.length >= PER_DAY || list.filter((t) => now - t < WINDOW).length >= PER_WINDOW) {
    hits.set(key, list);
    return { ok: false, reason: "visitor" };
  }
  list.push(now);
  hits.set(key, list);
  global.count += 1;
  // Bellek temizliği: eski ziyaretçileri ara ara at
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] > DAY) hits.delete(k);
  return { ok: true };
}
