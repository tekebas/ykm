/**
 * Ana sayfadaki kısa formdan imar sorgusu sayfasına geçiş. Ada/parsel URL'ye yazılmaz (indeks hijyeni,
 * sunucu günlüklerinde birikmez); sekme oturumunda bir kez okunur ve silinir.
 */
const KEY = "imar:sorgu";

export type ZoningHandoff = { district: string; block: string; parcel: string };

export function writeZoningHandoff(q: ZoningHandoff) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...q, at: Date.now() }));
  } catch {}
}

export function readZoningHandoff(): ZoningHandoff | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as ZoningHandoff & { at: number };
    if (Date.now() - v.at > 10 * 60_000) return null;
    if (!/^[a-z0-9-]{2,80}$/.test(v.district) || !/^\d{1,6}$/.test(v.block) || !/^\d{1,6}$/.test(v.parcel)) return null;
    return { district: v.district, block: v.block, parcel: v.parcel };
  } catch {
    return null;
  }
}

const CONTACT_KEY = "imar:iletisim";

export type ContactHandoff = { fullName: string; phone: string; email: string };

/** İmar sorgusunda yazılan iletişim bilgisi: ön analiz formu aynı oturumda yeniden sormaz. URL'ye yazılmaz. */
export function writeContactHandoff(c: ContactHandoff) {
  try {
    sessionStorage.setItem(CONTACT_KEY, JSON.stringify({ ...c, at: Date.now() }));
  } catch {
    /* gizli sekme: yok say */
  }
}

export function readContactHandoff(): ContactHandoff | null {
  try {
    const raw = sessionStorage.getItem(CONTACT_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<ContactHandoff> & { at?: number };
    if (!v.at || Date.now() - v.at > 60 * 60 * 1000) return null;
    const ok = (x: unknown, max: number) => typeof x === "string" && x.length <= max;
    if (!ok(v.fullName, 81) || !ok(v.phone, 30) || !ok(v.email, 254)) return null;
    return { fullName: v.fullName!, phone: v.phone!, email: v.email! };
  } catch {
    return null;
  }
}
