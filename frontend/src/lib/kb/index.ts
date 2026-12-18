import { ALL_ENTRIES, ALL_EXPERT_SOURCES } from "./registry.generated";
import { KB_CATEGORIES, type ExpertNote, type ExpertSource, type KbCategory, type KbEntry } from "./types";

export * from "./types";

export const KB_BASE = "/kentsel-donusum/bilgi-bankasi";
export const kbPath = (slug: string) => `${KB_BASE}/${slug}/`;

/** Taslaklar yalnız yerelde ve KB_SHOW_DRAFTS=1 iken görünür; canlıda yalnız editörün yayına aldıkları. */
const SHOW_DRAFTS = process.env.KB_SHOW_DRAFTS === "1" && process.env.NODE_ENV !== "production";
const visible = (r: { status: string }) => r.status === "yayinda" || SHOW_DRAFTS;

const catIndex = (c: KbCategory) => KB_CATEGORIES.findIndex((k) => k.key === c);

export function kbEntries(): KbEntry[] {
  return ALL_ENTRIES.filter((e) => visible(e.review)).sort(
    (a, b) => catIndex(a.category) - catIndex(b.category) || (a.order ?? 50) - (b.order ?? 50) || a.title.localeCompare(b.title, "tr"),
  );
}

/** Öne çıkarılan sorular (alt bilgi, ana sayfa, ilçe rehberleri): insanların en çok aradığı sırayla. */
const FEATURED = [
  "kentsel-donusum-ne-kadar-surer",
  "kentsel-donusumde-para-oder-miyim",
  "kentsel-donusumde-kac-metrekare-daire-alirim",
  "kentsel-donusumde-kiracinin-haklari",
  "kentsel-donusumu-istemeyen-malik-olursa",
  "istanbulda-kentsel-donusum-icin-nereye-basvurulur",
  "kira-yardimi",
  "muteahhit-sozlesmesinde-dikkat-edilecekler",
];

export function kbFeatured(limit = FEATURED.length): KbEntry[] {
  const all = kbEntries();
  return FEATURED.map((s) => all.find((e) => e.slug === s)).filter((e): e is KbEntry => Boolean(e)).slice(0, limit);
}

export const kbEntry = (slug: string) => kbEntries().find((e) => e.slug === slug) ?? null;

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
export function entryMarkdown(e: KbEntry): string {
  const out: string[] = [e.summary, ""];
  for (const b of e.body) {
    if (b.type === "p") out.push(b.text, "");
    else if (b.type === "h") out.push(`### ${b.text}`, "");
    else if (b.type === "note") out.push(`> ${b.text}`, "");
    else if (b.type === "list") out.push(...b.items.map((it, i) => (b.ordered ? `${i + 1}. ${it}` : `- ${it}`)), "");
    else out.push(`| ${b.head.join(" | ")} |`, `| ${b.head.map(() => "---").join(" | ")} |`, ...b.rows.map((r) => `| ${r.join(" | ")} |`), "");
  }
  if (e.faq.length) out.push("### Sık sorulan sorular", "", ...e.faq.flatMap((f) => [`**${f.q}**`, f.a, ""]));
  out.push("Kaynaklar: " + e.sources.map((s) => `[${s.title}](${s.url})`).join("; "));
  return out.join("\n");
}
