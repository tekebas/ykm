"""İstanbul ilçe rehberleri, ikinci dalga: ilk 8 ilçe dışındaki 31 ilçe (firma tüm İstanbul'da çalışıyor).

Yazım kuralları guides.py ile aynıdır:
- Her ilçenin metni o ilçenin kendine özgü koşullarına (zemin/topoğrafya, yapı stoku, koruma alanları,
  havza/orman/kıyı, havalimanı vb.) dayanır; şablon kopya değildir.
- Genel ve doğrulanabilir bilgi yazılır; parsel bazında imar/zemin bilgisi her zaman belediyeden ve etüt
  raporlarından teyit edilmelidir. Riskli alan sınırları gibi değişebilen durumlar "teyit edin" diye anılır.
- Uydurma proje, rakam, süre veya tutar yok. 6306'nın güncel hâli: hisseleri oranında SALT çoğunluk.
- Ortak bölümler (süreç adımları, başvuru adresleri, ortak SSS, kaynaklar) guides.py'deki şablondan gelir.
"""

DISTRICTS_WAVE2 = [
    {
        "name": "Adalar",
        "slug": "adalar",
        "municipality": ("Adalar Belediyesi", "https://www.adalar.bel.tr/"),
        "focus": "sit alanı, tescilli ahşap köşkler ve deniz yolu lojistiği",
        "summary": "Adalar'da kentsel dönüşüm, yasal olarak 6306 sayılı Kanun'a göre riskli yapı tespiti ve "
        "maliklerin hisseleri oranında salt çoğunlukla aldığı kararla yürür; ancak uygulamayı belirleyen asıl "
        "çerçeve koruma mevzuatıdır. Adaların sit alanı statüsü ve çok sayıdaki tescilli ahşap yapı nedeniyle "
        "burada çoğu zaman yıkıp yeniden yapmak yerine güçlendirme veya restorasyon gündeme gelir.",
        "notes": [
            "Adaların büyük bölümü sit alanı kapsamındadır; yapılaşma koşulları koruma amaçlı imar planına ve "
            "koruma bölge kurulu kararlarına bağlıdır, kat ve alan artışı beklentisi genellikle gerçekçi değildir.",
            "Tescilli bir yapıda riskli bulunsa bile yapının yıkılıp serbestçe yeniden yapılması mümkün "
            "olmayabilir; rölöve, restitüsyon ve restorasyon projeleri kurul onayıyla yürütülür.",
            "Malzeme ve iş makinesi ulaşımı deniz yoluyla ve sınırlı araç izniyle yapıldığı için şantiye "
            "lojistiği bütçe ve takvimde ayrı bir kalem olarak planlanmalıdır.",
        ],
        "extra_faq": [
            (
                "Adalar'da tescilli ahşap köşkümüz için kentsel dönüşüm yapılabilir mi?",
                "<p>Tescilli yapılarda süreç, kültür varlıklarını koruma mevzuatına göre ilerler. Yapının riskli "
                "olup olmadığı tespit ettirilebilir; ancak müdahale biçimi (güçlendirme, restorasyon veya aslına "
                "uygun yeniden yapım) koruma bölge kurulunun onayına bağlıdır. Önce yapının tescil durumu ve "
                "koruma grubu öğrenilmelidir.</p>",
            ),
        ],
    },
    {
        "name": "Arnavutköy",
        "slug": "arnavutkoy",
        "municipality": ("Arnavutköy Belediyesi", "https://www.arnavutkoy.bel.tr/"),
        "focus": "yapı kayıt belgeli yapılar, havza ve havalimanı çevresi",
        "summary": "Arnavutköy'de kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespitiyle başlar ve "
        "malikler hisseleri oranında salt çoğunlukla karar alır. Geniş kırsal alanları, köy yerleşimleri ve hızla "
        "büyüyen konut bölgeleri olan ilçede, binanın imar planı içinde olup olmadığı ve yasal durumu dönüşümün "
        "hangi koşullarla yapılabileceğini belirleyen ilk sorudur.",
        "notes": [
            "Yapı kayıt belgesiyle kayda alınmış yapılarda belge, yeni binaya kendiliğinden imar hakkı "
            "kazandırmaz; yeni proje yürürlükteki imar planına göre ruhsatlandırılır.",
            "İçme suyu havzalarına ve orman alanlarına yakın bölgelerde yapılaşma, koruma kuşaklarına göre "
            "sınırlanabilir; parselin hangi kuşakta kaldığı plan notlarından teyit edilmelidir.",
            "İstanbul Havalimanı çevresinde uçuş güvenliği nedeniyle yükseklik sınırlamaları bulunabilir; kat "
            "sayısı hesabında bu kısıtlar da dikkate alınmalıdır.",
        ],
        "extra_faq": [
            (
                "Arnavutköy'de yapı kayıt belgeli binamız dönüşüme girebilir mi?",
                "<p>Girebilir. Riskli yapı tespiti binanın ruhsat durumundan bağımsız yapılabilir. Ancak yeni bina "
                "yürürlükteki imar planına göre projelendirileceği için, mevcut alanın tamamının yeni projede "
                "karşılanacağı varsayılmamalı; paylaşım bu gerçeğe göre konuşulmalıdır.</p>",
            ),
        ],
    },
    {
        "name": "Ataşehir",
        "slug": "atasehir",
        "municipality": ("Ataşehir Belediyesi", "https://www.atasehir.bel.tr/"),
        "focus": "kooperatif binaları, eski mahalleler ve site tipi yapılar",
        "summary": "Ataşehir'de kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespiti ve maliklerin hisseleri "
        "oranında salt çoğunlukla aldığı kararla ilerler. İlçede yeni yüksek yapılarla İçerenköy, Kayışdağı ve "
        "Küçükbakkalköy gibi daha eski dokular yan yana bulunduğundan, dönüşüm ihtiyacı ve imkânı mahalleden "
        "mahalleye belirgin biçimde değişir.",
        "notes": [
            "Kooperatif eliyle yapılmış eski binalarda kat mülkiyetine geçilmemiş veya hisseli tapu durumları "
            "olabilir; malik listesi ve arsa payları tapudan güncel olarak çıkarılmadan karar süreci başlamamalıdır.",
            "Eski mahallelerde parsel ölçekleri küçük olabildiğinden otopark ve sığınak gereklerinin yeni projede "
            "nasıl karşılanacağı erken aşamada netleştirilmelidir.",
            "Kayışdağı eteklerindeki eğimli parsellerde kazı ve istinat maliyetleri bütçeyi etkileyebilir.",
        ],
        "extra_faq": [
            (
                "Ataşehir'de kat irtifakı olmayan hisseli tapulu binada karar nasıl alınır?",
                "<p>Hisseli tapuda da karar, paydaşların tapudaki hisseleri oranında salt çoğunlukla alınır. "
                "Önemli olan güncel tapu kayıtlarına göre tüm paydaşların ve hisselerinin doğru belirlenmesidir; "
                "veraset nedeniyle paylaşılmamış hisseler de bu hesaba dahildir.</p>",
            ),
        ],
    },
    {
        "name": "Bağcılar",
        "slug": "bagcilar",
        "municipality": ("Bağcılar Belediyesi", "https://www.bagcilar.bel.tr/"),
        "focus": "yoğun yapılaşma, ruhsatsız katlar ve dar parseller",
        "summary": "Bağcılar'da kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespitiyle başlar; malikler "
        "hisseleri oranında salt çoğunlukla karar alır ve yeni bina belediyeden ruhsat alınarak yapılır. Hızlı "
        "ve yoğun yapılaşmanın yaşandığı ilçede ruhsat dışı eklenmiş katlar ve dar, bitişik parseller, yeni "
        "projede paylaşımı belirleyen en hassas konulardır.",
        "notes": [
            "Sonradan ruhsatsız eklenmiş katlar yeni projede kendiliğinden hak sayılmaz; esas alınan hak imar "
            "planıdır. Bu katların paylaşımda nasıl değerlendirileceği malikler arasında açıkça kararlaştırılmalıdır.",
            "Dar ve bitişik nizamlı parsellerde otopark yükümlülüğü proje içinde karşılanamayabilir; parsel "
            "birleştirme veya otopark bedeli seçenekleri karşılaştırılmalıdır.",
            "Zemin katlarda dükkân ve atölye bulunan binalarda, ticari malik ve kiracıların taşınma takvimi "
            "sözleşme aşamasında planlanmalıdır.",
        ],
        "extra_faq": [
            (
                "Bağcılar'da binamızın bazı katları ruhsatsız, yine de dönüşüm yapılabilir mi?",
                "<p>Evet. Riskli yapı tespiti ruhsat durumundan bağımsızdır. Yeni bina ise yürürlükteki imar "
                "planına göre ruhsatlandırılır; bu nedenle ruhsatsız katların yeni projede karşılığı olacağı "
                "varsayılmamalı, paylaşım oranı imar hakkı netleştikten sonra konuşulmalıdır.</p>",
            ),
        ],
    },
    {
        "name": "Başakşehir",
        "slug": "basaksehir",
        "municipality": ("Başakşehir Belediyesi", "https://www.basaksehir.bel.tr/"),
        "focus": "görece yeni siteler, çok bloklu yapılar ve havza alanları",
        "summary": "Başakşehir'de kentsel dönüşüm, diğer ilçelerde olduğu gibi 6306 sayılı Kanun'a göre riskli yapı "
        "tespiti ve maliklerin hisseleri oranında salt çoğunlukla aldığı kararla yürür. Yapı stoku İstanbul "
        "ortalamasına göre daha yeni olsa da Altınşehir ve Şahintepe gibi eski dokular ile güncel deprem "
        "yönetmeliğinden önce yapılmış siteler ayrıca değerlendirilmelidir.",
        "notes": [
            "Görece yeni binalarda da yapım dönemindeki yönetmelik, beton kalitesi ve uygulama denetimi binanın "
            "deprem performansını belirler; yapım yılı tek başına güvenlik göstergesi değildir.",
            "Çok bloklu sitelerde ortak alanlar, otopark ve yönetim planı tüm siteyi ilgilendirdiğinden blok "
            "bazında karar alınsa bile site geneli bir yol haritası gerekir.",
            "Kuzeydeki içme suyu havzası ve koruma alanlarına yakın parsellerde yapılaşma koşulları plan "
            "notlarıyla teyit edilmelidir.",
        ],
        "extra_faq": [
            (
                "Başakşehir'de 2000 sonrası yapılmış binamız için risk tespiti gerekir mi?",
                "<p>Zorunlu değildir; ancak binada beton kalitesi, donatı veya sonradan yapılan tadilatlar konusunda "
                "şüphe varsa riskli yapı tespiti ya da performans analizi yaptırmak doğru bilgi sağlar. Sonuç, "
                "yıkıp yeniden yapma yerine güçlendirme veya hiçbir işlem gerekmediği yönünde de çıkabilir.</p>",
            ),
        ],
    },
    {
        "name": "Bayrampaşa",
        "slug": "bayrampasa",
        "municipality": ("Bayrampaşa Belediyesi", "https://www.bayrampasa.bel.tr/"),
        "focus": "konut-ticaret karma binalar ve eski sanayi parselleri",
        "summary": "Bayrampaşa'da kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespitiyle başlar ve malikler "
        "hisseleri oranında salt çoğunlukla karar alır. Konut, ticaret ve küçük sanayinin iç içe geliştiği "
        "ilçede, alt katında dükkân veya atölye bulunan karma binalar ve eski sanayi parsellerinin imar "
        "fonksiyonu dönüşüm planlamasında öne çıkar.",
        "notes": [
            "Karma binalarda dükkân maliklerinin arsa payı karar çoğunluğunu doğrudan etkiler; ticari "
            "bölümlerin yeni projede nerede ve hangi büyüklükte yer alacağı baştan konuşulmalıdır.",
            "Eski sanayi veya depo kullanımlı parsellerde imar planındaki fonksiyon konut olmayabilir; "
            "plan fonksiyonu teyit edilmeden konut projesi varsayılmamalıdır.",
            "Ana arterlere ve raylı sistem hatlarına yakın parsellerde plan değişiklikleri ve trafik "
            "kısıtları şantiye planlamasını etkileyebilir.",
        ],
        "extra_faq": [
            (
                "Bayrampaşa'da binamızın altındaki dükkânlar kararda nasıl sayılır?",
                "<p>Dükkânlar da bağımsız bölümdür ve malikleri, tapudaki arsa payları oranında karara katılır. "
                "Kat sayısı veya kişi sayısı değil arsa payı esas alındığı için büyük arsa paylı ticari bölümler "
                "çoğunluğun oluşmasında belirleyici olabilir.</p>",
            ),
        ],
    },
    {
        "name": "Beşiktaş",
        "slug": "besiktas",
        "municipality": ("Beşiktaş Belediyesi", "https://www.besiktas.bel.tr/"),
        "focus": "Boğaziçi sınırlamaları, yüksek arsa değeri ve eski apartmanlar",
        "summary": "Beşiktaş'ta kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespiti ve maliklerin hisseleri "
        "oranında salt çoğunlukla aldığı kararla yürür. Boğaziçi kıyısındaki mahallelerde Boğaziçi Kanunu, "
        "Levent ve Etiler gibi bölgelerdeki eski apartmanlarda ise mevcut yapının imar planındaki haktan büyük "
        "olabilmesi, projenin ölçeğini ve finansman modelini belirler.",
        "notes": [
            "Ortaköy, Bebek ve Kuruçeşme gibi Boğaziçi alanındaki mahallelerde 2960 sayılı Boğaziçi Kanunu ve "
            "ilgili planlar yapılaşmayı sınırlar; mevcut alanın korunması bile her zaman mümkün olmayabilir.",
            "Arsa değerinin yüksek, ek imar hakkının sınırlı olduğu durumlarda anahtar teslim (maliklerin "
            "inşaat bedelini üstlendiği) model, kat karşılığına göre daha uygulanabilir olabilir.",
            "Tescilli yapı ve sit alanı sınırlarındaki parsellerde koruma bölge kurulu onayı takvime eklenmelidir.",
        ],
        "extra_faq": [
            (
                "Beşiktaş'ta kat karşılığı yerine anahtar teslim neden öne çıkıyor?",
                "<p>Kat karşılığında müteahhidin maliyeti, yeni projede kendisine kalan bölümlerle karşılanır. "
                "İmar hakkı artmıyor veya azalıyorsa müteahhide kalacak alan sınırlı olur. Bu durumda maliklerin "
                "inşaat bedelini ödediği anahtar teslim model, mevcut büyüklükleri korumanın daha gerçekçi yolu "
                "olabilir.</p>",
            ),
        ],
    },
    {
        "name": "Beykoz",
        "slug": "beykoz",
        "municipality": ("Beykoz Belediyesi", "https://www.beykoz.bel.tr/"),
        "focus": "orman ve 2B alanları, Boğaziçi ve köy yerleşimleri",
        "summary": "Beykoz'da kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespitiyle başlar ve maliklerin "
        "hisseleri oranında salt çoğunlukla aldığı kararla ilerler. İlçenin büyük bölümü orman ve koruma "
        "alanlarından oluştuğu, kıyı kesimi de Boğaziçi alanında kaldığı için önce parselin tapu niteliği ve "
        "hangi yapılaşma rejimine tabi olduğu netleştirilmelidir.",
        "notes": [
            "Orman alanından çıkarılmış (2B) arazilerde veya köy yerleşik alanlarında tapu niteliği ve imar "
            "durumu, dönüşümün mümkün olup olmadığını belirleyen ilk konudur.",
            "Kıyı ve öngörünüm bölgelerinde Boğaziçi Kanunu yapı yüksekliğini ve alanını sınırlar; ek kat "
            "beklentisi yerine güvenli bir bina hedeflenmelidir.",
            "Kavacık ve Çubuklu gibi daha yoğun konut bölgelerinde eğimli parseller, kazı ve istinat "
            "maliyetlerini artırabilir.",
        ],
        "extra_faq": [
            (
                "Beykoz'da 2B arazisindeki binamız için dönüşüm mümkün mü?",
                "<p>Önce taşınmazın tapu kaydı ve güncel imar durumu öğrenilmelidir. Tapusu ve imar planı olan "
                "parsellerde süreç diğer binalardaki gibi yürür; mülkiyeti veya planı netleşmemiş alanlarda ruhsat "
                "alınamayacağı için dönüşüm planı bu sorunlar çözülmeden kesinleştirilmemelidir.</p>",
            ),
        ],
    },
    {
        "name": "Beylikdüzü",
        "slug": "beylikduzu",
        "municipality": ("Beylikdüzü Belediyesi", "https://www.beylikduzu.bel.tr/"),
        "focus": "yüksek katlı siteler, sahil yamaçları ve çok malikli yapılar",
        "summary": "Beylikdüzü'nde kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespiti ve maliklerin "
        "hisseleri oranında salt çoğunlukla aldığı kararla yürür. Büyük kısmı son otuz yılda yapılaşan ilçede "
        "çok bloklu, yüksek katlı siteler ağırlıktadır; sahile yakın yamaç bölgelerde ise zemin ve şev "
        "stabilitesi parsele özgü olarak incelenmelidir.",
        "notes": [
            "Yüksek katlı ve çok sayıda bağımsız bölümlü binalarda malik sayısı fazladır; tebligat, toplantı ve "
            "karar süreci planlı yürütülmezse takvim uzar.",
            "Gürpınar ve Yakuplu gibi sahil kesimlerinde eğimli ve heyelana duyarlı olabilecek alanlar "
            "bulunabilir; zemin etüdü ve gerekirse şev önlemleri proje maliyetine yansır.",
            "Görece yeni binalarda dahi yapı denetim dönemi ve uygulama kalitesi değişkendir; karar öncesi "
            "risk tespiti veya performans analizi doğru bilgi sağlar.",
        ],
        "extra_faq": [
            (
                "Beylikdüzü'nde çok malikli yüksek binada karar nasıl alınır?",
                "<p>Karar, kişi sayısına göre değil arsa paylarına göre hisseleri oranında salt çoğunlukla alınır. "
                "Malik sayısı arttıkça adres ve tebligat bilgilerinin doğruluğu önem kazanır; karara katılmayan "
                "maliklere yapılacak bildirim ve süreler mevzuatta düzenlenmiştir.</p>",
            ),
        ],
    },
    {
        "name": "Beyoğlu",
        "slug": "beyoglu",
        "municipality": ("Beyoğlu Belediyesi", "https://www.beyoglu.bel.tr/"),
        "focus": "kentsel sit, tescilli yığma yapılar ve dar sokaklar",
        "summary": "Beyoğlu'nda kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespiti ve maliklerin hisseleri "
        "oranında salt çoğunlukla aldığı kararla yürür; ancak Galata, Cihangir ve Tarlabaşı gibi tarihî "
        "bölgelerde kentsel sit ve tescil kararları uygulamanın sınırlarını çizer. İlçedeki yığma ve eski "
        "betonarme yapıların önemli kısmı için koruma kurulu süreci takvimin belirleyicisidir.",
        "notes": [
            "Kentsel sit alanlarında yeni yapının cephesi, yüksekliği ve kütlesi koruma amaçlı imar planına ve "
            "koruma bölge kurulu onayına bağlıdır; tescilsiz binalar için de kurul görüşü gerekebilir.",
            "Yığma ve tarihî binalarda yıkım yerine güçlendirme veya restorasyon seçeneği, bina sahiplerinin "
            "beklentisiyle birlikte teknik raporla değerlendirilmelidir.",
            "Dar ve eğimli sokaklarda iş makinesi erişimi, malzeme stoğu ve komşu yapıların korunması özel "
            "şantiye planlaması gerektirir.",
        ],
        "extra_faq": [
            (
                "Beyoğlu'nda tarihî yığma binamız riskli çıkarsa yıkılmak zorunda mı?",
                "<p>Binanın tescilli olup olmadığına göre değişir. Tescilli yapılarda müdahale biçimini koruma "
                "bölge kurulu belirler; güçlendirme veya restorasyon öne çıkar. Tescilsiz yapılarda ise yıkım ve "
                "yeniden yapım mümkündür, ancak yeni bina kentsel sit koşullarına uymak zorundadır.</p>",
            ),
        ],
    },
    {
        "name": "Büyükçekmece",
        "slug": "buyukcekmece",
        "municipality": ("Büyükçekmece Belediyesi", "https://www.bcekmece.bel.tr/"),
        "focus": "göl havzası, sahil yazlık siteleri ve kıyı zemini",
        "summary": "Büyükçekmece'de kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespitiyle başlar ve malikler "
        "hisseleri oranında salt çoğunlukla karar alır. Büyükçekmece Gölü su havzası, sahil boyunca uzanan yazlık "
        "siteler ve kıyı zeminleri, ilçede bir binanın hangi koşullarla yeniden yapılabileceğini belirleyen "
        "başlıca etkenlerdir.",
        "notes": [
            "Büyükçekmece Gölü içme suyu havzasındaki parsellerde koruma kuşaklarına göre yapılaşma "
            "sınırlanabilir; plan notları ve havza yönetmeliği birlikte incelenmelidir.",
            "Kumburgaz, Mimarsinan ve çevresindeki eski yazlık sitelerde kooperatif kökenli mülkiyet ve ortak "
            "alan durumu, dönüşüm kararından önce tapuda netleştirilmelidir.",
            "Sahil ve göl kıyısına yakın alüvyon veya dolgu zeminlerde zemin iyileştirme ihtiyacı etüt "
            "raporuyla belirlenir.",
        ],
        "extra_faq": [
            (
                "Büyükçekmece'de yazlık sitemiz kentsel dönüşüme girebilir mi?",
                "<p>Girebilir. Sürekli oturulmayan yazlık binalar da riskli yapı tespitine başvurabilir. Ancak "
                "site içinde çok sayıda blok varsa ortak alanlar, altyapı ve imar hakları tüm siteyi "
                "ilgilendirdiğinden maliklerin site genelinde bir karar çerçevesi oluşturması önerilir.</p>",
            ),
        ],
    },
    {
        "name": "Çatalca",
        "slug": "catalca",
        "municipality": ("Çatalca Belediyesi", "https://www.catalca.bel.tr/"),
        "focus": "kırsal yapılar, müstakil evler ve köy yerleşik alanları",
        "summary": "Çatalca'da kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespitiyle başlar; birden fazla "
        "malikli binalarda malikler hisseleri oranında salt çoğunlukla karar alır. Geniş tarım ve orman "
        "alanlarına yayılan, az katlı ve müstakil yapıların ağırlıkta olduğu ilçede dönüşüm çoğunlukla bina "
        "ölçeğinde yeniden yapım veya güçlendirme biçiminde gerçekleşir.",
        "notes": [
            "Müstakil ve az katlı yapılarda kat karşılığı modeli için yeterli ek imar hakkı çoğu zaman yoktur; "
            "anahtar teslim yapım veya güçlendirme daha gerçekçi seçeneklerdir.",
            "Köy yerleşik alanlarında ve imar planı dışındaki parsellerde yapılaşma koşulları farklı "
            "mevzuata tabidir; ruhsat makamı ve koşullar önceden öğrenilmelidir.",
            "Tarım arazisi niteliğindeki taşınmazlarda konut yapımı ayrıca izne bağlı olabilir; tapudaki "
            "nitelik kontrol edilmelidir.",
        ],
        "extra_faq": [
            (
                "Çatalca'da tek malikli müstakil evimi 6306 kapsamında yenileyebilir miyim?",
                "<p>Evet. Tek malikli yapılar da riskli yapı tespitine başvurabilir; bu durumda çoğunluk kararı "
                "gerekmez. Riskli yapı tespitinin ardından sunulan destek ve muafiyetler için Bakanlığın güncel "
                "duyurularını esas alın.</p>",
            ),
        ],
    },
    {
        "name": "Çekmeköy",
        "slug": "cekmekoy",
        "municipality": ("Çekmeköy Belediyesi", "https://www.cekmekoy.bel.tr/"),
        "focus": "orman sınırı, Ömerli havzası ve eğimli parseller",
        "summary": "Çekmeköy'de kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespiti ve maliklerin hisseleri "
        "oranında salt çoğunlukla aldığı kararla yürür. Orman alanları ve Ömerli Barajı havzasıyla çevrili, "
        "son dönemde hızla yapılaşan ilçede parselin havza ve orman sınırına göre konumu ile eğim, yeni projenin "
        "ölçeğini belirler.",
        "notes": [
            "Ömerli havzası koruma kuşaklarındaki parsellerde yoğunluk ve kat sınırlamaları bulunabilir; "
            "plan notları ve havza yönetmeliği birlikte değerlendirilmelidir.",
            "Orman sınırına komşu parsellerde yapı yaklaşma mesafeleri ve orman mevzuatı ayrıca kontrol edilmelidir.",
            "Taşdelen ve çevresindeki eğimli bölgelerde istinat ve drenaj önlemleri maliyete eklenmelidir.",
        ],
        "extra_faq": [
            (
                "Çekmeköy'de binamız havza alanındaysa dönüşüm yapılabilir mi?",
                "<p>Yapılabilir; ancak yeni bina, parselin bulunduğu koruma kuşağının izin verdiği yoğunlukta "
                "yapılır. Bu sınırlar mevcut binadan daha az alan anlamına gelebileceğinden, paylaşım görüşmeleri "
                "imar durumu öğrenildikten sonra yapılmalıdır.</p>",
            ),
        ],
    },
    {
        "name": "Esenler",
        "slug": "esenler",
        "municipality": ("Esenler Belediyesi", "https://www.esenler.bel.tr/"),
        "focus": "alan bazlı dönüşüm, yoğun doku ve hisseli tapular",
        "summary": "Esenler'de kentsel dönüşüm 6306 sayılı Kanun'a göre bina bazında riskli yapı tespitiyle veya ilan "
        "edilmiş riskli alanlarda alan bazında yürür; her iki yolda da malikler hisseleri oranında salt "
        "çoğunlukla karar alır. İlçede geniş bölgelerin geçmişte alan bazlı dönüşüm kapsamına alınmış olması, "
        "sürecin hangi kurallarla ilerleyeceğini baştan belirler.",
        "notes": [
            "Parselinizin ilan edilmiş bir riskli alan içinde olup olmadığını İl Müdürlüğü ve belediyeden teyit "
            "edin; riskli alanlarda plan, uygulama ve hak sahipliği kuralları bina bazlı dönüşümden farklıdır.",
            "Yoğun ve plansız gelişmiş dokuda hisseli tapu ve paylaşılmamış miras hisseleri sık görülür; "
            "malik listesinin doğruluğu karar sürecinin temelidir.",
            "Dar sokaklarda yıkım ve inşaat lojistiği ile bitişik binaların güvenliği önceden planlanmalıdır.",
        ],
        "extra_faq": [
            (
                "Esenler'de binam riskli alan içindeyse ne değişir?",
                "<p>Riskli alanlarda dönüşüm, idarenin hazırladığı plan ve uygulama esaslarına göre alan bütününde "
                "yürür; bina bazındaki tek başına dönüşümden farklı adımlar ve hak sahipliği kuralları "
                "uygulanabilir. Önce parselin güncel statüsü resmi olarak öğrenilmelidir.</p>",
            ),
        ],
    },
    {
        "name": "Esenyurt",
        "slug": "esenyurt",
        "municipality": ("Esenyurt Belediyesi", "https://www.esenyurt.bel.tr/"),
        "focus": "hızlı yapılaşma, çok malikli siteler ve uygulama kalitesi",
        "summary": "Esenyurt'ta kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespitiyle başlar ve malikler "
        "hisseleri oranında salt çoğunlukla karar alır. İstanbul'un en kalabalık ilçelerinden biri olan "
        "Esenyurt'ta yapı stokunun büyük kısmı kısa sürede üretildiği için binanın yaşından çok yapım kalitesi "
        "ve zemin koşulları belirleyicidir.",
        "notes": [
            "Kısa sürede yapılan binalarda beton kalitesi ve donatı uygulaması büyük farklılık gösterebilir; "
            "yeni görünen bir bina için de risk tespiti doğru bilgi sağlar.",
            "Çok bloklu ve çok sayıda bağımsız bölümlü sitelerde malik iletişimi, toplantı ve tebligat "
            "süreci erken planlanmalıdır.",
            "Eski köy çekirdeklerindeki az katlı yapılarla yeni yüksek bloklar arasında imar hakları ve zemin "
            "koşulları farklıdır; komşu parseller emsal alınmamalıdır.",
        ],
        "extra_faq": [
            (
                "Esenyurt'ta yeni sayılan binamız riskli çıkabilir mi?",
                "<p>Çıkabilir. Riskli yapı tespiti binanın yaşına değil, yerinde alınan beton örnekleri, donatı "
                "tespiti ve zemin bilgisine dayalı analize göre yapılır. Bu nedenle yapım yılı yeni olsa bile "
                "şüphe varsa lisanslı kuruluşa tespit yaptırılması önerilir.</p>",
            ),
        ],
    },
    {
        "name": "Eyüpsultan",
        "slug": "eyupsultan",
        "municipality": ("Eyüpsultan Belediyesi", "https://www.eyupsultan.bel.tr/"),
        "focus": "tarihî çekirdek, Haliç kıyısı ve kuzeydeki havza alanları",
        "summary": "Eyüpsultan'da kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespiti ve maliklerin hisseleri "
        "oranında salt çoğunlukla aldığı kararla yürür. Tarihî çekirdek ve Haliç kıyısından Alibeyköy'ün yoğun "
        "konut bölgelerine, kuzeyde Göktürk ve Kemerburgaz'ın orman ve havza alanlarına uzanan ilçede "
        "yapılaşma koşulları bölgeden bölgeye köklü biçimde değişir.",
        "notes": [
            "Eyüp Sultan Camii çevresi ve Haliç kıyısındaki tarihî dokuda sit ve tescil kararları yeni yapının "
            "kütlesini ve cephesini belirler; koruma bölge kurulu onayı gerekir.",
            "Alibeyköy Barajı havzası ve kuzeydeki orman alanlarına yakın parsellerde yoğunluk sınırlamaları "
            "bulunabilir.",
            "Göktürk ve Kemerburgaz'daki villa ve az katlı sitelerde dönüşüm çoğunlukla anahtar teslim veya "
            "güçlendirme olarak planlanır.",
        ],
        "extra_faq": [
            (
                "Eyüpsultan'da villa sitemizde dönüşüm nasıl planlanır?",
                "<p>Villa ve az katlı sitelerde imar hakkı çoğunlukla mevcut yapıya yakındır, bu yüzden kat "
                "karşılığı için sınırlı alan kalır. Maliklerin inşaat bedelini üstlendiği anahtar teslim model veya "
                "teknik raporla mümkünse güçlendirme değerlendirilmelidir.</p>",
            ),
        ],
    },
    {
        "name": "Fatih",
        "slug": "fatih",
        "municipality": ("Fatih Belediyesi", "https://www.fatih.bel.tr/"),
        "focus": "Tarihî Yarımada, arkeolojik sit ve tescilli yapılar",
        "summary": "Fatih'te kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespiti ve maliklerin hisseleri "
        "oranında salt çoğunlukla aldığı kararla yürür; ancak ilçenin tamamına yakını Tarihî Yarımada'nın "
        "koruma alanları içinde kaldığı için koruma mevzuatı belirleyicidir. Kentsel ve arkeolojik sit kararları, "
        "tescilli yapılar ve siluet kısıtları yeni binanın her aşamasını etkiler.",
        "notes": [
            "Arkeolojik sit alanlarında temel kazısı müze müdürlüğünün denetiminde yapılabilir; buluntu çıkması "
            "hâlinde çalışma durabilir ve takvim uzayabilir.",
            "Koruma amaçlı imar planı, yapı yüksekliğini ve kütlesini tarihî siluete göre sınırlar; mevcut alanın "
            "aşılması çoğunlukla mümkün değildir.",
            "Tescilli ve yığma yapılarda güçlendirme veya restorasyon, kurul onaylı projeyle yürütülür.",
        ],
        "extra_faq": [
            (
                "Fatih'te inşaat kazısında tarihî kalıntı çıkarsa ne olur?",
                "<p>Kazı sırasında kültür varlığı bulunursa çalışma durdurulur ve ilgili müze müdürlüğüne "
                "bildirilir. Buluntunun niteliğine göre koruma bölge kurulu karar verir; proje değişikliği "
                "gerekebilir. Bu risk, arkeolojik sit alanlarında takvim ve sözleşme hazırlanırken dikkate "
                "alınmalıdır.</p>",
            ),
        ],
    },
    {
        "name": "Gaziosmanpaşa",
        "slug": "gaziosmanpasa",
        "municipality": ("Gaziosmanpaşa Belediyesi", "https://www.gaziosmanpasa.bel.tr/"),
        "focus": "eğimli yamaçlar, plansız gelişim ve alan bazlı projeler",
        "summary": "Gaziosmanpaşa'da kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespitiyle başlar ve "
        "malikler hisseleri oranında salt çoğunlukla karar alır. Eğimli arazide hızlı ve büyük ölçüde plansız gelişmiş "
        "olan ilçede bazı bölgeler alan bazlı dönüşüm projelerine konu olmuştur; bu yüzden önce parselin hangi "
        "statüde olduğu teyit edilmelidir.",
        "notes": [
            "Sarıgöl gibi bazı bölgelerde alan bazlı dönüşüm uygulamaları yürütülmüştür; parselinizin riskli alan "
            "veya proje alanı içinde olup olmadığını İl Müdürlüğü ve belediyeden öğrenin.",
            "Yamaç parsellerde istinat yapıları, kazı ve drenaj maliyetleri yeni projenin bütçesinde önemli bir "
            "pay tutabilir.",
            "Ruhsat dışı eklenen katlar ve hisseli tapular paylaşım görüşmelerinde netleştirilmesi gereken konulardır.",
        ],
        "extra_faq": [
            (
                "Gaziosmanpaşa'da yamaçtaki binamızda dönüşüm maliyeti neden farklı olabilir?",
                "<p>Eğimli parsellerde kazı hacmi, istinat duvarları ve drenaj önlemleri düz parsellere göre "
                "artabilir. Bu kalemler zemin etüdü ve projeyle netleşir; kat karşılığı oranının sözleşmeden önce "
                "bu bilgilere göre konuşulması gerekir.</p>",
            ),
        ],
    },
    {
        "name": "Güngören",
        "slug": "gungoren",
        "municipality": ("Güngören Belediyesi", "https://www.gungoren.bel.tr/"),
        "focus": "bitişik nizam, atölyeli binalar ve kiracı tahliyesi",
        "summary": "Güngören'de kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespiti ve maliklerin hisseleri "
        "oranında salt çoğunlukla aldığı kararla yürür. Küçük yüzölçümüne karşın çok yoğun yapılaşmış ilçede, "
        "bitişik nizamlı binalar ile bodrum ve zemin katlarında atölye bulunan yapılar dönüşümün en çok "
        "planlama gerektiren tarafıdır.",
        "notes": [
            "Bitişik binalarda yıkım ve temel kazısı sırasında komşu yapıların güvenliği için iksa önlemleri "
            "proje aşamasında tasarlanmalıdır.",
            "Bodrum ve zemin katlarındaki atölye ve dükkânların kiracılarına yapılacak bildirimler ile taşınma "
            "takvimi, yıkım süreci başlamadan planlanmalıdır.",
            "Komşu parsellerle birleşerek yapılan dönüşüm, otopark ve kat planı verimini artırabilir; her "
            "binada ayrı malik kararı gerekir.",
        ],
        "extra_faq": [
            (
                "Güngören'de binamızda kiracılar varsa dönüşüm nasıl ilerler?",
                "<p>Riskli yapıdaki kira ilişkisinin sona ermesine ilişkin kurallar 6306 sayılı Kanun'da "
                "düzenlenmiştir. Kiracıların yıkım takvimi hakkında erkenden bilgilendirilmesi, ticari kiracılar "
                "için taşınma planının yapılması süreci hızlandırır. Kiracılara yönelik destekler için Bakanlığın "
                "güncel duyurularını esas alın.</p>",
            ),
        ],
    },
    {
        "name": "Kağıthane",
        "slug": "kagithane",
        "municipality": ("Kağıthane Belediyesi", "https://www.kagithane.bel.tr/"),
        "focus": "dere vadisi zemini, yamaç mahalleleri ve eski sanayi alanları",
        "summary": "Kağıthane'de kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespitiyle başlar ve malikler "
        "hisseleri oranında salt çoğunlukla karar alır. Kağıthane Deresi vadisinin taban zemini, iki yandaki "
        "yamaçlarda gelişmiş eski konut mahalleleri ve konuta dönüşen eski sanayi parselleri, ilçede dönüşümün "
        "teknik ve imar koşullarını belirler.",
        "notes": [
            "Dere vadisi tabanındaki parsellerde alüvyon zemin ve yüksek yeraltı suyu, temel sistemi ve bodrum "
            "katlar için özel önlem gerektirebilir.",
            "Yamaçlarda gelişmiş eski mahallelerde dar parsel, eğim ve hisseli tapu birlikte görülebilir; ada "
            "bazında birleşme seçenekleri değerlendirilmelidir.",
            "Eski sanayi parsellerinde plan fonksiyonu ve olası zemin kirliliği konusu konut projesinden önce "
            "kontrol edilmelidir.",
        ],
        "extra_faq": [
            (
                "Kağıthane'de dereye yakın binamız için zemin neden önemli?",
                "<p>Dere yataklarına yakın alanlarda zemin genellikle daha yumuşak ve yeraltı suyu daha yüksektir. "
                "Bu durum deprem etkisini artırabilir ve yeni binada fore kazık veya zemin iyileştirme gibi "
                "önlemleri gerektirebilir. Kesin bilgi parsele özgü zemin etüdüyle alınır.</p>",
            ),
        ],
    },
    {
        "name": "Pendik",
        "slug": "pendik",
        "municipality": ("Pendik Belediyesi", "https://www.pendik.bel.tr/"),
        "focus": "havalimanı yükseklik sınırları, havza ve sahil zemini",
        "summary": "Pendik'te kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespiti ve maliklerin hisseleri "
        "oranında salt çoğunlukla aldığı kararla yürür. Sahilden Kurtköy ve Kaynarca'ya, kuzeyde Ömerli havzasına "
        "uzanan ilçede Sabiha Gökçen Havalimanı çevresindeki yükseklik sınırları ile havza ve kıyı koşulları "
        "yeni projenin boyutunu belirleyebilir.",
        "notes": [
            "Havalimanı yaklaşma alanlarında uçuş güvenliği nedeniyle bina yüksekliği sınırlanabilir; imar "
            "planındaki hakka ek olarak bu kısıtlar da kontrol edilmelidir.",
            "Ömerli havzası koruma kuşaklarına giren kuzey bölgelerde yoğunluk sınırlamaları bulunabilir.",
            "Sahil ve dolgu alanlarına yakın parsellerde zemin etüdü, bodrum kat ve temel çözümünü belirler.",
        ],
        "extra_faq": [
            (
                "Pendik'te havalimanına yakın binamızda kat sayısı sınırlı olur mu?",
                "<p>Olabilir. Havalimanı çevresinde belirlenen yükseklik sınırları imar planındaki haktan daha "
                "kısıtlayıcıysa geçerli olan bu sınırdır. Projelendirmeden önce ilgili kurumdan yükseklik izni "
                "veya görüşü alınması gerekebilir.</p>",
            ),
        ],
    },
    {
        "name": "Sancaktepe",
        "slug": "sancaktepe",
        "municipality": ("Sancaktepe Belediyesi", "https://www.sancaktepe.bel.tr/"),
        "focus": "genç ilçe, yapı kayıt belgeli yapılar ve havza sınırları",
        "summary": "Sancaktepe'de kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespitiyle başlar ve malikler "
        "hisseleri oranında salt çoğunlukla karar alır. 2008'de kurulan ve kısa sürede yoğun yapılaşan ilçede "
        "imar planı öncesinde yapılmış veya yapı kayıt belgesiyle kayda alınmış binalar ile Ömerli havzasına "
        "yakın bölgeler ayrı ayrı değerlendirilmelidir.",
        "notes": [
            "Yapı kayıt belgesi mevcut yapıyı kayda alır, yeni binaya ek imar hakkı vermez; yeni proje güncel "
            "imar planına göre ruhsatlandırılır.",
            "Samandıra ve kuzey kesimlerde havza koruma kuşakları yoğunluğu sınırlayabilir.",
            "Hızlı gelişen bölgelerde imar planı revizyonları sık olabileceğinden güncel plan ve askıdaki plan "
            "değişiklikleri takip edilmelidir.",
        ],
        "extra_faq": [
            (
                "Sancaktepe'de imar planı değişiyorsa dönüşüme ne zaman başlamalıyız?",
                "<p>Askıdaki veya yeni onaylanan plan değişiklikleri parselin yapılaşma hakkını değiştirebilir. "
                "Riskli yapı tespiti beklemeden yapılabilir; ancak paylaşım ve proje görüşmeleri, uygulanacak plan "
                "kesinleştikten sonra yapılmalıdır.</p>",
            ),
        ],
    },
    {
        "name": "Sarıyer",
        "slug": "sariyer",
        "municipality": ("Sarıyer Belediyesi", "https://www.sariyer.bel.tr/"),
        "focus": "Boğaziçi alanı, orman sınırı ve 2B arazileri",
        "summary": "Sarıyer'de kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespiti ve maliklerin hisseleri "
        "oranında salt çoğunlukla aldığı kararla yürür. Boğaziçi kıyısı, Belgrad Ormanı ve kuzeydeki köyler ile "
        "Maslak ve Ayazağa'nın yoğun bölgeleri arasında yapılaşma rejimi tamamen değiştiği için parselin hangi "
        "bölgede kaldığı ilk belirlenmesi gereken konudur.",
        "notes": [
            "Boğaziçi kıyı, öngörünüm ve geri görünüm bölgelerinde Boğaziçi Kanunu yapı yüksekliği ve alanını "
            "sınırlar; mevcut haktan fazlası çoğu zaman mümkün değildir.",
            "Orman sınırına komşu veya 2B niteliğindeki arazilerde tapu ve imar durumu dönüşümün ön koşuludur.",
            "Eğimli Boğaz yamaçlarında istinat yapıları ve heyelan önlemleri maliyeti belirgin biçimde artırabilir.",
        ],
        "extra_faq": [
            (
                "Sarıyer'de Boğaz'a yakın binamızda yeni bina daha küçük olabilir mi?",
                "<p>Olabilir. Boğaziçi alanında geçerli plan ve yönetmelik koşulları, eski binanın yapıldığı "
                "döneme göre daha kısıtlayıcı olabilir. Bu nedenle imar durum belgesiyle yeni yapının alanı "
                "öğrenilmeden paylaşım veya finansman kararı verilmemelidir.</p>",
            ),
        ],
    },
    {
        "name": "Silivri",
        "slug": "silivri",
        "municipality": ("Silivri Belediyesi", "https://www.silivri.bel.tr/"),
        "focus": "yazlık siteler, kıyı zemini ve az katlı yapı stoku",
        "summary": "Silivri'de kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespitiyle başlar ve birden fazla "
        "malikli binalarda malikler hisseleri oranında salt çoğunlukla karar alır. İlçe merkezi, sahil boyunca "
        "yayılan yazlık siteler ve kırsal yerleşimlerden oluşan Silivri'de yapı stoku çoğunlukla az katlıdır ve "
        "Marmara kıyısındaki zemin koşulları ayrıca incelenmelidir.",
        "notes": [
            "Sahil kesimindeki parsellerde kıyı kenar çizgisi ve kıyı mevzuatı yapılaşma koşullarını sınırlayabilir.",
            "Az katlı yazlık sitelerde ek imar hakkı sınırlı olduğundan anahtar teslim yapım veya güçlendirme "
            "çoğu zaman kat karşılığından daha gerçekçidir.",
            "Kıyıya yakın alüvyon veya dolgu zeminlerde zemin etüdü temel sistemini ve maliyeti belirler.",
        ],
        "extra_faq": [
            (
                "Silivri'deki yazlığımız için riskli yapı tespiti yaptırmalı mıyız?",
                "<p>Binada yapım kalitesi, nem ve korozyon hasarı veya sonradan yapılan tadilatlar konusunda şüphe "
                "varsa tespit doğru bilgi sağlar. Sonuç olumsuz çıkarsa malikler, binanın büyüklüğüne ve imar "
                "hakkına göre yeniden yapım ya da güçlendirme seçeneklerini değerlendirebilir.</p>",
            ),
        ],
    },
    {
        "name": "Sultanbeyli",
        "slug": "sultanbeyli",
        "municipality": ("Sultanbeyli Belediyesi", "https://www.sultanbeyli.bel.tr/"),
        "focus": "tapu ve mülkiyet sorunları, plansız gelişim ve havza",
        "summary": "Sultanbeyli'de kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespitiyle başlar ve malikler "
        "hisseleri oranında salt çoğunlukla karar alır. Hızlı ve büyük ölçüde plansız gelişen ilçede mülkiyetin "
        "tapuya ne ölçüde bağlandığı, hisseli tapular ve Ömerli havzasına yakınlık dönüşümün en önemli ön "
        "koşullarıdır.",
        "notes": [
            "Tapu yerine tahsis belgesi, hisseli tapu veya fiilî kullanım ile mülkiyet arasında uyumsuzluk "
            "bulunan parsellerde önce mülkiyet durumu netleştirilmelidir; ruhsat ve tapu işlemleri buna bağlıdır.",
            "Ömerli havzasına giren bölgelerde yoğunluk ve yapılaşma koşulları havza kurallarıyla sınırlanabilir.",
            "Plan öncesi yapılmış binalarda yeni imar planı parsel sınırlarını değiştirmiş olabilir; düzenleme "
            "ortaklık payı ve terk durumu kontrol edilmelidir.",
        ],
        "extra_faq": [
            (
                "Sultanbeyli'de hisseli tapulu binamız dönüşebilir mi?",
                "<p>Dönüşebilir; karar paydaşların hisseleri oranında salt çoğunlukla alınır. Ancak parselde fiilî "
                "kullanım ile tapudaki hisseler uyuşmuyorsa paylaşım anlaşmazlığa açık hâle gelir. Bu nedenle tüm "
                "paydaşların ve hisselerin güncel tapu kaydıyla belirlenmesi ilk adımdır.</p>",
            ),
        ],
    },
    {
        "name": "Sultangazi",
        "slug": "sultangazi",
        "municipality": ("Sultangazi Belediyesi", "https://www.sultangazi.bel.tr/"),
        "focus": "eğimli mahalleler, hisseli tapular ve havza yakınlığı",
        "summary": "Sultangazi'de kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespiti ve maliklerin hisseleri "
        "oranında salt çoğunlukla aldığı kararla yürür. 2008'de kurulan, eğimli arazide hızla gelişmiş ilçede "
        "hisseli tapular, ruhsat dışı katlar ve kuzeydeki havza ile orman alanlarına yakınlık dönüşüm "
        "planlamasının ana başlıklarıdır.",
        "notes": [
            "Hisseli tapu ve paylaşılmamış miras hisselerinde malik listesinin güncel tapu kaydıyla "
            "belirlenmesi, karar sürecinin geçerliliği için şarttır.",
            "Eğimli parsellerde istinat ve kazı maliyetleri kat karşılığı oranını doğrudan etkileyebilir.",
            "Kuzey kesimlerde havza ve orman sınırına yakın parsellerde yapılaşma sınırlamaları plan notlarından "
            "kontrol edilmelidir.",
        ],
        "extra_faq": [
            (
                "Sultangazi'de mirasçılar arasında paylaşılmamış daire karara nasıl katılır?",
                "<p>Paylaşılmamış miras hisselerinde her mirasçı tapudaki payı oranında karara katılır. Mirasçıların "
                "tamamının tespit edilmesi ve tebligat adreslerinin doğru olması, sonradan itiraz riskini azaltır; "
                "gerekirse veraset ve intikal işlemleri önceden tamamlanmalıdır.</p>",
            ),
        ],
    },
    {
        "name": "Şile",
        "slug": "sile",
        "municipality": ("Şile Belediyesi", "https://www.sile.bel.tr/"),
        "focus": "Karadeniz kıyısı, orman alanları ve kırsal yapılar",
        "summary": "Şile'de kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespitiyle başlar; birden fazla "
        "malikli binalarda malikler hisseleri oranında salt çoğunlukla karar alır. Karadeniz kıyısı, geniş orman "
        "alanları ve köy yerleşimlerinden oluşan, düşük yoğunluklu ilçede dönüşüm çoğunlukla müstakil ve az katlı "
        "yapıların yeniden yapımı veya güçlendirilmesi biçimindedir.",
        "notes": [
            "Kıyı kenar çizgisi, kumul ve orman alanlarına yakın parsellerde yapılaşma ayrı mevzuatlarla "
            "sınırlanır; parselin niteliği ve kısıtları önceden öğrenilmelidir.",
            "Köy yerleşik alanlarında ruhsat koşulları imar planlı alanlardan farklıdır.",
            "Nemli kıyı ikliminde korozyon ve malzeme yorgunluğu eski binalarda belirgin olabilir; teknik "
            "inceleme bu hasarları da kapsamalıdır.",
        ],
        "extra_faq": [
            (
                "Şile'de orman alanına yakın evimizi yeniden yapabilir miyiz?",
                "<p>Parselin tapu niteliği ve imar durumu uygunsa yeniden yapım mümkündür; ancak orman sınırına "
                "yakınlık yapı yaklaşma mesafelerini ve yapılaşma koşullarını etkileyebilir. Proje hazırlanmadan önce "
                "belediyeden imar durumu alınmalıdır.</p>",
            ),
        ],
    },
    {
        "name": "Şişli",
        "slug": "sisli",
        "municipality": ("Şişli Belediyesi", "https://www.sisli.bel.tr/"),
        "focus": "tescilli apartmanlar, ofis-konut karma yapılar ve yoğun doku",
        "summary": "Şişli'de kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespiti ve maliklerin hisseleri "
        "oranında salt çoğunlukla aldığı kararla yürür. Nişantaşı ve Kurtuluş gibi bölgelerdeki tarihî "
        "apartmanlar, Mecidiyeköy çevresindeki ofis-konut karma yapılar ve yoğun eski mahalleler, ilçede "
        "dönüşümün çok farklı biçimler almasına yol açar.",
        "notes": [
            "Tescilli veya kentsel sit içindeki apartmanlarda müdahale biçimi koruma bölge kurulu onayına "
            "bağlıdır; cephe ve kütle korunarak güçlendirme gündeme gelebilir.",
            "Ofis ve konut kullanımlı bağımsız bölümlerin bir arada bulunduğu binalarda farklı beklentiler "
            "ve kira gelirleri karar sürecini etkiler; paylaşım ilkeleri baştan yazılı hâle getirilmelidir.",
            "Yoğun dokuda bitişik nizam, dar sokak ve trafik kısıtları şantiye planlamasını belirler.",
        ],
        "extra_faq": [
            (
                "Şişli'de tescilli apartmanımız için güçlendirme mi yeniden yapım mı?",
                "<p>Tescilli yapılarda karar koruma bölge kurulunundur ve çoğunlukla özgün yapıyı koruyan "
                "güçlendirme veya restorasyon öne çıkar. Tescilsiz binalarda seçim, teknik rapor, imar hakkı ve "
                "maliyet karşılaştırmasına göre yapılır.</p>",
            ),
        ],
    },
    {
        "name": "Tuzla",
        "slug": "tuzla",
        "municipality": ("Tuzla Belediyesi", "https://www.tuzla.bel.tr/"),
        "focus": "sanayi bölgelerine yakınlık, sahil dolguları ve yeni siteler",
        "summary": "Tuzla'da kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespitiyle başlar ve malikler "
        "hisseleri oranında salt çoğunlukla karar alır. Organize sanayi ve tersane bölgeleri, sahil boyunca "
        "dolgu ve alüvyon zeminler ile yeni konut siteleri bir arada bulunduğundan, ilçede parselin plan "
        "fonksiyonu ve zemin koşulları dönüşümü belirleyen temel girdilerdir.",
        "notes": [
            "Sanayi alanlarına komşu parsellerde imar planı fonksiyonu ve güvenlik mesafeleri konut yapılaşmasını "
            "etkileyebilir; plan notları dikkatle okunmalıdır.",
            "Sahil kesimindeki dolgu ve alüvyon zeminlerde zemin iyileştirme ihtiyacı, etüt raporuyla erkenden "
            "belirlenmelidir.",
            "Aydınlı ve çevresindeki hızlı gelişen bölgelerde yapı kayıt belgeli yapılar ve plan revizyonları "
            "ayrıca kontrol edilmelidir.",
        ],
        "extra_faq": [
            (
                "Tuzla'da sanayi bölgesine yakın binamızda konut olarak yeniden yapım mümkün mü?",
                "<p>Parselin imar planındaki fonksiyonu konut ise mümkündür. Bazı parsellerde plan fonksiyonu "
                "sanayi, depolama veya karma olabilir; bu durumda konut projesi yapılamaz veya plan değişikliği "
                "gerekir. İmar durum belgesi bu sorunun kesin cevabını verir.</p>",
            ),
        ],
    },
    {
        "name": "Ümraniye",
        "slug": "umraniye",
        "municipality": ("Ümraniye Belediyesi", "https://www.umraniye.bel.tr/"),
        "focus": "yoğun eski mahalleler, plan değişiklikleri ve eğim",
        "summary": "Ümraniye'de kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespiti ve maliklerin hisseleri "
        "oranında salt çoğunlukla aldığı kararla yürür. Hızlı büyüyen ilçede yoğun ve eski konut mahalleleri ile "
        "yeni ticaret ve ofis aksları yan yana geliştiğinden, plan değişikliklerinin parselin yapılaşma hakkına "
        "etkisi dönüşüm kararında belirleyici olabilir.",
        "notes": [
            "Ana arterler çevresindeki plan değişiklikleri bazı parsellerde fonksiyonu veya yoğunluğu değiştirmiş "
            "olabilir; güncel imar durumu esas alınmalıdır.",
            "Eski mahallelerde dar parsel, ruhsat dışı kat ve hisseli tapu birlikte görülebilir; ada bazında "
            "birleşme seçenekleri değerlendirilmelidir.",
            "Eğimli bölgelerde istinat ve kazı maliyetleri, kat karşılığı oranı konuşulmadan önce netleştirilmelidir.",
        ],
        "extra_faq": [
            (
                "Ümraniye'de komşu adalarla birlikte dönüşüm daha mı avantajlı?",
                "<p>Birden fazla parselin birleştirilmesi daha düzenli bir yerleşim, ortak otopark ve verimli kat "
                "planları sağlayabilir. Ancak her parselin malikleri ayrı karar alır ve birleştirme imar planına "
                "uygun olmalıdır; bu nedenle birleşik projeler daha uzun bir hazırlık süreci ister.</p>",
            ),
        ],
    },
    {
        "name": "Zeytinburnu",
        "slug": "zeytinburnu",
        "municipality": ("Zeytinburnu Belediyesi", "https://www.zeytinburnu.bel.tr/"),
        "focus": "kara surları koruma alanı, sahil zemini ve eski yapı stoku",
        "summary": "Zeytinburnu'nda kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespitiyle başlar ve malikler "
        "hisseleri oranında salt çoğunlukla karar alır. İstanbul'da dönüşümün erken gündeme geldiği ilçelerden "
        "biri olan Zeytinburnu'nda eski ve yoğun yapı stoku, sahil zemini ve tarihî kara surlarının koruma alanı "
        "birlikte değerlendirilmelidir.",
        "notes": [
            "Tarihî kara surlarına yakın parsellerde koruma alanı sınırları ve koruma bölge kurulu kararları "
            "yapı yüksekliğini ve yapılaşmayı sınırlayabilir.",
            "Sahile yakın dolgu veya alüvyon zeminlerde zemin etüdü temel çözümünü ve maliyeti belirler.",
            "Eski sanayi ve atölye kullanımlarının bulunduğu parsellerde imar fonksiyonu ve olası zemin "
            "kirliliği konut projesinden önce kontrol edilmelidir.",
        ],
        "extra_faq": [
            (
                "Zeytinburnu'nda surlara yakın binamızda dönüşüm yapılabilir mi?",
                "<p>Yapılabilir; ancak parsel surların koruma alanı içinde veya etkileşim sınırındaysa yeni yapının "
                "yüksekliği ve kütlesi koruma bölge kurulu kararlarına ve koruma amaçlı plana göre belirlenir. İmar "
                "durum belgesi ve kurul kararları proje öncesinde incelenmelidir.</p>",
            ),
        ],
    },
]

# Komşu ve yakın ilçeler (iç linkleme). İlişki simetrik kabul edilir: A, B'yi listeliyorsa B'de de A görünür.
NEIGHBOURS = {
    "adalar": ["kartal", "maltepe", "pendik"],
    "arnavutkoy": ["eyupsultan", "basaksehir", "catalca", "esenyurt"],
    "atasehir": ["kadikoy", "uskudar", "umraniye", "maltepe", "sancaktepe"],
    "avcilar": ["kucukcekmece", "esenyurt", "beylikduzu", "basaksehir"],
    "bagcilar": ["bahcelievler", "gungoren", "esenler", "kucukcekmece", "basaksehir"],
    "bahcelievler": ["bakirkoy", "gungoren", "kucukcekmece"],
    "bakirkoy": ["zeytinburnu", "gungoren", "kucukcekmece"],
    "basaksehir": ["esenler", "sultangazi", "eyupsultan", "esenyurt"],
    "bayrampasa": ["esenler", "gaziosmanpasa", "eyupsultan", "zeytinburnu", "fatih"],
    "besiktas": ["sisli", "sariyer", "beyoglu", "kagithane"],
    "beykoz": ["uskudar", "umraniye", "cekmekoy", "sile"],
    "beylikduzu": ["esenyurt", "buyukcekmece"],
    "beyoglu": ["sisli", "kagithane", "eyupsultan", "fatih"],
    "buyukcekmece": ["esenyurt", "catalca", "silivri", "arnavutkoy"],
    "catalca": ["silivri", "esenyurt"],
    "cekmekoy": ["umraniye", "sancaktepe", "sile", "pendik"],
    "esenler": ["gungoren", "gaziosmanpasa", "sultangazi", "zeytinburnu"],
    "eyupsultan": ["sariyer", "kagithane", "fatih", "gaziosmanpasa", "sultangazi"],
    "fatih": ["zeytinburnu"],
    "gaziosmanpasa": ["sultangazi"],
    "gungoren": ["zeytinburnu"],
    "kadikoy": ["uskudar", "maltepe"],
    "kagithane": ["sisli", "sariyer"],
    "kartal": ["maltepe", "pendik", "sancaktepe", "sultanbeyli"],
    "kucukcekmece": ["esenyurt"],
    "maltepe": ["sancaktepe"],
    "pendik": ["tuzla", "sultanbeyli", "sancaktepe", "sile"],
    "sancaktepe": ["umraniye", "sultanbeyli"],
    "tuzla": ["kartal"],
    "umraniye": ["uskudar"],
}
