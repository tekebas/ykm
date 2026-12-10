"""Hakkımızda ve İletişim sayfalarının başlangıç içeriği.

Kaynak: ykmgrup.com /hakkimizda/, /yapi/, /iletisim/ (2026-12-09). Firma "şirket kuruluşu sürüyor;
doğrulanmamış referans, tamamlanmış proje sayısı, faaliyet yılı sunmuyoruz" dediği için burada rakam,
proje adı veya müşteri yorumu YOK. Hizmet bölgesi İstanbul geneli; merkez adresi İzmir/Menemen.
Adres ve telefon metne gömülmez: İletişim sayfası bunları Kurum bilgilerinden (tek kaynak) gösterir.
"""


def _rt(heading, html, anchor=""):
    return ("rich_text", {"is_active": True, "anchor": anchor, "heading": heading, "body": html})


ABOUT = {
    "seo_title": "Hakkımızda: Kentsel Dönüşüm ve İnşaat Yaklaşımımız",
    "search_description": (
        "YKM, YKM Grup'un yapı koludur. İstanbul genelinde kentsel dönüşüm, inşaat ve taahhüt, tadilat ve "
        "dekorasyon projelerini açık iş kapsamı ve teknik yaklaşımla yürütür."
    ),
    "intro": (
        "YKM; YKM Grup'un yapı kolu olarak İstanbul genelinde kentsel dönüşüm, inşaat ve taahhüt, tadilat ve "
        "dekorasyon projelerini planlama, açık iş kapsamı ve uygulama koordinasyonuyla yürütmek için kuruldu."
    ),
    "body": [
        _rt(
            "Biz kimiz?",
            "<p>YKM Grup; işletmelerin dijital yönetim sistemleri, enerji ve elektrik uygulamaları ile yapı ve "
            "dekorasyon projeleri için planlanan kurumsal bir markadır. Teknoloji, Enerji ve Yapı kolları kendi "
            "uzmanlıklarıyla çalışır, gerektiğinde ortak bir bakış açısı sunar.</p>"
            "<p>Bu site, grubun <b>yapı kolunun</b> sitesidir. Odağımız İstanbul'daki bina sahipleri ve "
            "yöneticileri için kentsel dönüşüm sürecini anlaşılır kılmak; riskli yapı tespitinden yeni binanın "
            "teslimine kadar her adımda ne yapılacağını, kimin sorumlu olduğunu ve takvimi baştan netleştirmektir.</p>",
            anchor="biz-kimiz",
        ),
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
            "<li><b>Açık iletişim:</b> İş kapsamını, takvimi ve beklentileri baştan netleştiririz.</li>"
            "<li><b>Teknik yaklaşım:</b> Yetkin ekip, uygun süreç ve ölçülebilir sonuç odaklı çalışırız.</li>"
            "<li><b>Uzun vadeli iş birliği:</b> Teslim sonrası desteğe ve sürdürülebilir ilişkiye önem veririz.</li>"
            "</ul>",
            anchor="ilkeler",
        ),
        _rt(
            "Şeffaflık notu",
            "<p>Şirket kuruluşumuz ve operasyon hazırlıklarımız devam ediyor. Bu nedenle sitemizde doğrulanmamış "
            "referans, tamamlanmış proje sayısı veya faaliyet yılı gibi bilgilere yer vermiyoruz; projeler "
            "sayfasında yalnızca adı ve görselleriyle yayımladığımız projeler yer alır. Müteahhitlik hizmetleri, "
            "gerekli yetkiler "
            "tamamlandıktan sonra yürütülecektir.</p>"
            '<p>Kentsel dönüşüm sürecinin yasal adımlarını <a href="/kentsel-donusum/">Kentsel Dönüşüm Süreci</a> '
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
        "YKM ile iletişime geçin: telefon, adres ve ücretsiz kentsel dönüşüm ön analizi formu. "
        "İstanbul genelindeki talepleri alıyoruz."
    ),
    "intro": (
        "Kentsel dönüşüm, inşaat veya tadilat talebiniz için bizi arayabilir ya da birkaç dakikanızı alan "
        "ücretsiz ön analiz formunu doldurabilirsiniz."
    ),
    "body": [
        _rt(
            "İstanbul'daki binanız için",
            "<p>Merkez adresimiz İzmir Menemen'dedir; <b>İstanbul genelindeki</b> kentsel dönüşüm ve inşaat "
            "taleplerini alıyoruz. Binanızın ilçesini, yapı bilgilerini ve malik durumunu ön analiz formunda "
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
