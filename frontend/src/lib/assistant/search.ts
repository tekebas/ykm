import "server-only";

import { emptyOnError, getSiteInfo, listAllPages, type IndexedPage } from "@/lib/cms";
import { KEY_FACTS, SERVICES } from "@/lib/geo";
import { kbEntries, kbPath } from "@/lib/kb";
import { displayPhone } from "@/lib/site";

/**
 * Ücretsiz soru-cevap asistanı: yapay zekâ ya da dış servis kullanmaz. Ziyaretçinin sorusu sitedeki hazır
 * yanıtlarla (bilgi bankası maddeleri ve SSS'leri, kısa yanıtlar, hizmetler, projeler, ilçe rehberleri, iletişim)
 * Türkçeye uyarlanmış BM25 aramasıyla eşleştirilir; en iyi yanıt bağlantısıyla, yakın sorular altında verilir.
 * Yanıt metinleri sitedekiyle birebir aynıdır, bu yüzden uydurma bilgi üretemez. Dizin saatte bir yenilenir.
 */
type Doc = {
  /** Yanıt başlığı (soru ya da sayfa adı) */
  title: string;
  /** Gösterilecek yanıt (Markdown alt kümesi) */
  answer: string;
  path: string;
  /** Bağlantı metni */
  link: string;
  /** Eşleştirme: başlık + anahtar kelimeler (ağırlıklı) ve tüm metin */
  titleMatch: string;
  match: string;
  boost?: number;
};

/* ---------- Türkçe metin işleme ---------- */

const FOLD: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };

const STOP = new Set(
  "ve veya ile ya de da ki mi mu bir bu su o icin gibi acaba ben biz siz sen bana bize size benim bizim sizin ama fakat lutfen merhaba selam rica ederim tesekkurler var yok olur olursa olacak olacagim nedir neler nelerdir nasil hangi yapilir yaparim yapmaliyim yapabilirim etmeliyim gerekir gerekiyor lazim istiyorum".split(" "),
);

/** Ziyaretçinin gündelik kelimesi → sitedeki terim (sorguya eklenir). */
const SYNONYMS: Record<string, string> = {
  komsu: "malik",
  komsul: "malik",
  sahib: "malik",
  ortak: "malik",
  hisse: "arsa payi",
  para: "maliyet odeme",
  ucret: "maliyet odeme",
  fiyat: "maliyet",
  yikil: "yikim",
  depre: "riskli yapi",
  curuk: "riskli yapi",
  kiraci: "kiraci",
  sure: "surer",
  sozle: "sozlesme",
  kredi: "kredi destek",
};

/** Küçük harf (tr), aksansız, noktalamasız kelimeler; 5 harften uzunları ilk 5 harfe indirilir (Türkçe ekleri atar). */
function stems(text: string): string[] {
  return text
    .toLocaleLowerCase("tr-TR")
    .replace(/[çğıöşüâîû]/g, (c) => FOLD[c] ?? c)
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((w) => w.length >= 2 && !STOP.has(w))
    .map((w) => (w.length > 5 ? w.slice(0, 5) : w));
}

const withSynonyms = (q: string[]) => [...new Set(q.flatMap((t) => [t, ...(SYNONYMS[t] ? stems(SYNONYMS[t]) : [])]))];

/* ---------- Dizin ---------- */

type Field = { tf: Map<string, number>[]; len: number[]; avg: number };
type Index = { docs: Doc[]; title: Field; body: Field; df: Map<string, number>; vocab: string[]; contact: string; cta: string };

let cache: { index: Index; at: number } | null = null;
const TTL = 60 * 60 * 1000;

const plain = (s: string) => s.replace(/\s+/g, " ").trim();

/**
 * Panelde 160 karakterde kesilmiş açıklamalar (ör. proje özetleri) yarım cümleyle bitmesin:
 * tam cümleyle bitmiyorsa son tam cümlede, o da yoksa son kelimede kesilip "…" eklenir.
 */
export function clip(text: string): string {
  const t = plain(text);
  if (!t || /[.!?…)]$/.test(t)) return t;
  const end = Math.max(t.lastIndexOf(". "), t.lastIndexOf("! "), t.lastIndexOf("? "));
  if (end > 40) return t.slice(0, end + 1);
  const space = t.lastIndexOf(" ");
  return `${(space > 0 ? t.slice(0, space) : t).replace(/[,;:·–-]+$/, "")}…`;
}

async function buildIndex(): Promise<Index> {
  const [site, pages] = await Promise.all([getSiteInfo(), listAllPages().catch(emptyOnError<IndexedPage>)]);
  const o = site.organization;
  const docs: Doc[] = [];
  const add = (d: Omit<Doc, "match" | "titleMatch"> & { keywords?: string }) =>
    docs.push({ title: d.title, answer: d.answer, path: d.path, link: d.link, boost: d.boost, titleMatch: `${d.title} ${d.keywords ?? ""}`, match: `${d.title} ${d.keywords ?? ""} ${d.answer}` });

  // Bilgi bankası: madde özeti + her SSS sorusu ayrı yanıt
  for (const e of kbEntries()) {
    const path = kbPath(e.slug);
    add({ title: e.title, answer: e.summary, path, link: "Ayrıntılı yanıt", keywords: e.tags.join(" "), boost: 1.15 });
    for (const f of e.faq) add({ title: f.q, answer: f.a, path, link: e.title, keywords: e.tags.join(" ") });
  }
  for (const f of KEY_FACTS) add({ title: f.q, answer: f.a, path: f.path, link: "Ayrıntılı bilgi" });
  for (const s of SERVICES) add({ title: s.name, answer: s.text, path: s.path, link: s.name, keywords: "hizmet hizmetler model" });

  // Projeler (yalnız gerçek, indekslenebilir olanlar)
  const projects = pages.filter((p) => p.type === "ProjectPage" && !p.noindex);
  for (const p of projects) {
    const f = p.project;
    const facts = [f?.district, f?.status, f?.unit_count ? `${f.unit_count} daire` : null].filter(Boolean).join(" · ");
    add({
      title: p.title,
      answer: [facts, clip(p.search_description)].filter(Boolean).join(". "),
      path: p.path,
      link: "Projeyi inceleyin",

      keywords: `proje projeniz ${f?.district ?? ""} ${f?.status ?? ""}`,
    });
  }
  {
    const list = projects.slice(0, 12).map((p) => `- [${p.title}](${p.path})${p.project?.status ? `: ${p.project.status}` : ""}`);
    add({
      title: "Projelerimiz",
      answer: list.length
        ? `${projects.length} projemiz sitede yer alıyor:\n${list.join("\n")}`
        : "Devam eden, tamamlanan ve planlanan projelerimizi görselleri ve künyeleriyle Projeler sayfasında bulabilirsiniz.",
      path: "/projeler/",
      link: "Tüm projeler",

      keywords: "projeler projeleriniz hangi proje portfoy referans devam eden tamamlanan biten insaat yaptiginiz",
      boost: 1.3,
    });
  }

  // İlçe rehberleri ve diğer içerik sayfaları
  for (const p of pages.filter((x) => !x.noindex && ["DistrictGuidePage", "NeighbourhoodGuidePage"].includes(x.type))) {
    add({ title: p.title, answer: clip(p.search_description) || `${p.title} için süreç, başvuru yerleri ve sık sorulan sorular.`, path: p.path, link: "Rehberi okuyun", keywords: "ilce rehber belediye basvuru" });
  }
  const about = pages.find((p) => p.path === "/hakkimizda/");
  add({
    title: "Kanca İnşaat hakkında",
    answer: [
      "Kanca İnşaat 1992'de Kemal Kanca tarafından kuruldu; bugün ikinci nesil Yusuf Kanca ile Mehmet Yıldız tarafından yürütülüyor. YKM ve Bir İstanbul Yapı, Kanca İnşaat'ın markalarıdır.",
      about ? clip(about.search_description) : "",
    ]
      .filter(Boolean)
      .join(" "),
    path: "/hakkimizda/",
    link: "Hakkımızda",

    keywords: "kimsiniz firma sirket hakkinizda kurulus kurucu tecrube yil ykm bir istanbul yapi marka",
  });

  // İletişim ve araçlar
  const addr = [o.address.street_address, o.address.district, o.address.city].filter(Boolean).join(", ");
  const contact = [
    o.phone ? `- Telefon: [${displayPhone(o.phone)}](tel:${o.phone})` : "",
    o.whatsapp ? `- WhatsApp: [${displayPhone(o.whatsapp)}](https://wa.me/${o.whatsapp.replace(/\D/g, "")})` : "",
    o.email ? `- E-posta: [${o.email}](mailto:${o.email})` : "",
    addr ? `- Adres: ${addr}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  add({
    title: "İletişim bilgilerimiz",
    answer: contact,
    path: "/iletisim/",
    link: "İletişim sayfası",

    keywords: "iletisim telefon numara numaraniz ara arayin whatsapp adres adresiniz nerede ofis yeriniz e-posta mail ulasmak gorusme randevu",
    boost: 1.3,
  });
  add({
    title: "Ücretsiz ön analiz",
    answer: "Binanızın konumunu, yapı bilgilerini ve malik durumunu formdan iletirseniz ekibimiz binanıza özel ilk değerlendirmeyi yapıp sizi telefonla arar. Ücret alınmaz.",
    path: "/teklif-al/",
    link: "Ön analiz isteyin",

    keywords: "teklif fiyat ucret ne kadar tutar binam bina degerlendirme analiz basvuru form geri arama anlasma muteahhit",
  });
  add({
    title: "İmar durumu sorgusu",
    answer: "İstanbul'daki parselinizin imar durumunu (emsal, kat adedi, plan bilgisi) ilçe, ada ve parsel numarasıyla sitemizden sorgulayabilirsiniz.",
    path: "/kentsel-donusum/imar-durumu/",
    link: "İmar durumunu sorgulayın",

    keywords: "imar durumu emsal kat adedi kac kat ada parsel plan sorgu sorgulama",
  });
  add({
    title: "Hesaplama araçları",
    answer: "Kira yardımı, kredi ve inşaat maliyeti gibi hesaplamaları sitedeki araçlarla yaklaşık olarak yapabilirsiniz. Sonuçlar kesin değildir.",
    path: "/kentsel-donusum/hesaplama/",
    link: "Hesaplama araçları",

    keywords: "hesaplama hesapla maliyet metrekare m2 kredi taksit odeme",
  });
  add({
    title: "Daire yapılarımız",
    answer: "Projelerimizde kullandığımız yapı ve daire standartlarını (taşıyıcı sistem, yalıtım, iç mekân) sitede tek sayfada topladık.",
    path: "/kentsel-donusum/daire-yapilari/",
    link: "Daire yapılarımız",

    keywords: "daire yapi malzeme kalite standart yalitim deprem beton mutfak banyo",
  });

  const field = (texts: string[]) => {
    const tf = texts.map((t) => {
      const m = new Map<string, number>();
      for (const w of stems(t)) m.set(w, (m.get(w) ?? 0) + 1);
      return m;
    });
    const len = tf.map((m) => [...m.values()].reduce((a, b) => a + b, 0));
    return { tf, len, avg: len.reduce((a, b) => a + b, 0) / Math.max(1, len.length) };
  };
  const title = field(docs.map((d) => d.titleMatch));
  const body = field(docs.map((d) => d.match));
  const df = new Map<string, number>();
  for (const m of body.tf) for (const k of m.keys()) df.set(k, (df.get(k) ?? 0) + 1);
  // Her yanıtın sonunda: ziyaretçiyi ekibe yönlendiren kısa çağrı (telefon, WhatsApp, ön analiz)
  const reach = [
    o.phone ? `[${displayPhone(o.phone)}](tel:${o.phone}) numarasından arayın` : "",
    o.whatsapp ? `[WhatsApp'tan yazın](https://wa.me/${o.whatsapp.replace(/\D/g, "")})` : "",
  ].filter(Boolean);
  const cta = [
    "**Binanıza özel net yanıt için ekibimizle görüşün.**",
    [...reach, "[ücretsiz ön analiz isteyin](/teklif-al/)"].join(", ").replace(/^\[(.)/, (_, c: string) => `[${c.toLocaleUpperCase("tr-TR")}`) + ".",
  ].join(" ");
  return { docs, title, body, df, vocab: [...df.keys()], contact, cta };
}

async function getIndex(): Promise<Index> {
  if (cache && Date.now() - cache.at < TTL) return cache.index;
  const index = await buildIndex();
  cache = { index, at: Date.now() };
  return index;
}

/* ---------- Arama ---------- */

const K1 = 1.2;
const B = 0.75;

type Hit = { doc: Doc; score: number; coverage: number };

/** Sözlükte birebir yoksa kökü (ilk 3-4 harfi) aynı kelimeler, düşük ağırlıkla (Türkçe ek farkı: seçilir / seçerken). */
function expand(ix: Index, t: string): { term: string; w: number }[] {
  if (ix.df.has(t)) return [{ term: t, w: 1 }];
  if (t.length < 4) return [];
  const p4 = t.slice(0, 4);
  const four = ix.vocab.filter((v) => v.startsWith(p4)).map((term) => ({ term, w: 0.7 }));
  if (four.length || t.length < 5) return four;
  const p3 = t.slice(0, 3);
  return ix.vocab.filter((v) => v.startsWith(p3)).map((term) => ({ term, w: 0.5 }));
}

const bm25 = (f: number, len: number, avg: number) => (f * (K1 + 1)) / (f + K1 * (1 - B + (B * len) / avg));

function search(ix: Index, query: string): Hit[] {
  const q = withSynonyms([...new Set(stems(query))]);
  if (!q.length) return [];
  const N = ix.docs.length;
  const idf = (t: string) => Math.log(1 + (N - (ix.df.get(t) ?? 0) + 0.5) / ((ix.df.get(t) ?? 0) + 0.5));
  const terms = q.map((t) => ({ t, forms: expand(ix, t) }));
  // Sitede hiç geçmeyen kelime de kapsamı düşürür ("futbol"), ağırlığı nadir bir kelime kadar
  const qIdf = (x: (typeof terms)[number]) => (x.forms.length ? Math.max(...x.forms.map((f) => idf(f.term))) : Math.log(1 + N));
  const totalIdf = terms.reduce((a, x) => a + qIdf(x), 0);
  return ix.docs
    .map((doc, i) => {
      let score = 0;
      let matched = 0;
      for (const x of terms) {
        let best = 0;
        for (const { term, w } of x.forms) {
          const ft = ix.title.tf[i].get(term) ?? 0;
          const fb = ix.body.tf[i].get(term) ?? 0;
          if (!ft && !fb) continue;
          const s = w * idf(term) * (2 * bm25(ft, ix.title.len[i], ix.title.avg) + bm25(fb, ix.body.len[i], ix.body.avg));
          best = Math.max(best, s);
        }
        if (best > 0) {
          score += best;
          matched += qIdf(x);
        }
      }
      // Soru, yanıtın başlığıyla neredeyse aynıysa (ör. öneri soruları) o yanıt öne geçer
      const titleTerms = new Set(stems(doc.title));
      const same = titleTerms.size > 0 && q.filter((t) => titleTerms.has(t)).length >= Math.max(2, titleTerms.size - 1);
      return { doc, score: score * (doc.boost ?? 1) * (same ? 1.5 : 1), coverage: totalIdf ? matched / totalIdf : 0 };
    })
    .filter((h) => h.score > 0)
    .sort((a, b) => b.score - a.score);
}

const GREETING = /^(merhaba|selam|selamlar|iyi gunler|iyi aksamlar|gunaydin|hey|sa|slm|mrb)\b/;

/** Ziyaretçi sorusuna sitedeki hazır yanıtlardan Markdown yanıt üretir. */
export async function answerFromSite(question: string): Promise<string> {
  const ix = await getIndex();
  const folded = question.toLocaleLowerCase("tr-TR").replace(/[çğıöşüâîû]/g, (c) => FOLD[c] ?? c).trim();
  if (GREETING.test(folded) && stems(question).length === 0) {
    return "Merhaba! Kentsel dönüşüm süreci, kira yardımı, haklarınız ya da projelerimiz hakkında sorunuzu yazın; sitedeki yanıtı bulayım.";
  }

  const hits = search(ix, question);
  const best = hits[0];
  if (!best || best.coverage < 0.34 || best.score < 2.5) {
    return [
      "Bu soruya sitemizde hazır bir yanıt bulamadım. Sorunuzu farklı kelimelerle yazabilir ya da ekibimize doğrudan sorabilirsiniz:",
      "",
      ix.contact,
      "- [Ücretsiz ön analiz isteyin](/teklif-al/)",
    ].join("\n");
  }

  // İlgili sorular: yanıtın gösterdiği sayfaya ve birbirine gitmeyen, yeterince yakın sonuçlar
  const seen = new Set([best.doc.path, plain(best.doc.title)]);
  const related: Doc[] = [];
  for (const h of hits.slice(1)) {
    if (related.length >= 3 || h.score < best.score * 0.45) break;
    if (seen.has(h.doc.path) || seen.has(plain(h.doc.title))) continue;
    seen.add(h.doc.path);
    seen.add(plain(h.doc.title));
    related.push(h.doc);
  }
  return [
    `**${plain(best.doc.title)}**`,
    "",
    best.doc.answer,
    "",
    `[${best.doc.link}](${best.doc.path})`,
    // İletişim sorusunun yanıtı zaten iletişim bilgisi; orada çağrıyı tekrarlama
    ...(best.doc.path === "/iletisim/" ? [] : ["", ix.cta]),
    ...(related.length ? ["", "Şunlar da ilginizi çekebilir:", ...related.map((d) => `- [${plain(d.title)}](${d.path})`)] : []),
  ].join("\n");
}
