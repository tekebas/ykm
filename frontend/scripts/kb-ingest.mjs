// Uzman anlatımı (ör. Instagram videosu) notlarını bilgi deposu kaynak dosyasına TASLAK olarak ekler.
// Tarayıcı erişimi yokken de çalışan yedek akış: paylaşımın dökümünü/notunu bir dosyaya koyup verin.
//
//   node scripts/kb-ingest.mjs --source av-busrakiraz --file notlar.json
//   node scripts/kb-ingest.mjs --source av-busrakiraz --url https://www.instagram.com/reel/XXXX/ \
//        --topic "Başlık" --category sozlesme --text dokum.txt [--related slug1,slug2] [--date 2026-12-01]
//
// notlar.json: [{ url, topic, category, date?, format?, summary?, key_points?, related_entries?, transcript? }]
// Kurallar: metin kopyalanmaz. `transcript`/--text yalnız editöre yardımcı olması için `review.note` içine
// kısaltılarak yazılır; `summary` boşsa "özet bekliyor" olarak işaretlenir. Her kayıt `taslak` girer;
// yayına almak için özeti kendi cümlelerinizle yazıp review.status = "yayinda", checked_on, checked_by doldurun.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith("--") ? [...acc, [a.slice(2), all[i + 1] ?? ""]] : acc), []),
);
if (!args.source || (!args.file && !args.url)) {
  console.error("Kullanım: node scripts/kb-ingest.mjs --source <anahtar> (--file notlar.json | --url … --topic … --category …)");
  process.exit(2);
}
const target = path.join(root, "content/kentsel-donusum/kaynaklar", `${args.source}.json`);
if (!existsSync(target)) {
  console.error(`Kaynak dosyası yok: ${target}. Önce key/name/title/platform/profile_url alanlarıyla oluşturun.`);
  process.exit(2);
}
const source = JSON.parse(readFileSync(target, "utf8"));
const incoming = args.file
  ? JSON.parse(readFileSync(args.file, "utf8"))
  : [
      {
        url: args.url,
        topic: args.topic,
        category: args.category,
        date: args.date,
        related_entries: args.related ? args.related.split(",") : [],
        transcript: args.text ? readFileSync(args.text, "utf8") : undefined,
      },
    ];

const idOf = (url) => (url.match(/\/(?:p|reel|reels|tv)\/([^/?#]+)/) ?? [])[1] ?? url.replace(/[^a-z0-9]+/gi, "-").slice(-40);
const known = new Map(source.items.map((it) => [it.id, it]));
let added = 0;
let skipped = 0;
for (const n of incoming) {
  if (!n.url || !n.topic || !n.category) {
    console.error(`Atlandı (url, topic, category zorunlu): ${JSON.stringify(n).slice(0, 120)}`);
    skipped++;
    continue;
  }
  const id = idOf(n.url);
  if (known.has(id)) {
    skipped++; // editörün düzenlediği kaydın üzerine yazılmaz
    continue;
  }
  const excerpt = n.transcript ? n.transcript.replace(/\s+/g, " ").trim().slice(0, 600) : "";
  source.items.push({
    id,
    url: n.url,
    ...(n.date ? { date: n.date } : {}),
    format: n.format ?? (/\/reel/.test(n.url) ? "reel" : "post"),
    topic: n.topic,
    category: n.category,
    summary: n.summary ?? "Özet bekliyor: editör anlatımı kendi cümleleriyle özetleyecek.",
    key_points: n.key_points ?? [],
    related_entries: n.related_entries ?? [],
    review: { status: "taslak", note: excerpt ? `Ham not (yayımlanmaz): ${excerpt}` : "Özet yazılmadan yayına alınmaz." },
  });
  added++;
}
source.items.sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
source.collected_on = new Date().toISOString().slice(0, 10);
writeFileSync(target, JSON.stringify(source, null, 2) + "\n");
console.log(`${args.source}: ${added} taslak eklendi, ${skipped} atlandı. Ardından: npm run kb`);
