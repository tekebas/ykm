"""Hakkımızda ve İletişim sayfalarının başlangıç içeriği.

Marka: Kanca İnşaat (kancainsaat.com.tr). 1992'de Kemal Kanca tarafından kuruldu; bugün Yusuf Kanca
yönetiyor. Doğrulanmamış rakam, proje sayısı veya müşteri yorumu YOK.
Hizmet bölgesi İstanbul geneli.
Adres ve telefon metne gömülmez: İletişim sayfası bunları Kurum bilgilerinden (tek kaynak) gösterir.
"""


def _rt(heading, html, anchor=""):
    return ("rich_text", {"is_active": True, "anchor": anchor, "heading": heading, "body": html})


HISTORY_HEADING = "Tarihçemiz"
HISTORY_HTML = (
    "<p>1992 yılında kurucumuz <b>Kemal Kanca</b> tarafından bir aile şirketi olarak temelleri atılan "
    "<b>Kanca İnşaat</b>, bugün 2. nesil temsilcimiz <b>Yusuf Kanca</b> ile <b>Mehmet Yıldız</b> tarafından "
    "yürütülmektedir. Bağcılar, Bahçelievler, Esenyurt ve Beylikdüzü başta olmak üzere İstanbul'un çeşitli "
    "bölgelerinde sayısız projeye imza attık. Bugüne kadar binlerce aileyi ev sahibi yaptık; yalnızca yapılar "
    "değil, güvenli ve mutlu yuvalar inşa etmeye devam ediyoruz.</p>"
)
# Tarihçe cümlesi (2026-12-19, ufuk): Yusuf Kanca ve Mehmet Yıldız birlikte anılır, unvan yazılmaz.
HISTORY_LEADER_OLD = "bugün 2. nesil temsilcimiz <b>Yusuf Kanca</b> liderliğinde faaliyetlerini sürdürmektedir."
HISTORY_LEADER_NEW = (
    "bugün 2. nesil temsilcimiz <b>Yusuf Kanca</b> ile <b>Mehmet Yıldız</b> tarafından yürütülmektedir."
)
# Eski "Biz kimiz?" girişi: firma adını vinç kancasına bağlıyordu (yanlış; Kanca kurucu ailenin soyadı)
ABOUT_WHO_OLD_MARK = "yükü taşıyan vinç"
ABOUT_WHO_HTML = (
    "<p>Kanca İnşaat, adını kurucu ailesinden alır. Konut ve ticari yapılarda inşaat, kentsel dönüşüm, "
    "tadilat ve dekorasyon işlerini planlama, açık iş kapsamı ve uygulama koordinasyonuyla yürütüyoruz.</p>"
    "<p>Odağımız İstanbul'daki bina sahipleri ve "
    "yöneticileri için kentsel dönüşüm sürecini anlaşılır kılmak; riskli yapı tespitinden yeni binanın "
    "teslimine kadar her adımda ne yapılacağını, kimin sorumlu olduğunu ve takvimi baştan netleştirmektir.</p>"
)

ABOUT = {
    "seo_title": "Hakkımızda: Kentsel Dönüşüm ve İnşaat Yaklaşımımız",
    "search_description": (
        "1992'den beri İstanbul'da konut üreten Kanca İnşaat; kentsel dönüşüm, inşaat ve taahhüt, tadilat ve "
        "dekorasyon projelerini açık iş kapsamı ve teknik yaklaşımla yürütür."
    ),
    "intro": (
        "Kanca İnşaat; İstanbul genelinde kentsel dönüşüm, inşaat ve taahhüt, tadilat ve dekorasyon "
        "projelerini planlama, açık iş kapsamı ve uygulama koordinasyonuyla yürütür."
    ),
    "body": [
        _rt(HISTORY_HEADING, HISTORY_HTML, anchor="tarihce"),
        _rt("Biz kimiz?", ABOUT_WHO_HTML, anchor="biz-kimiz"),
        (
            "services",
            {
                "is_active": True,
                "anchor": "hizmetler",
                "heading": "Neler yapıyoruz?",
                "intro": "",
                "items": [
                    {
                        "title": "Kentsel dönüşüm",
                        "description": "Riskli yapı tespiti, malik anlaşması, kat karşılığı veya anahtar teslim "
                        "modelinde yeni bina süreci için danışmanlık ve proje yönetimi.",
                        "href": "/kentsel-donusum/",
                        "link_label": "Süreci incele",
                    },
                    {
                        "title": "İnşaat ve taahhüt",
                        "description": "Villa, konut ve ticari yapı projelerinde ön keşif, bütçe ve uygulama "
                        "kapsamını belirleyen proje planı, teknik ekip koordinasyonu ve teslim kontrolü.",
                        "href": "",
                        "link_label": "",
                    },
                    {
                        "title": "Tadilat ve dekorasyon",
                        "description": "Mekânın kullanım biçimini, ışığını, malzemesini ve mimari karakterini "
                        "birlikte düşünerek tadilat, iç mekân ve dekorasyon süreçlerini planlıyoruz.",
                        "href": "",
                        "link_label": "",
                    },
                    {
                        "title": "Proje ve tasarım",
                        "description": "Yetkili uzmanlarla mimari, teknik ve uygulama koordinasyonu; ihtiyaç "
                        "analizinden uygulama projesine kadar.",
                        "href": "",
                        "link_label": "",
                    },
                ],
            },
        ),
        (
            "process_steps",
            {
                "is_active": True,
                "anchor": "nasil-calisiriz",
                "heading": "Nasıl çalışırız?",
                "intro": "İhtiyacı anlamak, doğru çözümü kurmak. Her projede üç adımlı aynı yaklaşımı izliyoruz.",
                "steps": [
                    {
                        "title": "Dinleme",
                        "description": "Binanızı, malik yapısını, beklentilerinizi ve kısıtları dinliyor; "
                        "talebinizi ilk görüşmede netleştiriyoruz.",
                        "duration": "",
                    },
                    {
                        "title": "Planlama",
                        "description": "İş kapsamını, sorumlulukları ve takvimi yazılı hâle getiriyor; "
                        "seçenekleri artı ve eksileriyle birlikte sunuyoruz.",
                        "duration": "",
                    },
                    {
                        "title": "Uygulama",
                        "description": "Uzman ekip ve uygun süreçle uygulamayı yürütüyor, ilerlemeyi düzenli "
                        "olarak paylaşıyor; teslim sonrasında da destek veriyoruz.",
                        "duration": "",
                    },
                ],
            },
        ),
        _rt(
            "İlkelerimiz",
            "<ul>"
            "<li><b>Tek sözleşme, yazılı takvim:</b> Paylaşım, iş kapsamı ve teslim takvimi en baştan sözleşmede "
            "netleşir; malikler neyi ne zaman alacağını bilir.</li>"
            "<li><b>Malik toplantılarında yanınızda:</b> Riskli yapı tespitinden noter sözleşmesine kadar her "
            "toplantıda soruları yanıtlar, kararı kolaylaştırırız.</li>"
            "<li><b>Aylık ilerleme raporu:</b> İnşaat boyunca maliklere fotoğraflı ilerleme raporu gönderir, "
            "teslimden sonra da ulaşılabilir kalırız.</li>"
            "</ul>",
            anchor="ilkeler",
        ),
        _rt(
            "Projelerimiz",
            "<p>Bahçelievler, Bağcılar, Beylikdüzü, Büyükçekmece ve Esenyurt'ta tamamladığımız ve planladığımız "
            'konut projelerini künyeleri, görselleri ve kat planlarıyla <a href="/projeler/">Projeler</a> '
            "sayfasında yayımlıyoruz.</p>"
            '<p>Kentsel dönüşüm sürecinin yasal adımlarını <a href="/kentsel-donusum/">Kentsel Dönüşüm Süreci</a> '
            'sayfasında, kira yardımı ve hibe tutarlarını <a href="/devlet-destekleri/">Devlet Destekleri</a> '
            'sayfasında, sık sorulan soruları <a href="/sss/">SSS</a> sayfasında bulabilirsiniz.</p>',
            anchor="seffaflik",
        ),
        (
            "cta_banner",
            {
                "is_active": True,
                "anchor": "",
                "heading": "Binanız için ilk adımı birlikte atalım",
                "text": "5 kısa adımda binanızı tanıyalım; ön analiz ücretsizdir.",
                "cta": {"label": "Ücretsiz ön analiz iste", "href": "/teklif-al/", "variant": "primary"},
            },
        ),
    ],
}

CONTACT = {
    "seo_title": "İletişim: Kentsel Dönüşüm Ön Analizi ve Teklif",
    "search_description": (
        "Kanca İnşaat ile iletişime geçin: telefon, adres ve ücretsiz kentsel dönüşüm ön analizi formu. "
        "İstanbul genelindeki talepleri alıyoruz."
    ),
    "intro": (
        "Kentsel dönüşüm, inşaat veya tadilat talebiniz için bizi arayabilir ya da birkaç dakikanızı alan "
        "ücretsiz ön analiz formunu doldurabilirsiniz."
    ),
    "body": [
        _rt(
            "İstanbul'daki binanız için",
            "<p>Ofisimiz İstanbul Esenyurt'tadır; <b>İstanbul'un tüm ilçelerinden</b> kentsel dönüşüm ve "
            "inşaat taleplerini alıyoruz. Binanızın ilçesini, yapı bilgilerini ve malik durumunu ön analiz formunda "
            "paylaşırsanız size daha hızlı ve somut dönüş yapabiliriz. Görüşme ve gerekiyorsa saha ziyareti "
            "talebinizin ardından birlikte planlanır.</p>",
            anchor="istanbul",
        ),
        (
            "faq",
            {
                "is_active": True,
                "anchor": "sorular",
                "heading": "İletişim hakkında sorular",
                "items": [
                    {
                        "question": "Formu gönderdikten sonra ne olur?",
                        "answer": "<p>Talebiniz bir talep numarasıyla kaydedilir ve ekibimiz tercih ettiğiniz "
                        "kanaldan size döner. İsterseniz gönderimden sonraki 24 saat içinde tapu, riskli yapı "
                        "raporu veya fotoğraf ekleyebilirsiniz.</p>",
                    },
                    {
                        "question": "Ön analiz ücretli mi?",
                        "answer": "<p>Hayır. Gönderdiğiniz bilgilerle yapılan ilk değerlendirme ücretsizdir; saha "
                        "ziyareti gerekiyorsa ayrıca planlanır.</p>",
                    },
                    {
                        "question": "Kişisel bilgilerim nasıl kullanılıyor?",
                        "answer": "<p>Bilgilerinizi yalnızca talebinizi değerlendirmek ve size dönmek için "
                        'kullanırız. Ayrıntılar <a href="/kvkk/">KVKK Aydınlatma Metni</a>\'nde.</p>',
                    },
                ],
            },
        ),
    ],
}
