/**
 * llms.txt / llms-full.txt için elle yazılmış, kentsel dönüşüm odaklı bilgi katmanı (GEO).
 *
 * Yapay zekâ yanıtları kısa, kaynaklı ve tarihli cümleleri alıntılar: her madde tek bir soruya cevap verir
 * ve sitedeki ayrıntılı sayfaya bağlanır. Rakamlar /devlet-destekleri/ sayfası (backend content/support.py)
 * ve hesaplama araçlarıyla (components/calculators/Calculators.tsx) aynı kalmalı; biri değişince bu dosya da
 * güncellenir ve CHECKED tarihi yenilenir.
 */
export const CHECKED = "18 Aralık 2026";

export const SERVICES: { name: string; text: string; path: string }[] = [
  {
    name: "Kat karşılığı kentsel dönüşüm",
    text: "Malikler arsa paylarını verir, inşaat maliyetini firma üstlenir; yeni binada maliklere sözleşmede belirlenen daireler, firmaya kalan bağımsız bölümler düşer.",
    path: "/kentsel-donusum/",
  },
  {
    name: "Anahtar teslim müteahhitlik",
    text: "İnşaat bedelini malikler öder, bağımsız bölümlerin tamamı maliklerde kalır; firma proje, ruhsat ve yapım sürecini sabit iş kapsamıyla yürütür.",
    path: "/kentsel-donusum/",
  },
  {
    name: "Riskli yapı tespiti sürecinde yönlendirme",
    text: "Tespit Bakanlıkça lisanslandırılmış kuruluşlarca yapılır; firma başvuru, rapor sonrası itiraz ve malik kararı adımlarında maliklere yol gösterir.",
    path: "/kentsel-donusum/",
  },
  {
    name: "Kira yardımı ve devlet desteği danışmanlığı",
    text: "Kira yardımı, Yarısı Bizden hibe ve kredisi, Dünya Bankası destekli 3 milyon TL'lik Bakanlık kredisi ile harç/vergi muafiyetlerine başvuru koşullarını malik bazında çıkarır.",
    path: "/devlet-destekleri/",
  },
  {
    name: "Ücretsiz ön analiz",
    text: "Konum, yapı bilgisi ve malik durumu girilerek binaya özel ilk değerlendirme talep edilir; dönüş telefonla yapılır.",
    path: "/teklif-al/",
  },
];

/** Soru → kısa yanıt. Yanıtlar sitedeki sayfalarla birebir tutarlı; ayrıntı ve kaynaklar bağlantıda. */
export const KEY_FACTS: { q: string; a: string; path: string }[] = [
  {
    q: "Kentsel dönüşümün yasal dayanağı nedir?",
    a: "6306 sayılı Afet Riski Altındaki Alanların Dönüştürülmesi Hakkında Kanun. Riskli bulunan yapılar bu kanun kapsamında yıkılıp yeniden yapılır.",
    path: "/kentsel-donusum/",
  },
  {
    q: "Süreç nasıl başlar?",
    a: "Maliklerden birinin başvurusuyla, Bakanlıkça lisanslandırılmış bir kuruluşun yaptığı riskli yapı tespitiyle başlar; rapor tapuya şerh edilir ve maliklere bildirilir.",
    path: "/kentsel-donusum/",
  },
  {
    q: "Malikler nasıl karar alır?",
    a: "Kişi sayısına göre değil, arsa paylarına göre hisseleri oranında salt çoğunlukla. Karara katılmayan maliklere teklif bildirilir ve 15 günlük süre verilir.",
    path: "/sss/",
  },
  {
    q: "Kentsel dönüşüm ne kadar sürer?",
    a: "Yasada toplam süre yoktur; malik uzlaşması ve ruhsat işlemleri belirler. Yasal süreler: tespite itiraz 15 gün, yıkım için en çok 90 gün, kira yardımı 18 ay. Kanca İnşaat projelerinde teslim yapı ruhsatından itibaren 12 aydır.",
    path: "/kentsel-donusum/bilgi-bankasi/kentsel-donusum-ne-kadar-surer/",
  },
  {
    q: "Kentsel dönüşümde malik para öder mi?",
    a: "Modele bağlıdır. Kat karşılığında inşaat maliyetini müteahhit üstlenir ve karşılığında yeni binadan pay alır; malikler kendi yaptırırsa bedeli arsa payları oranında öder. 6306 kapsamındaki işlemlerde noter, tapu ve belediye harçları ile damga vergisi alınmaz.",
    path: "/kentsel-donusum/bilgi-bankasi/kentsel-donusumde-para-oder-miyim/",
  },
  {
    q: "Kentsel dönüşümde kaç metrekare daire alınır?",
    a: "Sabit bir oran yoktur. Yeni dairenin büyüklüğünü arsa payı, parselin imar hakkı (emsal) ve kat karşılığı yapılıyorsa müteahhitle anlaşılan paylaşım belirler; rakam sözleşmedeki paylaşım listesinde yazar.",
    path: "/kentsel-donusum/bilgi-bankasi/kentsel-donusumde-kac-metrekare-daire-alirim/",
  },
  {
    q: "Kentsel dönüşümde kiracının hakları nelerdir?",
    a: "Kiracı tespite itiraz edemez ve karara katılmaz. Kiracıya aylık kira yardımı tutarının iki katı tek seferde ödenebilir (İstanbul'da 16.000 TL); başvuru tahliye veya yıkımdan itibaren bir yıl içinde ilçe belediyesine yapılır.",
    path: "/kentsel-donusum/bilgi-bankasi/kentsel-donusumde-kiracinin-haklari/",
  },
  {
    q: "Kentsel dönüşümü istemeyen malik olursa ne olur?",
    a: "Arsa payı salt çoğunluğuyla alınan karara katılmayan malike teklif bildirilir ve 15 gün süre verilir. Kabul etmezse payı, Başkanlıkça belirlenen rayiç değerden az olmamak üzere açık artırmayla önce anlaşan maliklere satılır.",
    path: "/kentsel-donusum/bilgi-bankasi/kentsel-donusumu-istemeyen-malik-olursa/",
  },
  {
    q: "İstanbul'da kentsel dönüşüm için nereye başvurulur?",
    a: "39 ilçede yol aynıdır: riskli yapı tespiti için Bakanlıkça lisanslı kuruluşa, yıkım ve yapı ruhsatı ile kira yardımı için ilçe belediyesine, tespite itiraz için Kentsel Dönüşüm Müdürlüğü'ne, kredi için e-Devlet'e başvurulur.",
    path: "/kentsel-donusum/bilgi-bankasi/istanbulda-kentsel-donusum-icin-nereye-basvurulur/",
  },
  {
    q: "Riskli yapı ne kadar sürede boşaltılır?",
    a: "Yıktırma için maliklere 90 günü geçmemek üzere süre verilir; kira yardımı bina boşaltılıp yıkıldıktan sonra başlar.",
    path: "/kentsel-donusum/",
  },
  {
    q: "İstanbul'da kira yardımı ne kadar?",
    a: `Aylık 8.000 TL (Çevre, Şehircilik ve İklim Değişikliği Bakanlığı; Aralık 2024'ten beri geçerli, ${CHECKED} itibarıyla 2027 tablosu açıklanmadı). İBB, Yarısı Bizden'e uygun maliklere aynı tutarda ek kira ödeyeceğini duyurdu; meclis kararı bekleniyor.`,
    path: "/devlet-destekleri/",
  },
  {
    q: "Yarısı Bizden kampanyası ne sağlar?",
    a: "Konut başına 875.000 TL hibe, 875.000 TL kredi ve 125.000 TL taşınma desteği (toplam 1.875.000 TL). Kampanya 31 Aralık 2027'ye kadar uzatıldı.",
    path: "/devlet-destekleri/",
  },
  {
    q: "Dünya Bankası destekli 3 milyon TL kentsel dönüşüm kredisinin koşulları nedir?",
    a: "Çevre, Şehircilik ve İklim Değişikliği Bakanlığı, Dünya Bankası finansmanlı İklim ve Afetlere Dayanıklı Şehirler Projesi kapsamında riskli yapı maliklerine bağımsız bölüm başına 3.000.000 TL'ye kadar kredi verir: aylık %0,69 faiz, ilk 12 ay ödemesiz, en çok 180 ay vade (3 milyon TL için yaklaşık 29.157 TL taksit). Taksit hane gelirinin %70'ini aşamaz; aynı kişi Yarısı Bizden ile birlikte kullanamaz.",
    path: "/kentsel-donusum/bilgi-bankasi/dunya-bankasi-destekli-3-milyon-tl-kredi/",
  },
  {
    q: "Kanca İnşaat dairelerinde hangi yapı standartları kullanılır?",
    a: "Dairelerde C35 hazır beton, taşyünü dış cephe yalıtımı, ısı camlı PVC doğrama ve TSE/CE belgeli malzeme kullanılır; teslim yapı ruhsatından itibaren 12 ay. Ölçü ve detaylar proje mimarisine göre değişir.",
    path: "/kentsel-donusum/daire-yapilari/",
  },
  {
    q: "Kanca İnşaat ne zaman kuruldu, markaları hangileri?",
    a: "1992'de Kemal Kanca tarafından aile şirketi olarak kuruldu; bugün 2. nesil temsilci Yusuf Kanca yönetiyor. YKM, Kanca İnşaat'ın bir kuruluşudur; Bir İstanbul Yapı da Kanca İnşaat markasıdır.",
    path: "/hakkimizda/",
  },
  {
    q: "Hangi harç ve vergiler alınmaz?",
    a: "6306 sayılı Kanun kapsamındaki işlemlerde tapu harcı, noter harcı, belediye harçları ve damga vergisi alınmaz.",
    path: "/devlet-destekleri/",
  },
  {
    q: "Kat karşılığı ile anahtar teslim arasındaki fark nedir?",
    a: "Kat karşılığında inşaat maliyetini müteahhit üstlenir ve karşılığında yeni binadan bağımsız bölüm alır; anahtar teslimde maliyeti malikler öder, bütün daireler maliklerde kalır.",
    path: "/kentsel-donusum/",
  },
  {
    q: "Binamın dönüşümünü önceden hesaplayabilir miyim?",
    a: "Sitedeki araçlar emsal ve daire kapasitesini, inşaat maliyetini (Aralık 2026 itibarıyla en az 34.000 TL/m² piyasa yapım maliyeti), devlet desteklerini ve 3 milyon TL'lik kredinin taksitini tahmini olarak hesaplar.",
    path: "/kentsel-donusum/#hesaplama",
  },
];
