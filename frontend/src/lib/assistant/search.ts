import "server-only";

import { DEFAULT_LANG, type Lang } from "@/i18n/config";
import { getLocalizer } from "@/i18n/paths";
import { makeT } from "@/i18n/translate";
import { emptyOnError, getSiteInfo, listAllPages, type IndexedPage } from "@/lib/cms";
import { KEY_FACTS, SERVICES } from "@/lib/geo";
import { kbEntries, kbPath } from "@/lib/kb";
import { districtQuestions } from "@/lib/kb/district";
import { MESSAGES } from "@/i18n/translate";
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
  /** Yalnız soruda bu köklerden biri geçiyorsa aday olur (ilçe adıyla sorulan sorular) */
  only?: string[];
};

/* ---------- Türkçe metin işleme ---------- */

const FOLD: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };

const STOP = new Set(
  "ve veya ile ya de da ki mi mu bir bu su o icin gibi acaba ben biz siz sen bana bize size benim bizim sizin ama fakat lutfen merhaba selam rica ederim tesekkurler yok olur olursa olacak olacagim nedir neler nelerdir nasil hangi yapilir yaparim yapmaliyim yapabilirim etmeliyim gerekir gerekiyor lazim istiyorum edilir edilebilir".split(" "),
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
  durdu: "iptal",
};

const STOP_EN = new Set(
  "a an the and or of to in on for with is are was be can do does did i we you my our your me us it this that what how which who when where why will would should could please hello hi thanks about from at by as if".split(" "),
);
// Arapça: sık bağlaç ve soru kelimeleri (harf birleştirmesinden sonraki biçimleriyle)
const STOP_AR = new Set("في من الي علي عن مع هل ما ماذا كيف متي اين لماذا هو هي انا نحن انت هذا هذه ذلك التي الذي او و ثم كم مرحبا شكرا لو ان".split(" "));

/** Arapça yazım farklarını birleştirir: hareke ve tatvil silinir, elif/ye/te-merbuta biçimleri tekleşir. */
const foldAr = (s: string) =>
  s
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[ؤئ]/g, "ء");

/**
 * Arama kökleri. Türkçe: küçük harf, aksansız, 5 harften uzunları ilk 5 harf (ekleri atar). İngilizce: küçük harf,
 * çoğul/sık ekler atılır, ilk 6 harf. Arapça: harf birleştirme, "ال" ve bağlaç önekleri ile sık sonekler atılır.
 */
function stems(text: string, lang: Lang = DEFAULT_LANG): string[] {
  const base = text.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
  if (lang === "ar") {
    return foldAr(base.toLowerCase())
      .replace(/[^\u0621-\u064A0-9a-zA-Z]+/g, " ")
      .split(" ")
      .map((w) => w.replace(/^(وال|بال|كال|فال|لل|ال)/, "").replace(/^[وف](?=...)/, ""))
      // "عملية" (süreç) kökü "عمل" (iş yeri) ile karışmasın; çekimli fiilin ت/ي ön eki birleşsin (تستغرق / يستغرق)
      .filter((w) => w !== "عمليه")
      .map((w) => w.replace(/^[تي](?=.{4})/, ""))
      .map((w) => w.replace(/(ات|ون|ين|ها|هم|كم|نا|يه|يه)$/, ""))
      .filter((w) => w.length >= 2 && !STOP_AR.has(w))
      .map((w) => (w.length > 5 ? w.slice(0, 5) : w));
  }
  if (lang === "en") {
    return base
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .split(" ")
      .filter((w) => w.length >= 2 && !STOP_EN.has(w))
      .map((w) => w.replace(/(ies|es|s|ing|ed)$/, "") || w)
      .map((w) => (w.length > 6 ? w.slice(0, 6) : w));
  }
  return base
    .toLocaleLowerCase("tr-TR")
    .replace(/[çğıöşüâîû]/g, (c) => FOLD[c] ?? c)
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((w) => w.length >= 2 && !STOP.has(w))
    .map((w) => (w.length > 5 ? w.slice(0, 5) : w));
}

const withSynonyms = (q: string[], lang: Lang) =>
  lang === "tr" ? [...new Set(q.flatMap((t) => [t, ...(SYNONYMS[t] ? stems(SYNONYMS[t]) : [])]))] : q;

/* ---------- Dizin ---------- */

type Field = { tf: Map<string, number>[]; len: number[]; avg: number };
type Index = { lang: Lang; docs: Doc[]; general: number; title: Field; body: Field; df: Map<string, number>; vocab: string[]; contact: string; cta: string };

const cache = new Map<Lang, { index: Index; at: number }>();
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

async function buildIndex(lang: Lang): Promise<Index> {
  const t = makeT(lang);
  const [site, pages, L] = await Promise.all([getSiteInfo(lang), listAllPages(lang).catch(emptyOnError<IndexedPage>), getLocalizer(lang)]);
  const o = site.organization;
  const stem = (x: string) => stems(x, lang);
  const docs: Doc[] = [];
  const add = (d: Omit<Doc, "match" | "titleMatch"> & { keywords?: string }) =>
    docs.push({ title: d.title, answer: d.answer, path: d.path, link: d.link, boost: d.boost, only: d.only, titleMatch: `${d.title} ${d.keywords ?? ""}`, match: `${d.title} ${d.keywords ?? ""} ${d.answer}` });

  // Bilgi bankası: madde özeti + her SSS sorusu ayrı yanıt
  for (const e of kbEntries(lang)) {
    const path = L(kbPath(e.slug));
    add({ title: e.title, answer: localizeLinks(e.summary, L), path, link: t("Ayrıntılı yanıt"), keywords: e.tags.join(" "), boost: 1.15 });
    for (const f of e.faq) add({ title: f.q, answer: localizeLinks(f.a, L), path, link: e.title, keywords: e.tags.join(" ") });
  }
  for (const f of KEY_FACTS) add({ title: t(f.q), answer: t(f.a), path: L(f.path), link: t("Ayrıntılı bilgi") });
  for (const s of SERVICES) add({ title: t(s.name), answer: t(s.text), path: L(s.path), link: t(s.name), keywords: t("hizmet hizmetler model") });

  // Projeler (yalnız gerçek, indekslenebilir olanlar)
  const projects = pages.filter((p) => p.type === "ProjectPage" && !p.noindex);
  for (const p of projects) {
    const f = p.project;
    const facts = [f?.district ? t(f.district) : null, f?.status ? t(f.status) : null, f?.unit_count ? t("{n} daire", { n: f.unit_count }) : null]
      .filter(Boolean)
      .join(" · ");
    add({
      title: p.title,
      answer: [facts, clip(p.search_description)].filter(Boolean).join(". "),
      path: p.path,
      link: t("Projeyi inceleyin"),

      keywords: `${t("proje projeniz")} ${f?.district ?? ""} ${f?.status ? t(f.status) : ""}`,
    });
  }
  {
    const list = projects.slice(0, 12).map((p) => `- [${p.title}](${p.path})${p.project?.status ? `: ${t(p.project.status)}` : ""}`);
    add({
      title: t("Projelerimiz"),
      answer: list.length
        ? `${t("{n} projemiz sitede yer alıyor:", { n: projects.length })}\n${list.join("\n")}`
        : t("Devam eden, tamamlanan ve planlanan projelerimizi görselleri ve künyeleriyle Projeler sayfasında bulabilirsiniz."),
      path: L("/projeler/"),
      link: t("Tüm projeler"),

      keywords: t("projeler projeleriniz hangi proje portfoy referans devam eden tamamlanan biten insaat yaptiginiz"),
      boost: 1.3,
    });
  }

  // İlçe rehberleri ve diğer içerik sayfaları
  for (const p of pages.filter((x) => !x.noindex && ["DistrictGuidePage", "NeighbourhoodGuidePage"].includes(x.type))) {
    add({
      title: p.title,
      answer: clip(p.search_description) || t("{title} için süreç, başvuru yerleri ve sık sorulan sorular.", { title: p.title }),
      path: p.path,
      link: t("Rehberi okuyun"),
      keywords: t("ilce rehber belediye basvuru"),
    });
  }
  // İlçe adıyla sorulan sorular (rehber sayfasındakilerle aynı metin). İlçe adı Türkçe sayfa başlığından alınır;
  // bu yanıtlar yalnız soruda o ilçenin adı geçerse aday olur, genel soruların sırasını etkilemez. Ağırlıkları düşüktür:
  // ilçe adı nadir bir kelime olduğu için, başlığı soruyla örtüşen genel yanıtın (ör. tutar sorusu) önüne geçmesin.
  {
    const trPages = lang === "tr" ? pages : await listAllPages("tr").catch(emptyOnError<IndexedPage>);
    const nameOf = new Map<string, string>();
    for (const p of trPages) {
      const m = p.type === "DistrictGuidePage" && !p.noindex ? /^(.+?) Kentsel Dönüşüm Rehberi/.exec(p.title) : null;
      if (m && p.translation_key) nameOf.set(p.translation_key, m[1]);
    }
    for (const p of pages) {
      const name = p.type === "DistrictGuidePage" && !p.noindex && p.translation_key ? nameOf.get(p.translation_key) : undefined;
      if (!name) continue;
      const shown = lang === "ar" ? (MESSAGES.ar[name] ?? name) : name;
      // Ziyaretçi adı Türkçe harfsiz de yazabilir ("Besiktas"): kök her iki yazımdan alınır
      const ascii = name.toLocaleLowerCase("tr-TR").replace(/[çğıöşüâîû]/g, (c) => FOLD[c] ?? c);
      const only = [...new Set([...stem(shown), ...stem(ascii)])];
      for (const dq of districtQuestions(name, lang)) add({ title: dq.q, answer: dq.a, path: p.path, link: p.title, keywords: `${shown} ${ascii}`, only, boost: 0.7 });
    }
  }
  const aboutPath = L("/hakkimizda/");
  const about = pages.find((p) => p.path === aboutPath);
  add({
    title: t("Kanca İnşaat hakkında"),
    answer: [
      t("Kanca İnşaat 1992'de Kemal Kanca tarafından kuruldu; bugün ikinci nesil Yusuf Kanca ile Mehmet Yıldız tarafından yürütülüyor. YKM ve Bir İstanbul Yapı, Kanca İnşaat'ın markalarıdır."),
      about ? clip(about.search_description) : "",
    ]
      .filter(Boolean)
      .join(" "),
    path: aboutPath,
    link: t("Hakkımızda"),

    keywords: t("kimsiniz firma sirket hakkinizda kurulus kurucu tecrube yil ykm bir istanbul yapi marka"),
  });

  // İletişim ve araçlar
  const addr = [o.address.street_address, o.address.district, o.address.city].filter(Boolean).join(", ");
  const contact = [
    o.phone ? `- ${t("Telefon")}: [${displayPhone(o.phone)}](tel:${o.phone})` : "",
    o.whatsapp ? `- WhatsApp: [${displayPhone(o.whatsapp)}](https://wa.me/${o.whatsapp.replace(/\D/g, "")})` : "",
    o.email ? `- ${t("E-posta")}: [${o.email}](mailto:${o.email})` : "",
    addr ? `- ${t("Adres")}: ${addr}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  add({
    title: t("İletişim bilgilerimiz"),
    answer: contact,
    path: L("/iletisim/"),
    link: t("İletişim sayfası"),

    keywords: t("iletisim telefon numara numaraniz ara arayin whatsapp adres adresiniz nerede ofis yeriniz e-posta mail ulasmak gorusme randevu"),
    boost: 1.3,
  });
  add({
    title: t("Ücretsiz ön analiz"),
    answer: t("Binanızın konumunu, yapı bilgilerini ve malik durumunu formdan iletirseniz ekibimiz binanıza özel ilk değerlendirmeyi yapıp sizi telefonla arar. Ücret alınmaz."),
    path: L("/teklif-al/"),
    link: t("Ön analiz isteyin"),

    keywords: t("teklif fiyat ucret ne kadar tutar binam bina degerlendirme analiz basvuru form geri arama anlasma muteahhit"),
  });
  add({
    title: t("İmar durumu sorgusu"),
    answer: t("İstanbul'daki parselinizin imar durumunu (emsal, kat adedi, plan bilgisi) ilçe, ada ve parsel numarasıyla sitemizden sorgulayabilirsiniz."),
    path: L("/kentsel-donusum/imar-durumu/"),
    link: t("İmar durumunu sorgulayın"),

    keywords: t("imar durumu emsal kat adedi kac kat ada parsel plan sorgu sorgulama"),
  });
  add({
    title: t("Hesaplama araçları"),
    answer: t("Kira yardımı, kredi ve inşaat maliyeti gibi hesaplamaları sitedeki araçlarla yaklaşık olarak yapabilirsiniz. Sonuçlar kesin değildir."),
    path: L("/kentsel-donusum/hesaplama/"),
    link: t("Hesaplama araçları"),

    keywords: t("hesaplama hesapla maliyet metrekare m2 kredi taksit odeme"),
  });
  add({
    title: t("Daire yapılarımız"),
    answer: t("Projelerimizde kullandığımız yapı ve daire standartlarını (taşıyıcı sistem, yalıtım, iç mekân) sitede tek sayfada topladık."),
    path: L("/kentsel-donusum/daire-yapilari/"),
    link: t("Daire yapılarımız"),

    keywords: t("daire yapi malzeme kalite standart yalitim deprem beton mutfak banyo"),
  });

  const field = (texts: string[]) => {
    const tf = texts.map((t) => {
      const m = new Map<string, number>();
      for (const w of stem(t)) m.set(w, (m.get(w) ?? 0) + 1);
      return m;
    });
    const len = tf.map((m) => [...m.values()].reduce((a, b) => a + b, 0));
    return { tf, len, avg: len.reduce((a, b) => a + b, 0) / Math.max(1, len.length) };
  };
  const title = field(docs.map((d) => d.titleMatch));
  const body = field(docs.map((d) => d.match));
  // Kelime sıklığı ilçe sorularını saymaz: 39 ilçede yinelenen aynı metin genel soruların ağırlığını bozmasın
  const df = new Map<string, number>();
  const vocab = new Set<string>();
  body.tf.forEach((m, i) => {
    for (const k of m.keys()) {
      vocab.add(k);
      if (!docs[i].only) df.set(k, (df.get(k) ?? 0) + 1);
    }
  });
  // Her yanıtın sonunda: ziyaretçiyi ekibe yönlendiren kısa çağrı (telefon, WhatsApp, ön analiz)
  const reach = [
    o.phone ? t("[{phone}](tel:{tel}) numarasından arayın", { phone: displayPhone(o.phone), tel: o.phone }) : "",
    o.whatsapp ? `[${t("WhatsApp'tan yazın")}](https://wa.me/${o.whatsapp.replace(/\D/g, "")})` : "",
  ].filter(Boolean);
  const cta = [
    `**${t("Binanıza özel net yanıt için ekibimizle görüşün.")}**`,
    [...reach, `[${t("ücretsiz ön analiz isteyin")}](${L("/teklif-al/")})`].join(", ").replace(/^\[(.)/, (_, c: string) => `[${c.toLocaleUpperCase(lang)}`) + ".",
  ].join(" ");
  return { lang, docs, general: docs.filter((d) => !d.only).length, title, body, df, vocab: [...vocab], contact, cta };
}

/** Bilgi bankası metnindeki site içi bağlantılar (`[metin](/yol/)`) dile çevrilir. */
const localizeLinks = (text: string, L: (href: string) => string) => text.replace(/\]\((\/[^)\s]*)\)/g, (_, href: string) => `](${L(href)})`);

async function getIndex(lang: Lang): Promise<Index> {
  const hit = cache.get(lang);
  if (hit && Date.now() - hit.at < TTL) return hit.index;
  const index = await buildIndex(lang);
  cache.set(lang, { index, at: Date.now() });
  return index;
}

/* ---------- Arama ---------- */

const K1 = 1.2;
const B = 0.75;

type Hit = { doc: Doc; score: number; coverage: number };

/** Sözlükte birebir yoksa kökü (ilk 3-4 harfi) aynı kelimeler, düşük ağırlıkla (Türkçe ek farkı: seçilir / seçerken). */
function expand(ix: Index, t: string): { term: string; w: number }[] {
  if (ix.vocab.includes(t)) return [{ term: t, w: 1 }];
  if (t.length < 4) return [];
  const p4 = t.slice(0, 4);
  const four = ix.vocab.filter((v) => v.startsWith(p4)).map((term) => ({ term, w: 0.7 }));
  if (four.length || t.length < 5) return four;
  const p3 = t.slice(0, 3);
  return ix.vocab.filter((v) => v.startsWith(p3)).map((term) => ({ term, w: 0.5 }));
}

const bm25 = (f: number, len: number, avg: number) => (f * (K1 + 1)) / (f + K1 * (1 - B + (B * len) / avg));

function search(ix: Index, query: string): Hit[] {
  const raw = [...new Set(stems(query, ix.lang))];
  const q = withSynonyms(raw, ix.lang);
  if (!q.length) return [];
  const N = ix.general;
  const idf = (t: string) => Math.log(1 + (N - (ix.df.get(t) ?? 0) + 0.5) / ((ix.df.get(t) ?? 0) + 0.5));
  const terms = q.map((t) => ({ t, forms: expand(ix, t) }));
  // Sitede hiç geçmeyen kelime de kapsamı düşürür ("futbol"), ağırlığı nadir bir kelime kadar
  const qIdf = (x: (typeof terms)[number]) => (x.forms.length ? Math.max(...x.forms.map((f) => idf(f.term))) : Math.log(1 + N));
  const totalIdf = terms.reduce((a, x) => a + qIdf(x), 0);
  return ix.docs
    .map((doc, i) => {
      if (doc.only && !doc.only.some((t) => q.includes(t))) return { doc, score: 0, coverage: 0 };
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
      const titleTerms = new Set(stems(doc.title.split(/[,،]/)[0], ix.lang));
      // Başlık, soruda geçmeyen bir yıla aitse ("2027 kira yardımı…") genel sorunun ilk yanıtı olmaz
      const otherYear = [...titleTerms].some((t) => /^20\d\d$/.test(t) && !q.includes(t));
      const same = !otherYear && titleTerms.size > 0 && q.filter((t) => titleTerms.has(t)).length >= Math.max(2, titleTerms.size - 1);
      // Başlığın bütün kelimeleri ziyaretçinin kendi yazdıklarında varsa (eş anlamlılar sayılmaz) en öne geçer
      const exact = same && [...titleTerms].every((t) => raw.includes(t));
      return { doc, score: score * (doc.boost ?? 1) * (exact ? 2 : same ? 1.5 : otherYear ? 0.6 : 1), coverage: totalIdf ? matched / totalIdf : 0 };
    })
    .filter((h) => h.score > 0)
    .sort((a, b) => b.score - a.score);
}

const GREETING = /^(merhaba|selam|selamlar|iyi gunler|iyi aksamlar|gunaydin|hey|sa|slm|mrb|hello|hi|good morning|good evening)\b|^(مرحبا|السلام|اهلا|صباح الخير|مساء الخير)/;

/** Ziyaretçi sorusuna sitedeki hazır yanıtlardan (ziyaretçinin dilinde) Markdown yanıt üretir. */
export async function answerFromSite(question: string, lang: Lang = DEFAULT_LANG): Promise<string> {
  const ix = await getIndex(lang);
  const t = makeT(lang);
  const L = await getLocalizer(lang);
  const folded = foldAr(question.toLocaleLowerCase("tr-TR").replace(/[çğıöşüâîû]/g, (c) => FOLD[c] ?? c).trim());
  if (GREETING.test(folded) && stems(question, lang).length === 0) {
    return t("Merhaba! Kentsel dönüşüm süreci, kira yardımı, haklarınız ya da projelerimiz hakkında sorunuzu yazın; sitedeki yanıtı bulayım.");
  }

  const hits = search(ix, question);
  const best = hits[0];
  if (!best || best.coverage < 0.34 || best.score < 2.5) {
    return [
      t("Bu soruya sitemizde hazır bir yanıt bulamadım. Sorunuzu farklı kelimelerle yazabilir ya da ekibimize doğrudan sorabilirsiniz:"),
      "",
      ix.contact,
      `- [${t("Ücretsiz ön analiz isteyin")}](${L("/teklif-al/")})`,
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
    ...(best.doc.path === L("/iletisim/") ? [] : ["", ix.cta]),
    ...(related.length ? ["", t("Şunlar da ilginizi çekebilir:"), ...related.map((d) => `- [${plain(d.title)}](${d.path})`)] : []),
  ].join("\n");
}
