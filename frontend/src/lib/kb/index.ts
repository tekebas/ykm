import type { Lang } from "@/i18n/config";

import { ALL_ENTRIES, ALL_EXPERT_SOURCES, KB_TRANSLATIONS } from "./registry.generated";
import { KB_CATEGORIES, type ExpertNote, type ExpertSource, type KbCategory, type KbEntry } from "./types";

export * from "./types";

export const KB_BASE = "/kentsel-donusum/bilgi-bankasi";
export const kbPath = (slug: string) => `${KB_BASE}/${slug}/`;

/** Bilgi bankası ana sayfasının başlığı ve girişi (sayfa ve Markdown sürümü). */
export const KB_TITLE = "Kentsel Dönüşüm Bilgi Bankası";
export const KB_INTRO =
  "İstanbul'un hangi ilçesinde olursanız olun kentsel dönüşümle ilgili sorularınızın cevabı burada: süreç, süreler, maliyet, daire paylaşımı, kiracılar, sözleşme, kira yardımı ve krediler. Her cevabı 6306 sayılı Kanun'a ve Bakanlık kaynaklarına dayanarak yazdık; kaynakları maddenin sonunda bulursunuz.";

/** Taslaklar yalnız yerelde ve KB_SHOW_DRAFTS=1 iken görünür; canlıda yalnız editörün yayına aldıkları. */
const SHOW_DRAFTS = process.env.KB_SHOW_DRAFTS === "1" && process.env.NODE_ENV !== "production";
const visible = (r: { status: string }) => r.status === "yayinda" || SHOW_DRAFTS;

const catIndex = (c: KbCategory) => KB_CATEGORIES.findIndex((k) => k.key === c);

/**
 * Bir dildeki maddeler. Çeviride `slug` Türkçe slug olarak kalır (site içi yollar Türkçe yazılır ve
 * sayfada dile çevrilir); adresteki slug `local_slug`. Çevirisi olmayan madde o dilde listelenmez.
 */
export type LocalKbEntry = KbEntry & { local_slug: string };

export function kbEntries(lang: Lang = "tr"): LocalKbEntry[] {
  const base = ALL_ENTRIES.filter((e) => visible(e.review));
  const list =
    lang === "tr"
      ? base.map((e) => ({ ...e, lang: "tr" as const, local_slug: e.slug }))
      : base.flatMap((e) => {
          const t = KB_TRANSLATIONS[lang]?.[e.slug];
          if (!t) return [];
          return [
            {
              ...e,
              ...t,
              slug: e.slug,
              local_slug: t.slug,
              source_slug: e.slug,
              lang,
              tags: t.tags ?? e.tags,
              legal_basis: t.legal_basis ?? e.legal_basis,
              sources: e.sources.map((s, i) => ({ ...s, ...(t.sources?.[i] ?? {}) })),
            },
          ];
        });
  return list.sort(
    (a, b) => catIndex(a.category) - catIndex(b.category) || (a.order ?? 50) - (b.order ?? 50) || a.title.localeCompare(b.title, lang),
  );
}

/** Maddenin çevirileri: [{ lang, slug }] */
export function kbTranslationsOf(trSlug: string): { lang: "en" | "ar"; slug: string }[] {
  return (["en", "ar"] as const).flatMap((lang) => {
    const t = KB_TRANSLATIONS[lang]?.[trSlug];
    return t ? [{ lang, slug: t.slug }] : [];
  });
}

/** Öne çıkarılan sorular (alt bilgi, ana sayfa, ilçe rehberleri): insanların en çok aradığı sırayla. */
const FEATURED = [
  "kentsel-donusum-ne-kadar-surer",
  "kentsel-donusumde-para-oder-miyim",
  "kentsel-donusumde-kac-metrekare-daire-alirim",
  "kentsel-donusumde-kiracinin-haklari",
  "kentsel-donusumu-istemeyen-malik-olursa",
  "istanbulda-kentsel-donusum-icin-nereye-basvurulur",
  "kentsel-donusum-kira-yardimi-ne-kadar",
  "kentsel-donusumde-devlet-destegi-ne-kadar",
  "kentsel-donusumde-muteahhit-nasil-secilir",
  "muteahhit-sozlesmesinde-dikkat-edilecekler",
];

/** Devlet destekleri sayfasında gösterilen sorular. */
export const SUPPORT_QUESTIONS = [
  "kentsel-donusumde-devlet-destegi-ne-kadar",
  "kentsel-donusum-kira-yardimi-ne-kadar",
  "kira-yardimini-kimler-alabilir",
  "kira-yardimi-basvurusu-nasil-yapilir",
  "kentsel-donusumde-tasinma-yardimi-ne-kadar",
  "kira-yardimi-mi-faiz-destegi-mi",
];

export function kbFeatured(limit = FEATURED.length, lang: Lang = "tr"): LocalKbEntry[] {
  const all = kbEntries(lang);
  return FEATURED.map((s) => all.find((e) => e.slug === s)).filter((e): e is LocalKbEntry => Boolean(e)).slice(0, limit);
}

/** Verilen sırayla, yalnız yayındaki maddeler. */
export function kbBySlugs(slugs: string[], lang: Lang = "tr"): LocalKbEntry[] {
  const all = kbEntries(lang);
  return slugs.map((s) => all.find((e) => e.slug === s)).filter((e): e is LocalKbEntry => Boolean(e));
}

/** Kategori sırasıyla gruplanmış tüm maddeler (SSS dizini, site içi bağlantılar). */
export function kbByCategory(lang: Lang = "tr"): { key: KbCategory; label: string; entries: KbEntry[] }[] {
  const all = kbEntries(lang);
  return KB_CATEGORIES.map((c) => ({ key: c.key, label: c.label, entries: all.filter((e) => e.category === c.key) })).filter((g) => g.entries.length);
}

/**
 * İlgili maddeler: metninde bağlantı verilenler önce, sonra ortak etiket ve aynı kategori.
 * Site içi bağlantı ağı her maddeden en yakın konulara gider.
 */
export function kbRelated(e: KbEntry, limit = 4, lang: Lang = "tr"): KbEntry[] {
  const text = JSON.stringify(e.body) + JSON.stringify(e.faq);
  const tags = new Set(e.tags.map((t) => t.toLocaleLowerCase("tr")));
  return kbEntries(lang)
    .filter((x) => x.slug !== e.slug)
    .map((x, i) => ({
      x,
      i,
      score:
        (text.includes(`${KB_BASE}/${x.slug}/`) ? 6 : 0) +
        x.tags.filter((t) => tags.has(t.toLocaleLowerCase("tr"))).length * 2 +
        (x.category === e.category ? 1 : 0),
    }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, limit)
    .map((r) => r.x);
}

/** Adresteki slug ile madde (çeviride o dilin slug'ı). */
export const kbEntry = (slug: string, lang: Lang = "tr") => kbEntries(lang).find((e) => e.local_slug === slug) ?? null;

export const categoryLabel = (c: KbCategory) => KB_CATEGORIES.find((k) => k.key === c)?.label ?? c;

export type ExpertNoteWithSource = ExpertNote & { source: Pick<ExpertSource, "key" | "name" | "title" | "platform" | "profile_url"> };

/** Bir maddeye bağlanmış, editörün onayladığı uzman anlatımı özetleri. */
export function expertNotesFor(slug: string): ExpertNoteWithSource[] {
  return ALL_EXPERT_SOURCES.flatMap((s) =>
    s.items
      .filter((it) => visible(it.review) && it.related_entries.includes(slug))
      .map((it) => ({ ...it, source: { key: s.key, name: s.name, title: s.title, platform: s.platform, profile_url: s.profile_url } })),
  );
}

/** Düz metin (arama dizini, llms.txt): `**` ve bağlantı sözdizimi temizlenir. */
export const plain = (s: string) => s.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");

export function entryText(e: KbEntry): string {
  const parts: string[] = [e.summary];
  for (const b of e.body) {
    if (b.type === "p" || b.type === "h" || b.type === "note") parts.push(b.text);
    else if (b.type === "list") parts.push(...b.items);
    else parts.push(b.head.join(" "), ...b.rows.map((r) => r.join(" ")));
  }
  for (const f of e.faq) parts.push(f.q, f.a);
  return plain(parts.join(" "));
}

/** llms-full.txt için Markdown gövde. */
export function entryMarkdown(e: KbEntry, t: (s: string) => string = (s) => s): string {
  const out: string[] = [e.summary, ""];
  for (const b of e.body) {
    if (b.type === "p") out.push(b.text, "");
    else if (b.type === "h") out.push(`### ${b.text}`, "");
    else if (b.type === "note") out.push(`> ${b.text}`, "");
    else if (b.type === "list") out.push(...b.items.map((it, i) => (b.ordered ? `${i + 1}. ${it}` : `- ${it}`)), "");
    else out.push(`| ${b.head.join(" | ")} |`, `| ${b.head.map(() => "---").join(" | ")} |`, ...b.rows.map((r) => `| ${r.join(" | ")} |`), "");
  }
  if (e.faq.length) out.push(`### ${t("Sık sorulan sorular")}`, "", ...e.faq.flatMap((f) => [`**${f.q}**`, f.a, ""]));
  out.push(`${t("Kaynaklar:")} ` + e.sources.map((s) => `[${s.title}](${s.url})`).join("; "));
  return out.join("\n");
}
