"""Kentsel Dönüşüm Süreci, SSS ve İstanbul ilçe rehberleri için özgün içerik (seed_guide_content).

İçerik kuralları:
- Mevzuat bilgileri 6306 sayılı Kanun'un 7471 sayılı Kanunla (RG 9.11.2023) değişmiş hâline göredir.
  Hukukçu kontrolü yapıldı (ufuk, 2026-12-10): süreç, SSS ve ilk 8 ilçe rehberi onaylandı, yayında.
  Metin değişirse yeniden kontrol ettirilip `approve_reviewed_content` ile tarih güncellenmeli.
- Firma adına uydurma proje, rakam, süre veya referans YOK. Değişken tutarlar (kira yardımı vb.)
  yazılmaz; resmi kaynağa yönlendirilir.
- İlçe notları yalnız genel ve doğrulanabilir bilgiler içerir; parsel bazında imar/zemin bilgisi her
  zaman belediyeden ve etüt raporlarından teyit edilmelidir.
"""

from .districts_wave2 import DISTRICTS_WAVE2, NEIGHBOURS

# --- Resmi kaynaklar ---------------------------------------------------------------
SRC_LAW = (
    "6306 sayılı Afet Riski Altındaki Alanların Dönüştürülmesi Hakkında Kanun (Mevzuat Bilgi Sistemi)",
    "https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6306&MevzuatTur=1&MevzuatTertip=5",
)
SRC_7471 = (
    "7471 sayılı Kanun ile yapılan değişiklikler, Resmî Gazete 9 Kasım 2023",
    "https://www.resmigazete.gov.tr/eskiler/2023/11/20231109.htm",
)
SRC_MEVZUAT = (
    "6306 sayılı Kanunun Uygulama Yönetmeliği (Mevzuat Bilgi Sistemi'nde aranabilir)",
    "https://www.mevzuat.gov.tr/",
)
SRC_CSB = ("T.C. Çevre, Şehircilik ve İklim Değişikliği Bakanlığı", "https://csb.gov.tr/")
SRC_CSB_IST = ("Çevre, Şehircilik ve İklim Değişikliği İstanbul İl Müdürlüğü", "https://istanbul.csb.gov.tr/")
SRC_EDEVLET = (
    "e-Devlet: Bakanlık hizmetleri (riskli yapı sorgulama dahil)",
    "https://www.turkiye.gov.tr/cevre-sehircilik-ve-iklim-degisikligi-bakanligi",
)
SRC_IBB = ("İstanbul Büyükşehir Belediyesi", "https://www.ibb.istanbul/")
SRC_IPA = ("İstanbul Planlama Ajansı (deprem ve kent raporları)", "https://ipa.istanbul/")

COMMON_SOURCES = [SRC_LAW, SRC_7471, SRC_MEVZUAT, SRC_CSB, SRC_CSB_IST, SRC_EDEVLET]

DISCLAIMER = (
    "<p><em>Bu sayfa genel bilgilendirme amaçlıdır, hukuki danışmanlık yerine geçmez. Mevzuat ve uygulama "
    "değişebilir; binanıza özgü kararlar için güncel mevzuatı, ilgili idareyi ve gerekirse bir avukatı esas "
    "alın.</em></p>"
)


def sources_html(items):
    lis = "".join(f'<li><a href="{url}">{label}</a></li>' for label, url in items)
    return f"<ul>{lis}</ul>"


# --- Kentsel Dönüşüm Süreci sayfası (/kentsel-donusum/) ------------------------------
PROCESS_PAGE = {
    "seo_title": "Kentsel Dönüşüm Süreci Adım Adım (6306 sayılı Kanun) | Kanca İnşaat",
    "search_description": "Riskli yapı tespitinden iskâna kentsel dönüşüm süreci: başvuru, itiraz, malik "
    "kararı, sözleşme, tahliye, ruhsat ve tapu adımları 6306 sayılı Kanun'a göre.",
    "intro": "Kentsel dönüşüm; riskli yapı tespitiyle başlayan, maliklerin hisseleri oranında salt çoğunlukla "
    "karar aldığı ve yeni binanın iskânı ile tamamlanan, 6306 sayılı Kanun'a dayalı bir süreçtir. Aşağıda her "
    "adımda kimin ne yaptığını ve yasal süreleri özetledik.",
    "summary": (
        "<p><strong>Kısa cevap:</strong> Malik veya kanuni temsilcisi, Bakanlıkça lisanslandırılmış bir "
        "kuruluşa başvurarak riskli yapı tespiti yaptırır. Tespit kesinleşince tapuya şerh düşülür ve "
        "maliklere duyurulur. Malikler, yeniden yapım için hisseleri oranında <strong>salt çoğunlukla</strong> "
        "karar alır; katılmayanların payları Kanun'daki usulle satılabilir. Ardından sözleşme, tahliye ve "
        "yıkım, proje ve ruhsat, inşaat ve iskân aşamaları gelir.</p>"
        "<p>Toplam süre; malik sayısı, uzlaşma hızı, imar durumu ve belediye işlemlerine göre binadan binaya "
        "belirgin biçimde değişir. Bu nedenle size ancak ön analizden sonra binanıza özgü bir takvim "
        "verebiliriz.</p>"
    ),
    "steps": [
        {
            "title": "1. Ön inceleme ve belge hazırlığı",
            "description": "Tapu kayıtları, varsa yapı ruhsatı, onaylı projeler ve iskân belgesi toplanır; bina "
            "yaşı, kat ve bağımsız bölüm sayısı, imar durumu ve malik yapısı incelenir. Bu aşamada hangi dönüşüm "
            "modelinin (kat karşılığı, anahtar teslim, güçlendirme) uygun olabileceği netleşir.",
            "duration": "",
        },
        {
            "title": "2. Riskli yapı tespiti başvurusu",
            "description": "Malik veya kanuni temsilcisi, Bakanlıkça lisanslandırılmış bir kuruluşa başvurur. "
            "Kuruluş binadan beton numunesi (karot) alır, donatıyı inceler ve Riskli Yapıların Tespit Edilmesine "
            "İlişkin Esaslar'a göre raporunu hazırlayıp onay için idareye sunar. Tespit, idare veya Kentsel "
            "Dönüşüm Başkanlığı tarafından resen de yaptırılabilir.",
            "duration": "",
        },
        {
            "title": "3. Tespitin kesinleşmesi, tapu şerhi ve duyuru",
            "description": "Onaylanan tespit, tapu müdürlüğüne bildirilir ve tapuya riskli yapı şerhi düşülür. "
            "Maliklere duyuru; binaya asılan tutanak, e-Devlet ve muhtarlıkta 15 gün süreyle yapılan ilan "
            "yoluyla yapılır. İlanın son günü tebliğ tarihi sayılır.",
            "duration": "İlan süresi: 15 gün",
        },
        {
            "title": "4. İtiraz hakkı",
            "description": "Malikler veya kanuni temsilcileri tespite tebliğden itibaren 15 gün içinde "
            "itiraz edebilir; itirazı teknik heyet inceler. İtiraz zorunlu değildir; ilgililer idari yargıda "
            "dava da açabilir. Dava açma süresi Kanun'da 30 gün olarak düzenlenmiştir. Süreler kısa olduğundan "
            "bu aşamada hukuki destek almanızı öneririz.",
            "duration": "İtiraz: 15 gün",
        },
        {
            "title": "5. Malik toplantısı ve karar",
            "description": "Malikler yeniden yapım, uygulama modeli ve paylaşım konusunda toplanır. 7471 sayılı "
            "Kanun'la yapılan değişiklikle karar yeter sayısı üçte ikiden, hisseleri oranında paydaşların "
            "salt çoğunluğuna indirildi. Karara katılmayan maliklere teklif bildirilir; 15 gün içinde kabul "
            "etmeyenlerin payları, Başkanlıkça belirlenen rayiç değerden az olmamak üzere açık artırmayla, "
            "öncelikle anlaşan maliklere satılabilir.",
            "duration": "Teklif inceleme: 15 gün",
        },
        {
            "title": "6. Yüklenici seçimi ve sözleşme",
            "description": "Kat karşılığı modelde yüklenici, inşaat bedeli karşılığında arsa payının bir "
            "bölümünü alır; anahtar teslim modelde arsa tamamen maliklerde kalır ve bedeli malikler öder. "
            "Sözleşme genellikle noterde düzenlenir. 6306 kapsamındaki işlemlerde Kanun'un 7. maddesindeki "
            "harç ve vergi istisnaları uygulanabilir.",
            "duration": "",
        },
        {
            "title": "7. Tahliye ve yıkım",
            "description": "Riskli yapının yıktırılması için maliklere 90 günü geçmemek üzere süre verilir. "
            "Bu sürede yıkım yapılmazsa idare yıkımı yapar veya yaptırır. Tahliye ve yıkım öncesinde elektrik, "
            "su ve doğalgaz hizmetleri durdurulur. Şartları taşıyan malik ve kiracılar kira yardımına "
            "başvurabilir; güncel şartlar ve tutarlar için Bakanlık duyurularına bakılmalıdır.",
            "duration": "Yıkım için verilen süre: en fazla 90 gün",
        },
        {
            "title": "8. Proje, ruhsat ve inşaat",
            "description": "Zemin etüdü, mimari, statik ve tesisat projeleri hazırlanır; ilçe belediyesinden "
            "yapı ruhsatı alınır. İnşaat, yapı denetim kuruluşunun denetiminde güncel deprem yönetmeliğine "
            "uygun olarak yürütülür.",
            "duration": "",
        },
        {
            "title": "9. İskân ve tapu",
            "description": "Yapı kullanma izin belgesi (iskân) alınır, bağımsız bölümler teslim edilir ve "
            "tapular kat irtifakı/kat mülkiyetine göre maliklerin adına düzenlenir.",
            "duration": "",
        },
    ],
    "faq": [
        (
            "Binamın riskli yapı olup olmadığını nasıl öğrenirim?",
            "<p>Tapuya riskli yapı şerhi düşülmüşse e-Devlet üzerindeki Bakanlık hizmetlerinden sorgulayabilirsiniz. "
            "Hiç tespit yapılmamışsa, binanın riskli olup olmadığı ancak lisanslı bir kuruluşun 6306 kapsamındaki "
            "incelemesiyle resmi olarak belirlenir.</p>",
        ),
        (
            "Belediyelerin “hızlı tarama” sonuçları riskli yapı tespiti yerine geçer mi?",
            "<p>Hayır. Belediyelerin ön değerlendirme veya hızlı tarama çalışmaları önceliklendirme amaçlıdır. "
            "Hukuki sonuç doğuran tespit, 6306 sayılı Kanun ve ilgili esaslara göre yapılan ve idarece onaylanan "
            "riskli yapı tespitidir.</p>",
        ),
        (
            "Riskli yapı tespitini kim yapabilir?",
            "<p>Bakanlıkça lisanslandırılmış kuruluşlar. Malik veya kanuni temsilcisi doğrudan kuruluşa başvurur. "
            "Tespit idare veya Kentsel Dönüşüm Başkanlığı tarafından resen de yaptırılabilir.</p>",
        ),
        (
            "Karar için kaç malikin onayı gerekir?",
            "<p>7471 sayılı Kanunla yapılan değişiklikten sonra, riskli yapılarda uygulama kararları hisseleri "
            "oranında paydaşların <strong>salt çoğunluğu</strong> ile alınır. Bu, kişi sayısına göre değil arsa "
            "payına göre hesaplanır.</p>",
        ),
        (
            "Karara katılmayan malikin payına ne olur?",
            "<p>Katılmayan maliklere teklif bildirilir ve 15 günlük süre verilir. Kabul edilmezse paylar, "
            "Başkanlıkça belirlenen rayiç değerden az olmamak üzere açık artırmayla satılabilir; anlaşan "
            "malikler öncelik hakkına sahiptir.</p>",
        ),
        (
            "Kentsel dönüşümde hangi vergi ve harç avantajları var?",
            "<p>6306 sayılı Kanun'un 7. maddesi kapsamındaki işlemlerde tapu ve noter harçları, damga vergisi ve "
            "belirli belediye harçları gibi kalemlerde istisnalar öngörülmüştür. Konut teslimlerinde indirimli KDV "
            "oranları da Cumhurbaşkanı kararlarıyla belirlenir. Oranlar ve koşullar değişebildiğinden işlem "
            "öncesinde mali müşavirinizle teyit edin.</p>",
        ),
    ],
}

# --- Genel SSS sayfası (/sss/) -------------------------------------------------------
SSS_PAGE = {
    "seo_title": "Kentsel Dönüşüm Sık Sorulan Sorular | Kanca İnşaat",
    "search_description": "Kentsel dönüşümde riskli yapı tespiti, malik çoğunluğu, kira yardımı, kat "
    "karşılığı, kiracı hakları ve vergi istisnaları hakkında sık sorulan sorular.",
    "intro": "Malik ve kiracıların kentsel dönüşüm sürecinde en sık sorduğu soruları, 6306 sayılı Kanun'un "
    "güncel hâline göre yanıtladık.",
    "groups": [
        (
            "Başlangıç ve riskli yapı tespiti",
            "baslangic",
            [
                (
                    "Kentsel dönüşüm başlatmak için ilk adım nedir?",
                    "<p>Binanın riskli yapı tespitinin yaptırılmasıdır. Malik veya kanuni temsilcisi, Bakanlıkça "
                    "lisanslandırılmış bir kuruluşa tapu ve kimlik bilgileriyle başvurur. Tespit için tüm "
                    "maliklerin onayı gerekmez; tek bir malik de başvurabilir.</p>",
                ),
                (
                    "Riskli yapı tespiti ücretli mi?",
                    "<p>Malik başvurusuyla yapılan tespitlerde ücret, lisanslı kuruluşa ödenir ve kuruluşa göre "
                    "değişir. Bazı belediye ve idare programları ücret desteği sağlayabilir; güncel durumu ilçe "
                    "belediyenizden öğrenin.</p>",
                ),
                (
                    "Binamda kiracı varsa tespit için onun izni gerekir mi?",
                    "<p>Tespit için kiracının izni gerekmez; ancak inceleme sırasında bağımsız bölümlere ve "
                    "taşıyıcı elemanlara erişim gerekebildiğinden kiracıların önceden bilgilendirilmesi süreci "
                    "kolaylaştırır.</p>",
                ),
                (
                    "Tespite itiraz edebilir miyim?",
                    "<p>Evet. Malikler veya kanuni temsilcileri tebliğden itibaren 15 gün içinde itiraz edebilir; "
                    "itirazı teknik heyet inceler. Doğrudan idari yargıda dava açmak da mümkündür (30 gün).</p>",
                ),
            ],
        ),
        (
            "Malik kararı ve sözleşme",
            "karar",
            [
                (
                    "Kaç malikin onayı yeterli?",
                    "<p>Riskli yapılarda kararlar, hisseleri oranında paydaşların salt çoğunluğu ile alınır "
                    "(7471 sayılı Kanunla yapılan değişiklik, Kasım 2023). Hesap arsa payına göre yapılır.</p>",
                ),
                (
                    "Kat karşılığı ile anahtar teslim arasındaki fark nedir?",
                    "<p>Kat karşılığında malikler genellikle nakit ödemez; yüklenici inşaat bedelini arsa payının "
                    "bir bölümüyle karşılar. Anahtar teslimde arsanın tamamı maliklerde kalır ve inşaat bedelini "
                    "malikler öder. Hangisinin uygun olduğu imar hakkına, bina konumuna ve maliklerin finansman "
                    "durumuna bağlıdır.</p>",
                ),
                (
                    "Sözleşmede nelere dikkat etmeliyim?",
                    "<p>Teslim süresi ve gecikme cezası, daire paylaşım listesi ve kat planları, kira yardımı ya da "
                    "kira katkısının kimde olduğu, teminatlar, yapı denetim ve iskân sorumluluğu, iş programı ve "
                    "fesih koşulları açıkça yazılmalıdır. Sözleşmeyi imzalamadan önce bir avukata inceletmenizi "
                    "öneririz.</p>",
                ),
                (
                    "Yüklenicinin yetkili olduğunu nasıl anlarım?",
                    "<p>Yüklenicinin Bakanlık sistemlerinde kayıtlı yapı müteahhidi yetki belgesi bulunmalıdır. "
                    "Belge numarasını sözleşmeye yazdırın ve tamamlanmış işlerini yerinde görmeyi isteyin.</p>",
                ),
            ],
        ),
        (
            "Tahliye, kira yardımı ve kiracılar",
            "tahliye",
            [
                (
                    "Tahliye için ne kadar süre verilir?",
                    "<p>Riskli yapının yıktırılması için maliklere 90 günü geçmemek üzere süre verilir. Süre "
                    "içinde yıkım yapılmazsa idare yıkımı yapar veya yaptırır ve masraflar maliklerden alınabilir.</p>",
                ),
                (
                    "Kira yardımı kimlere verilir?",
                    "<p>Şartları taşıyan malikler, kiracılar ve sınırlı ayni hak sahipleri kira yardımına "
                    "başvurabilir. Tutar, süre ve başvuru koşulları Bakanlıkça belirlenir ve dönem dönem "
                    "güncellenir; başvuru öncesinde güncel duyuruyu kontrol edin.</p>",
                ),
                (
                    "Kiracı olarak haklarım nelerdir?",
                    "<p>Riskli yapı kararı kira sözleşmesinin sona ermesine yol açabilir. Kiracılar şartları "
                    "taşıyorsa kira yardımı ve Kanun'da öngörülen diğer desteklerden yararlanabilir. Kira "
                    "sözleşmenizdeki depozito ve peşin kira gibi alacaklar için ev sahibinizle yazılı mutabakat "
                    "yapın.</p>",
                ),
            ],
        ),
        (
            "Maliyet, vergi ve süre",
            "maliyet",
            [
                (
                    "Hangi vergi ve harç istisnaları uygulanıyor?",
                    "<p>6306 sayılı Kanun'un 7. maddesi kapsamındaki işlemlerde tapu ve noter harçları, damga "
                    "vergisi ve belirli belediye harçlarında istisnalar öngörülür. Konut teslimlerinde indirimli KDV "
                    "oranları Cumhurbaşkanı kararlarıyla belirlenir; işlem öncesinde güncel durumu mali "
                    "müşavirinizle teyit edin.</p>",
                ),
                (
                    "Kentsel dönüşüm süreci ne kadar sürer?",
                    "<p>Süre; malik sayısına, uzlaşma hızına, imar durumuna, belediye işlemlerine ve binanın "
                    "büyüklüğüne göre değişir. Ön analizden sonra binanıza özgü, adım adım bir takvim sunarız.</p>",
                ),
                (
                    "Ön analiz ücretli mi?",
                    "<p>Hayır. Ön analiz ücretsizdir ve sizi herhangi bir sözleşmeye bağlamaz.</p>",
                ),
            ],
        ),
    ],
}

# --- İlçe rehberleri listesi (/kentsel-donusum/istanbul/) ----------------------------
DISTRICT_INDEX = {
    "seo_title": "İstanbul İlçe İlçe Kentsel Dönüşüm Rehberi | Kanca İnşaat",
    "search_description": "İstanbul'un 39 ilçesinde kentsel dönüşüm: her ilçe için zemin, imar ve koruma alanı "
    "farkları, başvuru adresleri ve sık sorulan sorular.",
    "intro": "İstanbul'da kentsel dönüşümün yasal çerçevesi her ilçede aynıdır; ancak imar planları, zemin "
    "koşulları, koruma alanları ve belediye uygulamaları ilçeden ilçeye farklılık gösterir. Rehberlerimizde "
    "her ilçe için bu farkları ve başvuru adreslerini derledik.",
}
# Önceki sürümün açıklaması: seed, editörün değiştirmediği listeyi tanıyıp günceller.
DISTRICT_INDEX_OLD_DESCRIPTIONS = {
    "Bakırköy, Bahçelievler, Kadıköy, Kartal, Küçükçekmece, Üsküdar, Maltepe ve Avcılar'da "
    "kentsel dönüşüm: başvuru adresleri, ilçeye özgü dikkat noktaları ve sık sorulan sorular.",
}

# --- İlçe rehberleri -----------------------------------------------------------------
# notes: ilçeye özgü "dikkat edilecek noktalar" (genel ve doğrulanabilir; parsel bazında teyit edilmeli)
# extra_faq: ilçeye özgü soru-cevaplar
DISTRICTS = [
    {
        "name": "Bakırköy",
        "slug": "bakirkoy",
        "focus": "sahil şeridi, koruma alanları ve imar durumu",
        "municipality": ("Bakırköy Belediyesi", "https://www.bakirkoy.bel.tr/"),
        "summary": "Bakırköy'de kentsel dönüşüm, İstanbul'un diğer ilçelerinde olduğu gibi 6306 sayılı Kanun'a göre "
        "riskli yapı tespitiyle başlar ve maliklerin hisseleri oranında salt çoğunlukla aldığı kararla ilerler. "
        "İlçede sahil şeridi, koruma alanları ve imar planı koşulları yeni binanın yükseklik ve yoğunluğunu "
        "doğrudan etkileyebildiği için imar durumunun en başta netleştirilmesi önemlidir.",
        "notes": [
            "Sahile yakın parsellerde kıyı kenar çizgisi ve kıyı mevzuatı, yapılaşma koşullarını sınırlayabilir.",
            "Yeşilköy gibi bazı bölgelerde tescilli yapılar veya sit alanları bulunabilir; bu alanlarda koruma "
            "bölge kurulu süreci devreye girer.",
            "Mevcut binanın yasal emsalinin yeni imar planındaki haktan yüksek olduğu durumlarda kat karşılığı "
            "paylaşımı zorlaşabilir; bu nedenle imar durum belgesi ön analizin ilk girdisidir.",
        ],
        "extra_faq": [
            (
                "Bakırköy'de imar durumumu nereden öğrenebilirim?",
                "<p>İmar durumu ve plan notları Bakırköy Belediyesi'nin imar birimlerinden veya belediyenin "
                "çevrim içi imar sorgulama hizmetlerinden öğrenilir. Koruma alanındaki parseller için ayrıca ilgili "
                "koruma bölge kurulunun kararları incelenmelidir.</p>",
            ),
        ],
    },
    {
        "name": "Bahçelievler",
        "slug": "bahcelievler",
        "focus": "bitişik nizam, dar parsel ve otopark çözümü",
        "municipality": ("Bahçelievler Belediyesi", "https://www.bahcelievler.bel.tr/"),
        "summary": "Bahçelievler'de kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespitiyle başlar; malikler "
        "hisseleri oranında salt çoğunlukla karar alır, ardından sözleşme, yıkım, ruhsat ve inşaat gelir. "
        "Yoğun yapılaşmış, bitişik nizamlı ve dar parselli sokaklarda otopark, sığınak ve yapı yaklaşma "
        "mesafeleri yeni projenin verimini belirleyen başlıca konulardır.",
        "notes": [
            "Dar ve bitişik nizamlı parsellerde otopark yükümlülüğü proje içinde çözülemeyebilir; otopark bedeli "
            "veya komşu parsellerle birleşme seçenekleri değerlendirilmelidir.",
            "Komşu binalarla birlikte ada veya parsel birleştirmeli dönüşüm, ortak bodrum ve daha verimli kat "
            "planları sağlayabilir; ancak her binada ayrı malik kararı gerekir.",
            "Bitişik binalarda yıkım ve kazı sırasında komşu yapıların güvenliği için iksa ve zemin önlemleri "
            "proje aşamasında planlanmalıdır.",
        ],
        "extra_faq": [
            (
                "Bahçelievler'de komşu binayla birlikte dönüşüm yapabilir miyiz?",
                "<p>Evet, parsellerin birleştirilmesi imar planına uygunsa mümkündür. Her binanın malikleri kendi "
                "kararını salt çoğunlukla alır; birleştirme, imar uygulaması ve tapu işlemleri ayrıca yürütülür.</p>",
            ),
        ],
    },
    {
        "name": "Kadıköy",
        "slug": "kadikoy",
        "focus": "riskli alanlar, koruma bölgeleri ve arsa değeri",
        "municipality": ("Kadıköy Belediyesi", "https://www.kadikoy.bel.tr/"),
        "summary": "Kadıköy'de kentsel dönüşüm, 6306 sayılı Kanun'a göre bina bazında riskli yapı tespitiyle veya "
        "ilan edilmiş riskli alanlarda alan bazında yürür; her iki durumda da malikler hisseleri oranında salt "
        "çoğunlukla karar alır. İlçede bazı bölgelerin geçmişte riskli alan ilan edilmiş olması ve koruma "
        "alanları, sürecin hangi yoldan ilerleyeceğini belirleyen ilk konulardır.",
        "notes": [
            "Fikirtepe gibi bazı bölgeler geçmişte riskli alan kapsamına alınmıştır. Parselinizin bir riskli alan "
            "içinde olup olmadığını İl Müdürlüğü ve belediyeden teyit edin; riskli alanda uygulama kuralları "
            "bina bazlı dönüşümden farklıdır.",
            "Moda ve çevresi gibi bölgelerde tescilli yapılar ve sit alanı sınırları bulunabilir; bu durumda "
            "koruma bölge kurulu onayı gerekir.",
            "Arsa değerinin yüksek olduğu bölgelerde kat karşılığı paylaşım oranı, imar hakkı ve konumla "
            "birlikte değerlendirilmelidir.",
        ],
        "extra_faq": [
            (
                "Kadıköy'de binam riskli alandaysa süreç değişir mi?",
                "<p>Evet. Riskli alan ilan edilmiş bölgelerde uygulama alan bazında planlanır ve idarenin rolü "
                "daha belirgindir; bina bazındaki riskli yapı sürecinden farklı adımlar uygulanabilir. Önce "
                "parselin durumu resmi olarak teyit edilmelidir.</p>",
            ),
        ],
    },
    {
        "name": "Kartal",
        "slug": "kartal",
        "focus": "sahil ile yamaç arasında değişen zemin ve eğim",
        "municipality": ("Kartal Belediyesi", "https://www.kartal.bel.tr/"),
        "summary": "Kartal'da kentsel dönüşüm, 6306 sayılı Kanun'a göre riskli yapı tespitiyle başlar ve maliklerin "
        "hisseleri oranında salt çoğunlukla aldığı kararla ilerler. Sahil ile yamaç bölgeleri arasında zemin ve "
        "topoğrafya koşulları belirgin şekilde değişebildiği için zemin etüdü ve imar planı, projenin maliyetini "
        "ve süresini en çok etkileyen girdilerdir.",
        "notes": [
            "Eğimli parsellerde istinat yapıları ve kazı maliyetleri yeni projenin bütçesini önemli ölçüde "
            "etkileyebilir.",
            "Sahil bölgesinde kıyı mevzuatı ve dolgu alanlarına yakın parsellerde zemin iyileştirme ihtiyacı "
            "etüt raporlarıyla değerlendirilmelidir.",
            "Ana ulaşım akslarına yakın bölgelerde imar planı değişiklikleri yapılaşma koşullarını değiştirmiş "
            "olabilir; güncel plan notları belediyeden alınmalıdır.",
        ],
        "extra_faq": [
            (
                "Kartal'da zemin etüdü neden önemli?",
                "<p>Zemin etüdü, yeni binanın temel sistemini ve gerekiyorsa zemin iyileştirme yöntemini belirler. "
                "Eğimli veya dolgu zeminlerde bu kalemler toplam maliyeti etkileyebileceğinden sözleşme öncesinde "
                "bilinmesi gerekir.</p>",
            ),
        ],
    },
    {
        "name": "Küçükçekmece",
        "slug": "kucukcekmece",
        "focus": "göl ve dere yatağı zeminleri, çok bloklu siteler",
        "municipality": ("Küçükçekmece Belediyesi", "https://www.kucukcekmece.bel.tr/"),
        "summary": "Küçükçekmece'de kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespitiyle başlar; malikler "
        "hisseleri oranında salt çoğunlukla karar alır ve proje belediyeden ruhsat alınarak uygulanır. Geniş bir "
        "alana yayılan ilçede göl ve dere yataklarına yakın bölgelerle sert zeminli bölgeler arasında zemin "
        "koşulları farklılaştığı için parsele özgü etüt belirleyicidir.",
        "notes": [
            "Küçükçekmece Gölü çevresi ve dere yataklarına yakın parsellerde zemin etüdü sonuçları temel sistemi "
            "ve maliyeti belirleyebilir.",
            "İlçe genelinde farklı dönemlerde yapılmış imar planları bulunduğundan, mevcut emsal ile yeni plan "
            "hakları arasındaki fark parsel bazında incelenmelidir.",
            "Çok bloklu sitelerde blokların birlikte veya ayrı ayrı dönüşümü, ortak alanlar ve otopark çözümü "
            "açısından baştan planlanmalıdır.",
        ],
        "extra_faq": [
            (
                "Küçükçekmece'de sitemizdeki bloklar ayrı ayrı dönüşebilir mi?",
                "<p>Riskli yapı tespiti blok bazında yapılabilir; ancak ortak parsel üzerindeki bloklarda imar, "
                "ortak alan ve otopark çözümleri tüm siteyi etkiler. Bu nedenle maliklerin site genelinde bir yol "
                "haritası üzerinde uzlaşması önerilir.</p>",
            ),
        ],
    },
    {
        "name": "Üsküdar",
        "slug": "uskudar",
        "focus": "Boğaziçi Kanunu ve tarihî alan sınırlamaları",
        "municipality": ("Üsküdar Belediyesi", "https://www.uskudar.bel.tr/"),
        "summary": "Üsküdar'da kentsel dönüşüm, 6306 sayılı Kanun'a göre riskli yapı tespiti ve maliklerin hisseleri "
        "oranında salt çoğunlukla aldığı kararla yürür. Boğaziçi'ne yakın bölgelerde Boğaziçi Kanunu kapsamındaki "
        "yapılaşma sınırlamaları, tarihî alanlarda ise koruma kurulu süreçleri yeni binanın boyutunu ve takvimini "
        "belirleyebilir.",
        "notes": [
            "Boğaziçi kıyı, öngörünüm ve geri görünüm bölgelerinde 2960 sayılı Boğaziçi Kanunu ve ilgili imar "
            "planları yapılaşmayı sınırlar; mevcut haktan fazlası çoğu zaman mümkün değildir.",
            "Tarihî dokuya sahip mahallelerde tescilli yapılar ve sit alanları bulunabilir; koruma bölge kurulu "
            "onayı süreci uzatabilir.",
            "Yapılaşma hakkının sınırlı olduğu yerlerde anahtar teslim veya güçlendirme seçenekleri kat "
            "karşılığına göre daha gerçekçi olabilir.",
        ],
        "extra_faq": [
            (
                "Üsküdar'da Boğaziçi alanındaki binam için dönüşüm mümkün mü?",
                "<p>Mümkündür; ancak Boğaziçi Kanunu ve ilgili planlar yeni binanın yükseklik ve alanını sınırlar. "
                "Bu nedenle ek kat veya ek daire beklentisi yerine mevcut hakla güvenli bir bina hedeflenmesi ve "
                "finansman modelinin buna göre seçilmesi gerekir.</p>",
            ),
        ],
    },
    {
        "name": "Maltepe",
        "slug": "maltepe",
        "focus": "eğimli parseller, sahil bandı ve imar farkları",
        "municipality": ("Maltepe Belediyesi", "https://www.maltepe.bel.tr/"),
        "summary": "Maltepe'de kentsel dönüşüm 6306 sayılı Kanun'a göre riskli yapı tespitiyle başlar ve maliklerin "
        "hisseleri oranında salt çoğunlukla aldığı kararla devam eder. Sahil bandı ile kuzeydeki eğimli bölgeler "
        "arasında zemin ve imar koşulları farklılaştığından, ön analizde parselin konumu ve plan notları "
        "öncelikle incelenir.",
        "notes": [
            "Eğimli ve yamaç parsellerde istinat duvarı ve kazı maliyetleri bütçeyi etkiler; zemin etüdü erken "
            "aşamada yaptırılmalıdır.",
            "Sahile yakın bölgelerde kıyı mevzuatı ve yeraltı suyu koşulları bodrum kat ve otopark çözümünü "
            "etkileyebilir.",
            "Aynı sokakta farklı imar planı kararları olabilir; komşu binalardaki uygulamalar sizin parseliniz "
            "için emsal kabul edilmemelidir.",
        ],
        "extra_faq": [
            (
                "Maltepe'de komşu bina daha fazla katla yapıldı, bizde de olur mu?",
                "<p>Her parselin imar hakkı kendi plan notlarına göre belirlenir. Komşu binadaki kat sayısı farklı "
                "bir plan kararına, parsel büyüklüğüne veya döneme ait olabilir; kesin bilgi imar durum belgesiyle "
                "alınır.</p>",
            ),
        ],
    },
    {
        "name": "Avcılar",
        "slug": "avcilar",
        "focus": "1999 depremi deneyimi ve değişken zemin koşulları",
        "municipality": ("Avcılar Belediyesi", "https://www.avcilar.bel.tr/"),
        "summary": "Avcılar'da kentsel dönüşüm, 6306 sayılı Kanun'a göre riskli yapı tespiti ve maliklerin hisseleri "
        "oranında salt çoğunlukla aldığı kararla ilerler. 1999 Marmara depreminde İstanbul'da hasarın yoğunlaştığı "
        "ilçelerden biri olan Avcılar'da zemin koşulları mahalleden mahalleye değiştiği için parsele özgü zemin "
        "etüdü, yeni binanın tasarımında belirleyicidir.",
        "notes": [
            "Zemin koşulları kısa mesafelerde değişebilir; komşu parselin etüt sonucu sizin parseliniz için yeterli "
            "kabul edilmemelidir.",
            "Zemin iyileştirme veya özel temel sistemi gerekiyorsa bu maliyet kat karşılığı paylaşım oranını "
            "etkileyebilir; sözleşme öncesinde netleştirilmelidir.",
            "Sahil ve göl çevresine yakın bölgelerde kıyı mevzuatı ve plan notları ayrıca kontrol edilmelidir.",
        ],
        "extra_faq": [
            (
                "Avcılar'da binam 1999 sonrasında yapıldı, yine de riskli olabilir mi?",
                "<p>Olabilir. Yapım yılı tek başına belirleyici değildir; beton kalitesi, donatı detayları, zemin ve "
                "sonradan yapılan değişiklikler binanın performansını etkiler. Kesin sonuç ancak lisanslı kuruluşun "
                "yapacağı riskli yapı tespitiyle alınır.</p>",
            ),
        ],
    },
]


# İlk dalga (8 ilçe, hukukçu kontrolünden geçti) + ikinci dalga (kalan 31 ilçe): İstanbul'un tamamı
DISTRICTS = DISTRICTS + DISTRICTS_WAVE2


def nearby_slugs(slug):
    """Komşu/yakın ilçeler (simetrik), alfabetik değil tanım sırasıyla."""
    out = list(NEIGHBOURS.get(slug, []))
    out += [s for s, ns in NEIGHBOURS.items() if slug in ns and s not in out]
    return out


# İyelik ekiyle biten bileşik yer adları: "Beyoğlu'nda", "Zeytinburnu'nda"
_LOCATIVE_EXCEPTIONS = {"Beyoğlu": "Beyoğlu'nda", "Zeytinburnu": "Zeytinburnu'nda"}


def locative(name):
    """Türkçe bulunma eki: ünlü ve ünsüz uyumuna göre (Kartal'da, Kadıköy'de, Fatih'te, Beşiktaş'ta)."""
    if name in _LOCATIVE_EXCEPTIONS:
        return _LOCATIVE_EXCEPTIONS[name]
    last = next((c for c in reversed(name.lower()) if c in "aeıioöuü"), "e")
    vowel = "a" if last in "aıou" else "e"
    cons = "t" if name[-1].lower() in "fstkçşhp" else "d"
    return f"{name}'{cons}{vowel}"


def district_search_description(d):
    """Sayfaya özgü meta açıklama (aynı şablon cümle 39 sayfada tekrar etmesin)."""
    loc = locative(d["name"])
    if d.get("focus"):
        return f"{loc} kentsel dönüşüm: {d['focus']}. Riskli yapı tespiti, malik çoğunluğu ve başvuru adresleri."
    return (
        f"{loc} kentsel dönüşüm nasıl işler? Riskli yapı tespiti, malik çoğunluğu, başvuru "
        "adresleri ve ilçeye özgü dikkat noktaları."
    )


def district_body(d):
    """İlçe rehberinin gövde blokları (dikkat noktaları + başvuru adresleri + uyarı)."""
    name = d["name"]
    mun_label, mun_url = d["municipality"]
    notes = "".join(f"<li>{n}</li>" for n in d["notes"])
    steps = (
        "<ol>"
        "<li><strong>Ön inceleme:</strong> tapu, varsa ruhsat ve proje belgeleriyle binanın imar ve malik "
        "durumu çıkarılır.</li>"
        "<li><strong>Riskli yapı tespiti:</strong> Bakanlıkça lisanslandırılmış bir kuruluşa başvurulur; rapor idarece "
        "onaylanınca tapuya şerh düşülür.</li>"
        "<li><strong>Malik kararı:</strong> hisseleri oranında salt çoğunlukla uygulama modeli ve "
        "paylaşım kararlaştırılır.</li>"
        f"<li><strong>Ruhsat:</strong> proje {mun_label}'ne sunulur ve yapı ruhsatı alınır.</li>"
        "<li><strong>İnşaat ve iskân:</strong> yapı denetim gözetiminde inşaat tamamlanır, iskân ve tapu "
        "işlemleri yapılır.</li>"
        "</ol>"
        '<p>Her adımın ayrıntısı ve yasal süreler için <a href="/kentsel-donusum/">Kentsel Dönüşüm Süreci</a> '
        "sayfamıza bakabilirsiniz.</p>"
    )
    offices = (
        "<ul>"
        f'<li><strong>İmar durumu, ruhsat ve iskân:</strong> <a href="{mun_url}">{mun_label}</a></li>'
        f"<li><strong>Riskli yapı tespitinin onayı, itiraz ve riskli alan bilgisi:</strong> "
        f'<a href="{SRC_CSB_IST[1]}">{SRC_CSB_IST[0]}</a></li>'
        f'<li><strong>Riskli yapı sorgulama:</strong> <a href="{SRC_EDEVLET[1]}">e-Devlet</a></li>'
        f"<li><strong>Tapu işlemleri:</strong> {name} ilçesinin bağlı olduğu tapu müdürlüğü "
        "(randevu: Web Tapu / e-Devlet)</li>"
        "</ul>"
    )
    on = {"is_active": True}
    return [
        (
            "rich_text",
            {
                **on,
                "anchor": "surec",
                "heading": f"{locative(name)} kentsel dönüşüm hangi adımlarla ilerler?",
                "body": steps,
            },
        ),
        (
            "rich_text",
            {
                **on,
                "anchor": "dikkat",
                "heading": f"{name} için dikkat edilecek noktalar",
                "body": f"<ul>{notes}</ul><p>Bu notlar geneldir; parselinize ait bilgi her zaman imar durum "
                "belgesi ve zemin etüdüyle teyit edilmelidir.</p>",
            },
        ),
        ("rich_text", {**on, "anchor": "basvuru", "heading": "Nereye başvurulur?", "body": offices}),
    ]


def district_faq(d):
    name = d["name"]
    loc = locative(name)
    mun_label = d["municipality"][0]
    items = [
        (
            f"{loc} riskli yapı tespiti için nereye başvurulur?",
            "<p>Malik veya kanuni temsilcisi, Bakanlıkça lisanslandırılmış kuruluşlardan birine doğrudan başvurur. "
            "Kuruluşun hazırladığı rapor, Çevre, Şehircilik ve İklim Değişikliği İstanbul İl Müdürlüğü'nün "
            "onayıyla kesinleşir ve tapuya şerh düşülür.</p>",
        ),
        (
            f"{loc} dönüşüm kararı için kaç malikin onayı gerekir?",
            "<p>Riskli yapı tespiti yapılmış binalarda kararlar, hisseleri oranında paydaşların salt çoğunluğu ile "
            "alınır. Bu kural İstanbul'un tüm ilçelerinde aynıdır ve kişi sayısına göre değil arsa payına göre "
            "hesaplanır.</p>",
        ),
        (
            f"{mun_label} kentsel dönüşümde ne yapar?",
            f"<p>{mun_label}; imar durumu, yapı ruhsatı ve yapı kullanma izni (iskân) gibi işlemlerden sorumludur. "
            "Belediyeler ayrıca bilgilendirme, ön değerlendirme veya destek programları yürütebilir; güncel "
            "programlar için belediyenin duyurularını takip edin.</p>",
        ),
        *d["extra_faq"],
    ]
    return [
        (
            "faq",
            {
                "is_active": True,
                "anchor": "sss",
                "heading": f"{name} kentsel dönüşüm: sık sorulan sorular",
                "items": [{"question": q, "answer": a} for q, a in items],
            },
        )
    ]


def district_sources(d):
    return sources_html([d["municipality"], *COMMON_SOURCES, SRC_IBB, SRC_IPA]) + DISCLAIMER
