/**
 * Kentsel dönüşüm bilgi deposu şeması. İçerik dosyaları: frontend/content/kentsel-donusum/
 * Şemanın anlatımı ve ham metni bu biçime çevirme kuralları: .claude/skills/kentsel-donusum-ingest/SKILL.md
 * Doğrulama + kayıt dosyası üretimi: `npm run kb` (scripts/kb-build.mjs)
 */
export const KB_CATEGORIES = [
  { key: "surec", label: "Süreç adımları" },
  { key: "riskli-yapi", label: "Riskli yapı tespiti" },
  { key: "hak-sahipleri", label: "Hak sahipleri" },
  { key: "paylasim", label: "Paylaşım ve maliyet" },
  { key: "sozlesme", label: "Sözleşme" },
  { key: "tahliye", label: "Tahliye ve yıkım" },
  { key: "kira-yardimi", label: "Kira yardımı" },
  { key: "kredi-destek", label: "Kredi ve destekler" },
] as const;
export type KbCategory = (typeof KB_CATEGORIES)[number]["key"];

/** Metin alanlarında yalnız `**kalın**` ve `[bağlantı](/yol/ veya https://…)` kullanılabilir. */
export type KbBlock =
  | { type: "p"; text: string }
  | { type: "h"; text: string }
  | { type: "list"; items: string[]; ordered?: boolean }
  | { type: "table"; head: string[]; rows: string[][] }
  | { type: "note"; text: string };

export type KbSource = {
  title: string;
  url: string;
  publisher?: string;
  /** YYYY-AA-GG */
  date?: string;
  /** resmi: mevzuat/Bakanlık · haber: basın · uzman: avukat/uzman anlatımı */
  kind: "resmi" | "haber" | "uzman";
};

/** Editör kontrolü: yalnız `yayinda` olan içerik sitede görünür; `taslak` derlemeye girmez. */
export type KbReview = { status: "taslak" | "yayinda"; checked_on?: string; checked_by?: string; note?: string };

export type KbEntry = {
  slug: string;
  title: string;
  category: KbCategory;
  /** Kategori içi sıra (küçük önce) */
  order?: number;
  /** Doğrudan cevap: 1-3 cümle (GEO: yapay zekâ motorları bu paragrafı alıntılar) */
  summary: string;
  updated: string;
  tags: string[];
  legal_basis?: string[];
  body: KbBlock[];
  faq: { q: string; a: string }[];
  sources: KbSource[];
  review: KbReview;
  /** Çeviride: maddenin Türkçe slug'ı (hreflang, site içi bağlantılar); Türkçede yok */
  source_slug?: string;
  /** Maddenin dili (çeviride en/ar) */
  lang?: "tr" | "en" | "ar";
};

/**
 * Bilgi bankası çevirisi: content/kentsel-donusum/i18n/<dil>/<türkçe-slug>.json. Metin alanları çevrilir;
 * tarih, kategori, kaynak adresi ve editör onayı Türkçe maddeden gelir (onaylı metnin çevirisi).
 */
export type KbTranslation = {
  slug: string;
  title: string;
  summary: string;
  tags?: string[];
  legal_basis?: string[];
  body: KbBlock[];
  faq: { q: string; a: string }[];
  /** Kaynak başlıklarının çevirisi (aynı sıra); adres ve tür Türkçe maddeden */
  sources?: { title: string; publisher?: string }[];
};

/** Dış kaynaktan (ör. bir avukatın Instagram anlatımı) derlenen tek paylaşımın özeti. Metin kopyalanmaz, özetlenir. */
export type ExpertNote = {
  id: string;
  url: string;
  date?: string;
  format?: "reel" | "post" | "carousel" | "story" | "other";
  topic: string;
  category: KbCategory;
  /** Kendi cümlelerimizle 1-3 cümlelik özet */
  summary: string;
  key_points: string[];
  /** Bu notun destekleyeceği bilgi bankası maddeleri (slug) */
  related_entries: string[];
  review: KbReview;
};

export type ExpertSource = {
  key: string;
  name: string;
  title: string;
  platform: string;
  profile_url: string;
  collected_on: string | null;
  collection_note?: string;
  items: ExpertNote[];
};
