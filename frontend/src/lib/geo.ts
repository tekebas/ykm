/**
 * llms.txt / llms-full.txt için elle yazılmış, kentsel dönüşüm odaklı bilgi katmanı (GEO).
 *
 * Yapay zekâ yanıtları kısa, kaynaklı ve tarihli cümleleri alıntılar: her madde tek bir soruya cevap verir
 * ve sitedeki ayrıntılı sayfaya bağlanır. Rakamlar /devlet-destekleri/ sayfası (backend content/support.py)
 * ve hesaplama araçlarıyla (components/calculators/Calculators.tsx) aynı kalmalı; biri değişince bu dosya da
 * güncellenir; CHECKED tarihi ve kira yardımı maddesindeki tarih yenilenir.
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
    q: "Kentsel dönüşümde kira yardımını kimler alabilir?",
    a: "Riskli yapının malikleri, kiracıları, sınırlı ayni hak sahipleri ve kapıcı dairesinde oturan kapıcı. Malikte binada oturma şartı aranmaz; her kişi aynı türden yalnız bir bağımsız bölüm için yardım alır.",
    path: "/kentsel-donusum/bilgi-bankasi/kira-yardimini-kimler-alabilir/",
  },
  {
    q: "Kira yardımı başvurusu nasıl yapılır, hangi evraklar gerekir?",
    a: "İstanbul'da riskli yapının bulunduğu ilçe belediyesine, tahliye veya yıkımdan itibaren bir yıl içinde başvurulur. Malikten dilekçe, tapu ve Ziraat Bankası IBAN'ı; kiracıdan dilekçe, eski ve yeni adresini gösteren adres bilgileri raporu ve IBAN istenir. Ödemeler bina yıkıldıktan sonra başlar.",
    path: "/kentsel-donusum/bilgi-bankasi/kira-yardimi-basvurusu-nasil-yapilir/",
  },
  {
    q: "Evde oturmayan ev sahibi kira yardımı alabilir mi?",
    a: "Evet. Bakanlığın Kira Yardımı Kılavuzu'na göre maliklerde ikamet şartı aranmaz; kiracısı da ayrıca tek seferlik yardım alabilir.",
    path: "/kentsel-donusum/bilgi-bankasi/evde-oturmayan-ev-sahibi-kira-yardimi-alabilir-mi/",
  },
  {
    q: "Kira yardımı her ay yatar mı, ayın kaçında ödenir?",
    a: "Malike kira yardımı aylık tutar üzerinden 18 ay boyunca Ziraat Bankası hesabına ödenir; kiracıya tek seferde. Yönetmelik'te ve Bakanlığın kılavuzunda ayın belirli bir ödeme günü yazmaz; ödemeler bina yıkıldıktan ve başvuru onaylandıktan sonra başlar.",
    path: "/kentsel-donusum/bilgi-bankasi/kira-yardimi-ne-zaman-baslar-ne-zaman-yatar/",
  },
  {
    q: "Kentsel dönüşümde taşınma yardımı ne kadar?",
    a: "Yarısı Bizden kampanyasında İstanbul'daki riskli konut ve iş yerleri için 125.000 TL tahliye ve taşınma desteği tek seferde ödenir; dairede kiracı oturuyorsa kiracıya, oturmuyorsa ev sahibine. Kiracı ayrıca aylık kira yardımının iki katını tek seferde alabilir.",
    path: "/kentsel-donusum/bilgi-bankasi/kentsel-donusumde-tasinma-yardimi-ne-kadar/",
  },
  {
    q: "Tek bir malik riskli yapı tespiti yaptırabilir mi?",
    a: "Evet. Maliklerden herhangi biri, diğerlerinin onayı olmadan lisanslı kuruluşa başvurabilir; masraf başvurana aittir. Tespit engellenirse idare kolluk desteğiyle yaptırır.",
    path: "/kentsel-donusum/bilgi-bankasi/tek-malik-riskli-yapi-tespiti-yaptirabilir-mi/",
  },
  {
    q: "Anlaşmayan malikin hissesi nasıl satılır?",
    a: "Salt çoğunluk kararına katılmayan malikin arsa payı, lisanslı değerleme raporuyla belirlenen rayiç değerden az olmamak üzere açık artırmayla önce anlaşan paydaşlara satılır; alıcı bedeli yedi gün içinde yatırır.",
    path: "/kentsel-donusum/bilgi-bankasi/anlasmayan-malikin-hissesi-nasil-satilir/",
  },
  {
    q: "Müteahhit kendi payındaki daireleri ne zaman satabilir?",
    a: "6306 sayılı Kanun'a göre ancak inşaatın ilerleme seviyesine göre ve idarenin izniyle: idare tamamlanma oranını belirler ve bu oranın yüzde on altındaki oranda satışa izin verir. Daha fazlası için bütün maliklerin muvafakati gerekir.",
    path: "/kentsel-donusum/bilgi-bankasi/muteahhit-kendi-payindaki-daireleri-ne-zaman-satabilir/",
  },
  {
    q: "Müteahhidin borcu yüzünden arsaya haciz gelir mi?",
    a: "Taşınmaz müteahhide devredilmişse, malikler adına kat irtifakı kuruluncaya kadar müteahhidin üçüncü kişilere borçları nedeniyle haciz ve tedbir uygulanamaz. Yapım işine başlanmasından itibaren altı ay içinde kat irtifakı kurulmazsa koruma sona erer.",
    path: "/kentsel-donusum/bilgi-bankasi/muteahhidin-borcu-yuzunden-arsaya-haciz-gelir-mi/",
  },
  {
    q: "Yıkım ruhsatı nasıl alınır?",
    a: "Maliklerden birinin veya vekilinin başvurusuyla, diğer maliklerin onayı aranmadan altı iş günü içinde düzenlenir. Binanın tahliye edildiğini ve elektrik, su, doğal gazın kapatıldığını gösteren belgeler istenir.",
    path: "/kentsel-donusum/bilgi-bankasi/yikim-ruhsati-nasil-alinir/",
  },
  {
    q: "Riskli yapıda elektrik, su ve doğal gaz kesilir mi?",
    a: "Yönetmelik'in süresinde yıkılmayan riskli yapılarda hizmetlerin kesilmesini öngören hükmünün yürütmesi Danıştay Dördüncü Dairesince 12 Şubat 2026'da durduruldu. Yıkım ruhsatı için aboneliklerin kapatılmış olması yine aranır.",
    path: "/kentsel-donusum/bilgi-bankasi/riskli-yapida-elektrik-su-dogalgaz-kesilir-mi/",
  },
  {
    q: "Yeni binada iskân ne zaman alınır?",
    a: "Bina ruhsatına uygun tamamlandığında ruhsatı veren idareden alınır; idare başvuruyu en geç 30 gün içinde sonuçlandırır. İskânı alınmayan yapıya elektrik, su ve kanalizasyon hizmeti verilmez.",
    path: "/kentsel-donusum/bilgi-bankasi/yeni-binada-iskan-ne-zaman-alinir/",
  },
  {
    q: "İstanbul'un bir ilçesinde kentsel dönüşüm için hangi kuruma gidilir?",
    a: "Riskli yapı tespiti için lisanslı kuruluşa; yıkım ruhsatı, yapı ruhsatı ve kira yardımı için binanın bulunduğu ilçe belediyesine; tespite itiraz ve hisse satışı için Bakanlığın İstanbul'daki Kentsel Dönüşüm Müdürlüğü'ne.",
    path: "/kentsel-donusum/bilgi-bankasi/kentsel-donusum-baskanligi-ve-il-mudurlugu-ne-yapar/",
  },
  {
    q: "Riskli yapı ne kadar sürede boşaltılır?",
    a: "Yıktırma için maliklere 90 günü geçmemek üzere süre verilir; kira yardımı bina boşaltılıp yıkıldıktan sonra başlar.",
    path: "/kentsel-donusum/",
  },
  {
    q: "İstanbul'da kira yardımı ne kadar?",
    // Düz metin olmalı: çeviri anahtarı metnin kendisidir (`${CHECKED}` yazılınca İngilizce/Arapça karşılığı bulunamıyordu)
    a: "Aylık 8.000 TL (Çevre, Şehircilik ve İklim Değişikliği Bakanlığı; Aralık 2024'ten beri geçerli, 18 Aralık 2026 itibarıyla 2027 tablosu açıklanmadı). İBB, Yarısı Bizden'e uygun maliklere aynı tutarda ek kira ödeyeceğini duyurdu; bu ek kira için açıklanmış bir meclis kararı yok (22 Aralık 2026).",
    path: "/devlet-destekleri/",
  },
  {
    // Basın kaynaklı (Karar, Sputnik); resmî karar metni yayımlanınca karşılaştırın
    q: "İBB'nin geri ödemesiz kentsel dönüşüm desteği ne kadar, kimler alabilir?",
    a: "Haberlere göre İBB Meclisi Aralık 2026'da kabul etti: konut başına en çok 1.300.000 TL, iş yeri başına en çok 650.000 TL, geri ödemesiz. İlk etapta 8 ilçede (Fatih, Zeytinburnu, Bakırköy, Küçükçekmece, Avcılar, Beylikdüzü, Büyükçekmece, Silivri); İBB hızlı taramasında D veya E sınıfı çıkan riskli yapılar için. Yarısı Bizden'den yararlananlar alamaz, ayrıca kira yardımı ödenmez. Başvuru İstanbul Yenileniyor platformundan; koşulları İBB'nin duyurusundan teyit edin.",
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
    a: "1992'de Kemal Kanca tarafından aile şirketi olarak kuruldu; bugün 2. nesil temsilci Yusuf Kanca ile Mehmet Yıldız yürütüyor. YKM, Kanca İnşaat'ın bir kuruluşudur; Bir İstanbul Yapı da Kanca İnşaat markasıdır.",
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
    path: "/kentsel-donusum/hesaplama/",
  },
];
