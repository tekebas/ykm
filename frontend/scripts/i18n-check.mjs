#!/usr/bin/env node
/**
 * Arayüz sözlüklerinin (src/i18n/messages/{en,ar}.ts) eksiklerini listeler.
 *
 * Anahtarlar Türkçe metnin kendisidir. Toplanan anahtarlar:
 *  1. `t("…")` / `T("…")` çağrılarının düz metin argümanları,
 *  2. t() çağıran ya da etiket tablosu tutan dosyalardaki doğal dil metinleri (nesne değerleri, dizi
 *     öğeleri, sabitler; sınıf adı, yol, kimlik gibi metinler elenir). Bunlar `t(STATUS[x])` gibi dolaylı
 *     çevrilen etiketlerdir,
 *  3. İstanbul ilçe adları (backend seed_districts.py) ve backend'in arayüze dönen hata metinleri.
 *
 * Kullanım: `npm run i18n:check` (eksik varsa çıkış kodu 1), `--write-missing DOSYA` eksikleri JSON yazar,
 * `--unused` sözlükte olup kodda bulunmayan anahtarları da gösterir.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "src");
const BACKEND = path.resolve(ROOT, "..", "backend");
const args = process.argv.slice(2);

// Yalnız Türkçe kalan bölümler (ön teklif yanıt sayfası, yapay zekâ modunun sistem metni, sözlüklerin kendisi)
const SKIP = [/i18n\/messages\//, /components\/prequote\//, /app\/\[lang\]\/on-teklif\//, /lib\/assistant\/server\.ts$/, /proxy\.ts$/];
// Doğrudan t() çağırmayan ama etiketleri başka dosyada t() ile çevrilen modüller
const LABEL_MODULES = [/lib\/geo\.ts$/, /lib\/brands\.ts$/, /lib\/site\.ts$/, /lib\/support-loan\.ts$/, /lib\/kb\/[^/]+\.ts$/, /wizard\/options\.ts$/, /zoning\/handoff\.ts$/];
// Bu adlı özelliklerin değerleri metin değildir
const NON_TEXT_PROPS = new Set(["className", "href", "path", "slug", "key", "id", "url", "icon", "type", "kind", "variant", "src", "rel", "target", "as", "name_en", "hreflang", "lang", "dir", "method", "mode", "cache", "action", "event", "category", "status", "value", "theme", "size", "appearance", "sizes", "fetchPriority", "loading", "decoding", "autoComplete", "inputMode", "role", "tone", "@type", "@id", "@context", "addressCountry", "contentType", "encodingFormat", "inLanguage", "uploadDate"]);

function walk(dir, out = []) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p, out);
    else if (/\.tsx?$/.test(f) && !/\.d\.ts$/.test(f)) out.push(p);
  }
  return out;
}

const SCHEMA_TYPES = new Set(["Article", "Answer", "Question", "City", "Country", "Place", "Service", "Organization", "WebSite", "WebPage", "Person", "Offer", "Thing", "Residence", "Product", "Event", "Review", "Rating", "Turkish", "English", "Arabic", "AdministrativeArea", "GeneralContractor", "GeoCoordinates", "ContactPoint", "CreativeWork", "ImageObject", "ItemList", "FAQPage", "BreadcrumbList", "ApartmentComplex", "DistrictGuidePage"]);
const CLASSY = /^[a-z0-9:[\]/\-.%#_()!&>*=,'"+]+$/;
function looksLikeText(s) {
  const v = s.trim();
  if (v.length < 2 || !/\p{L}/u.test(v)) return false;
  if (/^(\/|https?:|mailto:|tel:|#|@|\.|data:|[a-z]+:\/\/)/.test(v)) return false;
  if (/^[a-z0-9_.\-/]+$/.test(v)) return false; // kimlik, yol, dosya adı
  if (/^[A-Z0-9_]+$/.test(v)) return false; // SABİT
  if (/^[\w-]+\/[\w.+-]+$/.test(v)) return false; // mime
  const hasTr = /[çğıöşüÇĞİÖŞÜâîû]/.test(v);
  const hasUpper = /\p{Lu}/u.test(v);
  if (!hasTr && !hasUpper && v.split(/\s+/).every((w) => CLASSY.test(w))) return false; // Tailwind sınıfları
  if (/^\{[^}]+\}$/.test(v)) return false;
  if (/^[A-Z][a-z]+(?:[A-Z][a-z]+)+$/.test(v) || /^[a-z]+[A-Z]\w*$/.test(v)) return false; // BreadcrumbList, currentColor
  if (SCHEMA_TYPES.has(v)) return false;
  if (/^[a-z]{2}(-[A-Z]{2})?$/.test(v) || /charset=|^type:|^&copy;/.test(v)) return false; // yerel ayar, MIME, önbellek etiketi
  if (/[\u0600-\u06FF]/.test(v)) return false; // zaten Arapça
  if (!hasTr && /\b(the|and|of|for|to|you|your|is|are|what|how|with|can)\b/i.test(v)) return false; // zaten İngilizce
  if (!hasTr && !hasUpper && /^[a-z0-9]+(\s+[a-z0-9-]+){2,}$/.test(v)) return false; // arama anahtar kelimeleri
  return hasTr || hasUpper || /\s/.test(v);
}

const literal = new Set();
const indirect = new Set();

function propName(node) {
  const n = node.name;
  if (!n) return "";
  if (ts.isIdentifier(n) || ts.isStringLiteral(n)) return n.text;
  return "";
}

function inValuePosition(node) {
  const p = node.parent;
  if (!p) return false;
  if (ts.isPropertyAssignment(p) && p.initializer === node) return !NON_TEXT_PROPS.has(propName(p));
  if (ts.isArrayLiteralExpression(p)) return true;
  if (ts.isVariableDeclaration(p) && p.initializer === node) return true;
  if (ts.isReturnStatement(p)) return true;
  if (ts.isConditionalExpression(p) && p.condition !== node) return inValuePosition(p) || isTArg(p);
  if (ts.isBinaryExpression(p) && p.right === node && ["??", "||"].includes(p.operatorToken.getText())) return true;
  if (ts.isAsExpression(p) || ts.isSatisfiesExpression?.(p) || ts.isParenthesizedExpression(p)) return inValuePosition(p);
  if (ts.isParameter(p) && p.initializer === node) return true;
  return false;
}

function isTCall(n) {
  if (!ts.isCallExpression(n)) return false;
  // t("…"), T("…") ve i18n.t("…") gibi nesne üzerinden çağrılar
  const callee = ts.isPropertyAccessExpression(n.expression) ? n.expression.name : n.expression;
  return ts.isIdentifier(callee) && (callee.text === "t" || callee.text === "T");
}
function isTArg(node) {
  const p = node.parent;
  return p && isTCall(p) && p.arguments[0] === node;
}

for (const file of walk(SRC)) {
  const rel = path.relative(ROOT, file).replaceAll(path.sep, "/");
  if (SKIP.some((r) => r.test(rel))) continue;
  const code = fs.readFileSync(file, "utf8");
  const sf = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const collectIndirect = /\bt\(|\bT\(|\.t\(/.test(code) || LABEL_MODULES.some((r) => r.test(rel));
  (function visit(n) {
    if (isTCall(n) && n.arguments.length) {
      const a = n.arguments[0];
      if (ts.isStringLiteral(a) || ts.isNoSubstitutionTemplateLiteral(a)) literal.add(a.text);
    } else if (collectIndirect && (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) && !isTArg(n)) {
      if (!ts.isImportDeclaration(n.parent) && !ts.isExportDeclaration(n.parent) && !ts.isLiteralTypeNode(n.parent) && inValuePosition(n) && looksLikeText(n.text)) {
        indirect.add(n.text);
      }
    }
    ts.forEachChild(n, visit);
  })(sf);
}

// İlçe adları
const seed = fs.readFileSync(path.join(BACKEND, "apps/locations/management/commands/seed_districts.py"), "utf8");
const districts = [...seed.slice(seed.indexOf("ISTANBUL_DISTRICTS"), seed.indexOf("]", seed.indexOf("ISTANBUL_DISTRICTS"))).matchAll(/"([^"]+)"/g)].map((m) => m[1]);
districts.forEach((d) => indirect.add(d));

// Backend'in arayüze dönen metinleri: `# i18n` işaretli satırlardaki (ya da işaretin altındaki satırdaki) çift tırnaklı metinler
for (const rel of ["apps/leads", "apps/zoning", "apps/locations"]) {
  const dir = path.join(BACKEND, rel);
  if (!fs.existsSync(dir)) continue;
  const files = [];
  (function w(d) {
    for (const f of fs.readdirSync(d)) {
      const p = path.join(d, f);
      if (fs.statSync(p).isDirectory()) { if (!/migrations|tests|__pycache__/.test(f)) w(p); } else if (f.endsWith(".py")) files.push(p);
    }
  })(dir);
  for (const f of files) {
    const lines = fs.readFileSync(f, "utf8").split("\n");
    for (const [i, line] of lines.entries()) {
      // "# i18n" satır sonunda o satırı, tek başına bir satırda bir sonraki satırı işaretler
      const marked = /#\s*i18n\b/.test(line) && !/^\s*#/.test(line);
      const prevMarked = i > 0 && /^\s*#\s*i18n\b/.test(lines[i - 1]);
      if (!marked && !prevMarked) continue;
      for (const m of line.replace(/"[^"]*"\s*:/g, "").matchAll(/"((?:[^"\\]|\\.)+)"/g)) indirect.add(m[1].replace(/\\"/g, '"'));
    }
  }
}

const all = new Set([...literal, ...indirect]);

async function loadMessages(lang) {
  const file = path.join(SRC, "i18n/messages", `${lang}.ts`);
  const out = ts.transpileModule(fs.readFileSync(file, "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText.replace(/^import .*$/gm, "");
  const url = "data:text/javascript;base64," + Buffer.from(out).toString("base64");
  return (await import(url)).default;
}

let missingTotal = 0;
const missingOut = {};
for (const lang of ["en", "ar"]) {
  const dict = await loadMessages(lang);
  const missing = [...all].filter((k) => !(k in dict)).sort((a, b) => a.localeCompare(b, "tr"));
  // Değişken uyumu: {n} gibi yer tutucular çeviride de olmalı
  const badVars = Object.entries(dict).filter(([k, v]) => {
    // {n#one:…|other:…} çoğul biçimi de {n} sayılır
    const names = (t) => [...new Set([...String(t).matchAll(/\{(\w+)(?:#[^{}]*)?\}/g)].map((m) => m[1]))].sort().join();
    const a = names(k);
    const b = names(v);
    return a !== b;
  });
  missingOut[lang] = missing;
  missingTotal += missing.length + badVars.length;
  console.log(`${lang}: ${Object.keys(dict).length} çeviri, ${all.size} anahtar, ${missing.length} eksik, ${badVars.length} yer tutucu uyuşmazlığı`);
  for (const [k, v] of badVars) console.log(`  ! ${JSON.stringify(k)} → ${JSON.stringify(v)}`);
  if (args.includes("--list")) for (const k of missing) console.log(`  - ${JSON.stringify(k)}`);
  if (args.includes("--unused")) for (const k of Object.keys(dict).filter((k) => !all.has(k))) console.log(`  ? kullanılmıyor: ${JSON.stringify(k)}`);
}

const wi = args.indexOf("--write-missing");
if (wi >= 0) fs.writeFileSync(args[wi + 1], JSON.stringify(missingOut, null, 2));
process.exit(missingTotal ? 1 : 0);
