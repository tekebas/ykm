// Bilgi deposu: içerik dosyalarını doğrular ve src/lib/kb/registry.generated.ts dosyasını üretir.
//   npm run kb            doğrula + kayıt dosyasını yaz
//   npm run kb -- --check yalnız doğrula; kayıt dosyası güncel değilse hata ver (CI / hook)
// Next standalone çıktısı çalışma anında dosya okuyamadığı için içerik derlemeye import ile girer.
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "content/kentsel-donusum");
const out = path.join(root, "src/lib/kb/registry.generated.ts");
const check = process.argv.includes("--check");
const CATEGORIES = ["surec", "riskli-yapi", "hak-sahipleri", "paylasim", "sozlesme", "tahliye", "kira-yardimi", "kredi-destek"];
const errors = [];
const err = (file, msg) => errors.push(`${file}: ${msg}`);
const isDate = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
const isUrl = (s) => typeof s === "string" && /^https?:\/\//.test(s);
const load = (file) => JSON.parse(readFileSync(file, "utf8"));
const list = (sub) => (existsSync(path.join(dir, sub)) ? readdirSync(path.join(dir, sub)).filter((f) => f.endsWith(".json")).sort() : []);

function review(file, r) {
  if (!r || !["taslak", "yayinda"].includes(r.status)) err(file, "review.status 'taslak' veya 'yayinda' olmalı");
  else if (r.status === "yayinda" && (!isDate(r.checked_on) || !r.checked_by)) err(file, "yayındaki içerikte review.checked_on (YYYY-AA-GG) ve review.checked_by zorunlu");
}

const entries = list("bilgi-bankasi");
const slugs = new Set();
for (const f of entries) {
  const file = `bilgi-bankasi/${f}`;
  let e;
  try {
    e = load(path.join(dir, file));
  } catch (x) {
    err(file, `JSON okunamadı: ${x.message}`);
    continue;
  }
  if (e.slug !== f.replace(/\.json$/, "")) err(file, "slug dosya adıyla aynı olmalı");
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.slug ?? "")) err(file, "slug küçük harf, rakam ve tire olmalı (Türkçe karakter yok)");
  slugs.add(e.slug);
  if (!e.title) err(file, "title boş");
  if (!CATEGORIES.includes(e.category)) err(file, `category geçersiz: ${e.category}`);
  if (!e.summary || e.summary.length < 60) err(file, "summary en az 60 karakterlik doğrudan cevap olmalı");
  if (!isDate(e.updated)) err(file, "updated YYYY-AA-GG olmalı");
  if (!Array.isArray(e.body) || !e.body.length) err(file, "body boş");
  for (const b of e.body ?? []) {
    if (!["p", "h", "list", "table", "note"].includes(b.type)) err(file, `bilinmeyen blok: ${b.type}`);
    if (b.type === "table" && b.rows.some((r) => r.length !== b.head.length)) err(file, "tablo satırı başlıkla aynı sütun sayısında olmalı");
  }
  if (!Array.isArray(e.faq)) err(file, "faq dizi olmalı (boş olabilir)");
  if (!Array.isArray(e.sources) || !e.sources.length) err(file, "en az bir kaynak zorunlu");
  for (const s of e.sources ?? []) {
    if (!s.title || !isUrl(s.url)) err(file, `kaynak başlığı/URL eksik: ${s.title ?? s.url}`);
    if (!["resmi", "haber", "uzman"].includes(s.kind)) err(file, `kaynak türü geçersiz: ${s.kind}`);
  }
  review(file, e.review);
}

const sources = list("kaynaklar");
for (const f of sources) {
  const file = `kaynaklar/${f}`;
  let s;
  try {
    s = load(path.join(dir, file));
  } catch (x) {
    err(file, `JSON okunamadı: ${x.message}`);
    continue;
  }
  if (!s.key || !s.name || !isUrl(s.profile_url)) err(file, "key, name ve profile_url zorunlu");
  const ids = new Set();
  for (const it of s.items ?? []) {
    const where = `${file}#${it.id}`;
    if (!it.id || ids.has(it.id)) err(where, "id boş veya yinelenen");
    ids.add(it.id);
    if (!isUrl(it.url)) err(where, "url zorunlu (paylaşımın bağlantısı)");
    if (!CATEGORIES.includes(it.category)) err(where, `category geçersiz: ${it.category}`);
    if (!it.summary) err(where, "summary boş");
    for (const r of it.related_entries ?? []) if (!slugs.has(r)) err(where, `related_entries bilinmeyen madde: ${r}`);
    review(where, it.review);
  }
}

// Çeviriler (12/2026): content/kentsel-donusum/i18n/<dil>/<türkçe-slug>.json — Türkçe maddenin metin alanlarının
// karşılığı + o dildeki slug. Blok/SSS sayısı ve blok türleri Türkçe maddeyle aynı olmalı (yapı kaynağı izler).
const LANGS = ["en", "ar"];
const translations = {};
for (const lang of LANGS) {
  translations[lang] = [];
  const own = new Set();
  for (const f of list(`i18n/${lang}`)) {
    const file = `i18n/${lang}/${f}`;
    let t;
    try {
      t = load(path.join(dir, file));
    } catch (x) {
      err(file, `JSON okunamadı: ${x.message}`);
      continue;
    }
    const trSlug = f.replace(/\.json$/, "");
    if (!slugs.has(trSlug)) err(file, `Türkçe madde yok: ${trSlug}`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(t.slug ?? "")) err(file, "slug küçük harf, rakam ve tire olmalı");
    if (own.has(t.slug)) err(file, `slug bu dilde yineleniyor: ${t.slug}`);
    own.add(t.slug);
    if (!t.title || !t.summary) err(file, "title ve summary zorunlu");
    const src = slugs.has(trSlug) ? load(path.join(dir, `bilgi-bankasi/${trSlug}.json`)) : null;
    if (src) {
      if ((t.body ?? []).length !== src.body.length) err(file, `body blok sayısı Türkçeyle aynı olmalı (${src.body.length})`);
      (t.body ?? []).forEach((b, i) => {
        const o = src.body[i];
        if (!o || b.type !== o.type) err(file, `body[${i}] türü Türkçeyle aynı olmalı (${o?.type})`);
        else if (b.type === "list" && b.items.length !== o.items.length) err(file, `body[${i}] madde sayısı farklı`);
        else if (b.type === "table" && (b.head.length !== o.head.length || b.rows.length !== o.rows.length)) err(file, `body[${i}] tablo boyutu farklı`);
      });
      if ((t.faq ?? []).length !== src.faq.length) err(file, `faq sayısı Türkçeyle aynı olmalı (${src.faq.length})`);
      if (t.sources && t.sources.length !== src.sources.length) err(file, "sources sayısı Türkçeyle aynı olmalı");
    }
    translations[lang].push({ f, trSlug, slug: t.slug });
  }
}

if (errors.length) {
  console.error(`Bilgi deposu doğrulaması BAŞARISIZ (${errors.length}):\n- ${errors.join("\n- ")}`);
  process.exit(1);
}

const ident = (f, p) => `${p}_${f.replace(/\.json$/, "").replace(/[^a-z0-9]/g, "_")}`;
const lines = [
  "// OTOMATİK ÜRETİLİR: elle düzenlemeyin. `npm run kb` (scripts/kb-build.mjs)",
  'import type { ExpertSource, KbEntry } from "./types";',
  "",
  ...entries.map((f) => `import ${ident(f, "e")} from "../../../content/kentsel-donusum/bilgi-bankasi/${f}";`),
  ...sources.map((f) => `import ${ident(f, "s")} from "../../../content/kentsel-donusum/kaynaklar/${f}";`),
  ...LANGS.flatMap((l) => translations[l].map((t) => `import ${ident(t.f, `t_${l}`)} from "../../../content/kentsel-donusum/i18n/${l}/${t.f}";`)),
  "",
  `export const ALL_ENTRIES = [${entries.map((f) => ident(f, "e")).join(", ")}] as unknown as KbEntry[];`,
  `export const ALL_EXPERT_SOURCES = [${sources.map((f) => ident(f, "s")).join(", ")}] as unknown as ExpertSource[];`,
  "/** Çeviriler: dil → Türkçe slug → çeviri */",
  "export const KB_TRANSLATIONS = {",
  ...LANGS.map((l) => `  ${l}: { ${translations[l].map((t) => `${JSON.stringify(t.trSlug)}: ${ident(t.f, `t_${l}`)}`).join(", ")} },`),
  "} as unknown as Record<\"en\" | \"ar\", Record<string, KbTranslation>>;",
  "",
];
lines[1] = 'import type { ExpertSource, KbEntry, KbTranslation } from "./types";';
// Bilgi bankası slug eşleşmeleri ayrı ve küçük dosyada: istemci bileşenleri de adres çevirisinde kullanır
const slugMap = {};
for (const l of LANGS) for (const t of translations[l]) (slugMap[t.trSlug] ??= {})[l] = t.slug;
const slugText = [
  "// OTOMATİK ÜRETİLİR: elle düzenlemeyin. `npm run kb` (scripts/kb-build.mjs)",
  "/** Bilgi bankası: Türkçe slug → çeviri slug'ları */",
  `export const KB_SLUGS: Record<string, { en?: string; ar?: string }> = ${JSON.stringify(slugMap, null, 2)};`,
  "",
].join("\n");
const slugOut = path.join(root, "src/lib/kb/slugs.generated.ts");
const text = lines.join("\n");
if (check) {
  if (!existsSync(out) || readFileSync(out, "utf8") !== text || !existsSync(slugOut) || readFileSync(slugOut, "utf8") !== slugText) {
    console.error("registry.generated.ts güncel değil: `npm run kb` çalıştırın.");
    process.exit(1);
  }
  console.log(`Bilgi deposu geçerli: ${entries.length} madde, ${sources.length} kaynak dosyası.`);
} else {
  writeFileSync(out, text);
  writeFileSync(slugOut, slugText);
  console.log(`Bilgi deposu: ${entries.length} madde (${LANGS.map((l) => `${l} ${translations[l].length}`).join(", ")}), ${sources.length} kaynak dosyası → src/lib/kb/registry.generated.ts`);
}
