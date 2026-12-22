"""/devlet-destekleri/ sayfasının başlangıç içeriği.

Rakamlar yalnız Çevre, Şehircilik ve İklim Değişikliği Bakanlığı'nın kendi duyurularından alındı
(kontrol tarihi 13.12.2026). Resmî kaynakta bulunmayan ayrıntı (kira yardımının süresi, kiracıya ödenen
tutar, kampanyanın son başvuru tarihi) metne yazılmadı: "İl Müdürlüğü'nden teyit edin" denir.
Tutarlar değişince bu dosya değil, paneldeki sayfa güncellenir (seed yalnız boş sayfayı doldurur).
"""

CHECKED = "18 Aralık 2026"

SRC_KIRA = "https://csb.gov.tr/haberler/bakan-kurum-acikladi-istanbul-da-kira-destegini-5-bin-500-liradan-8-bin-liraya-cikariyoruz-301746"
SRC_YARISI = "https://csb.gov.tr/haberler/yarisi-bizden-kampanyasinda-destek-tutarlari-artirildi-301946"
SRC_PAKET = "https://csb.gov.tr/haberler/bakan-kurum-istanbul-un-donusumu-icin-yeni-destek-paketini-acikladi-304634"
SRC_AKDM = "http://istanbulakdm.csb.gov.tr/kira-yardimi-i-3822"
SRC_UZATMA = "https://www.aa.com.tr/tr/ekonomi/bakan-kurumdan-yarisi-bizden-kampanyasi-paylasimi/4050682"
SRC_IBB_KARAR = (
    "https://www.karar.com/guncel-haberler/ibbden-kentsel-donusume-1-milyon-300-bin-tl-geri-odemesiz-destek-ilk-2091127"
)
SRC_IBB_SPUTNIK = "https://anlatilaninotesi.com.tr/20261217/ibbden-kentsel-donusum-destegi-konut-ve-is-yerleri-icin-odeme-miktari-belli-oldu-1111106252.html"
SRC_IBB = "https://www.karar.com/sehir-haberleri/ibb-kentsel-donusum-mujdesi-1-milyon-300-bin-tl-yapim-ve-es-deger-kira-2086941"


SRC_KILAVUZ = (
    "https://webdosya.csb.gov.tr/v2/kentseldirenclilik/2026/06/riskli-yap-malikleri-k-lavuz-1-20260608115904.pdf"
)
SRC_AFDIS = "https://kentseldirenclilik.csb.gov.tr/"

# Dünya Bankası iş birliğiyle ÇŞB'nin sağladığı 3 milyon TL'ye kadar kredi. Rakamlar Bakanlığın
# "Riskli Yapı Malikleri İçin Uygulama Kılavuzu"ndan (06/2026); hesaplayıcıdaki karşılığı
# frontend/src/lib/support-loan.ts. `apply_site_revision` canlıdaki eski bölümü bu metinle değiştirir.
WB_LOAN_HEADING = "Dünya Bankası destekli 3 milyon TL'ye kadar kredi"
WB_LOAN_HTML = (
    "<p>Çevre, Şehircilik ve İklim Değişikliği Bakanlığı, Dünya Bankası finansmanıyla yürüttüğü <b>İklim ve "
    "Afetlere Dayanıklı Şehirler Projesi</b> kapsamında riskli yapısını yenileyen maliklere uygun koşullu kredi "
    "veriyor. İstanbul için paket 3 Nisan 2026'da açıklandı.</p>"
    "<ul>"
    "<li><b>Tutar:</b> bağımsız bölüm başına en çok <b>3.000.000 TL</b>; tapudaki hisse oranında kullandırılır.</li>"
    "<li><b>Faiz ve vade:</b> aylık <b>%0,69</b>, ilk <b>12 ay ödemesiz</b>, en çok <b>180 ay</b> eşit taksit. "
    "3 milyon TL için aylık taksit yaklaşık 29.157 TL'dir. Erken kapamada ceza yoktur.</li>"
    "<li><b>Kimler başvurabilir:</b> 6306 sayılı Kanun'a göre riskli yapı tespiti yapılmış binaların gerçek kişi "
    "malikleri. Her hak sahibi yalnız bir bağımsız bölüm için başvurabilir. Yeni binada temel imalatına "
    "başlanmamış olmalıdır.</li>"
    "<li><b>Gelir koşulu:</b> aylık taksit, belgelenmiş hane gelirinin %70'ini aşamaz; icra, takip veya haciz "
    "kaydı bulunmamalıdır.</li>"
    "<li><b>Faiz indirimi:</b> riskli yapı dışında konutu olmayanlara, hane geliri il eşiğinin altında olanlara "
    "(İstanbul için 72.314 TL) ve emekli, 65 yaş üstü, şehit yakını, gazi, engelli gibi gruplara yıllık 0,25'er "
    "puan; yeni bina A sınıfı Enerji Kimlik Belgesi alırsa 0,50, B sınıfı alırsa 0,25 puan. Toplam indirim "
    "yıllık 1,25 puana kadar çıkar.</li>"
    "<li><b>Teminat:</b> kredi tutarının en az iki katı tutarında birinci derece ipotek.</li>"
    "<li><b>Ödeme şekli:</b> kredi malik adına açılan blokeli hesaba yatar; inşaat seviyeleri onaylandıkça "
    "(kazı ve temel %15, taşıyıcı sistem %40, kaba bitiş %15, tesisat ve iç işler %15, teslim %15) müteahhide "
    "aktarılır.</li>"
    "</ul>"
    "<p><b>Başvuru nasıl yapılır?</b> Yapı ruhsatını alan müteahhit projeyi e-Devlet üzerinden Bakanlığın "
    "sistemine kaydeder. Onaydan sonra malik e-Devlet'ten ön başvurusunu yapar ve üç ay içinde protokollü "
    "bankaya belgeleriyle başvurur. Müteahhidin en az G grubu yetki belgesi olmalıdır.</p>"
    "<p><b>Yarısı Bizden ile birlikte kullanılır mı?</b> Aynı kişi iki destekten birden yararlanamaz; aynı "
    "binadaki malikler farklı destekleri seçebilir. Yarısı Bizden'de gelir ve kredi puanına bakılmaz, bu "
    "kredide bakılır. İkisini kendi durumunuz için "
    '<a href="/kentsel-donusum/#destek">destek hesaplama aracında</a> karşılaştırabilirsiniz.</p>'
)


# İBB inşaat desteği (12/2026, ufuk'un onayıyla basın kaynağından; resmî karar metni yayımlanınca karşılaştırın).
# `apply_site_revision` canlıdaki "meclis kararı bekleniyor" metnini bu parçalarla değiştirir.
IBB_HEADING = "İBB'nin geri ödemesiz inşaat desteği"
IBB_HTML = (
    "<p>Basında yer alan haberlere göre İBB Meclisi, Aralık 2026 oturumunda kentsel dönüşüm için geri ödemesiz "
    "inşaat desteğini oy birliğiyle kabul etti. Aşağıdaki bilgiler haberlerden derlendi; başvurmadan önce "
    "koşulları İBB'nin kendi duyurusundan teyit edin.</p><ul><li><b>Tutar:</b> konut başına en çok <b>1.300.000 "
    "TL</b>, iş yeri başına en çok <b>650.000 TL</b>; geri ödenmez.</li><li><b>İlk etaptaki 8 ilçe:</b> Fatih, "
    "Zeytinburnu, Bakırköy, Küçükçekmece, Avcılar, Beylikdüzü, Büyükçekmece ve Silivri.</li><li><b>Bina "
    "koşulu:</b> İBB hızlı taramasında D veya E sınıfı çıkmış ve 31 Aralık 2027'ye kadar 6306 sayılı Kanun "
    "kapsamında riskli yapı olarak tespit edilmiş binalar.</li><li><b>Ruhsat koşulu:</b> yeni yapı ruhsatının 1 "
    "Ocak 2027'den itibaren alınmış olması.</li><li><b>Diğer desteklerle ilişkisi:</b> Yarısı Bizden'den "
    "yararlananlar bu desteği alamaz. Tutar kira ve taşınma yardımını da kapsadığı için ayrıca kira yardımı "
    "ödenmez.</li><li><b>Başvuru:</b> İBB ve KİPTAŞ'ın yürüttüğü İstanbul Yenileniyor platformu "
    "üzerinden.</li></ul>"
)
IBB_SUMMARY_LI = (
    "<li><b>İBB inşaat desteği:</b> haberlere göre İBB Meclisi Aralık 2026'da kabul etti: konut başına "
    "<b>1.300.000 TL</b>'ye, iş yeri başına <b>650.000 TL</b>'ye kadar, geri ödemesiz. İlk etapta 8 ilçede; "
    "Yarısı Bizden'den yararlananlar alamaz.</li>"
)
IBB_RENT_NEW = (
    "Destek uygulanırsa İstanbul'da malikin eline geçen toplam kira desteği aylık 16.000 TL'ye çıkar. 22 Aralık "
    "2026 itibarıyla bu ek kira desteği için açıklanmış bir meclis kararı görmedik.</p>"
)
IBB_SOURCE_LIS = "".join(
    f'<li><a href="{url}" rel="noopener">{label}</a></li>'
    for url, label in (
        (SRC_IBB_KARAR, "Karar: İBB'den 1,3 milyon TL'ye kadar geri ödemesiz destek (18.12.2026)"),
        (SRC_IBB_SPUTNIK, "Sputnik Türkiye: İBB kentsel dönüşüm desteğinin tutarları (17.12.2026)"),
    )
)


def _rt(heading, html, anchor=""):
    return ("rich_text", {"is_active": True, "anchor": anchor, "heading": heading, "body": html})


SUPPORT = {
    "title": "Kentsel Dönüşümde Devlet Destekleri",
    "seo_title": "Kentsel Dönüşüm Devlet Destekleri: Kira Yardımı, Hibe ve Kredi (İstanbul)",
    "search_description": (
        "İstanbul'da kentsel dönüşümde kira yardımı, Yarısı Bizden hibe ve kredi desteği, Dünya Bankası destekli "
        "3 milyon TL'ye kadar kredi ve 6306 sayılı Kanun'daki harç ve vergi muafiyetleri; Bakanlık kaynaklarıyla."
    ),
    "intro": (
        "İstanbul'da riskli yapısını yenileyen maliklere devletin sunduğu kira yardımı, hibe, kredi ve vergi "
        "muafiyetlerini Bakanlık duyurularına dayanarak tek sayfada topladık. Tutarlar dönem dönem güncellenir; "
        f"son kontrol: {CHECKED}."
    ),
    "body": [
        _rt(
            "Kısaca: hangi destekler var?",
            "<ul>"
            "<li><b>Kira yardımı:</b> İstanbul'da riskli yapısı yıkılan hak sahiplerine aylık <b>8.000 TL</b>. "
            "2026'da geçerli olan son resmî tutar budur; 2027 tablosu henüz açıklanmadı.</li>"
            "<li><b>İBB ek kira desteği (duyuru):</b> İBB, Yarısı Bizden'e uygun maliklere Bakanlığın kira "
            "yardımı kadar ek kira ödeyeceğini açıkladı; İstanbul'da toplam aylık 16.000 TL'ye çıkabilir.</li>"
            + IBB_SUMMARY_LI
            + "<li><b>Yarısı Bizden:</b> konut başına <b>875.000 TL hibe + 875.000 TL kredi + 125.000 TL taşınma "
            "desteği</b>, toplam 1.875.000 TL. Kampanya <b>31 Aralık 2027</b>'ye kadar uzatıldı.</li>"
            "<li><b>Dünya Bankası destekli Bakanlık kredisi:</b> bağımsız bölüm başına <b>3 milyon TL'ye kadar</b>, "
            "aylık %0,69 faiz, ilk 12 ay ödemesiz, 180 aya kadar vade. Yarısı Bizden ile aynı kişi tarafından "
            "birlikte kullanılamaz.</li>"
            "<li><b>Harç ve vergi muafiyetleri:</b> 6306 sayılı Kanun kapsamındaki işlemlerde tapu harcı, noter "
            "harcı, belediye harçları ve damga vergisi alınmaz.</li>"
            "</ul>"
            "<p>Hangi desteğe hak kazandığınız binanızın riskli yapı tespitine, tapudaki hak sahipliğinize ve "
            "başvuru tarihine bağlıdır. Kendi durumunuz için tahmini bir toplam görmek isterseniz "
            '<a href="/kentsel-donusum/#destek">destek hesaplama aracını</a> kullanabilirsiniz.</p>',
            anchor="ozet",
        ),
        _rt(
            "Kira yardımı",
            "<p>İstanbul'da kentsel dönüşüm kira yardımı aylık <b>8.000 TL</b>'dir. Bakanlık bu tutarı 22 Aralık "
            "2024'te 5.500 TL'den 8.000 TL'ye çıkardı ve 2026 boyunca yeni bir tutar açıklanmadı. Ankara, Antalya, "
            "Bursa ve İzmir'de aylık 6.500 TL, diğer büyükşehirlerde 5.500 TL, kalan illerde 4.500 TL uygulanır.</p>"
            f"<p><b>2027:</b> Yeni yılın kira yardımı tablosu {CHECKED} itibarıyla henüz yayımlanmadı. Tablo "
            "açıklandığında bu sayfayı güncelliyoruz; o zamana kadar geçerli tutar 8.000 TL'dir.</p>"
            "<p><b>İBB ek kira desteği:</b> İBB 29 Kasım 2026'da, Yarısı Bizden kampanyasına uygun bulunan "
            "maliklere Bakanlığın ödediği kira yardımı kadar ek kira desteği vereceğini açıkladı. "
            + IBB_RENT_NEW
            + "<p>Kira yardımı riskli yapının boşaltılıp yıkılmasının ardından, binada oturan malike veya kiracıya "
            "yapılır. Yardımın kaç ay ödeneceği ve kiracıya yapılacak ödeme, başvuru sırasında İstanbul Altyapı ve "
            "Kentsel Dönüşüm Müdürlüğü tarafından belirlenir; başvuru ve belge listesi için "
            f'<a href="{SRC_AKDM}" rel="noopener">müdürlüğün kira yardımı sayfasına</a> bakın.</p>',
            anchor="kira-yardimi",
        ),
        _rt(IBB_HEADING, IBB_HTML, anchor="ibb-insaat-destegi"),
        _rt(
            "Yarısı Bizden: hibe ve kredi",
            "<p>İstanbul'un tüm ilçelerini kapsayan Yarısı Bizden kampanyasında destek tutarları Nisan 2025'te "
            "artırıldı:</p>"
            "<ul>"
            "<li><b>Konut:</b> 875.000 TL hibe, 875.000 TL kredi ve 125.000 TL taşınma desteği (toplam "
            "1.875.000 TL). Hak sahibinin diğer konutları için konut başına 1.750.000 TL kredi.</li>"
            "<li><b>İş yeri:</b> 437.500 TL hibe, 437.500 TL kredi ve 125.000 TL taşınma desteği (toplam "
            "1.000.000 TL). Diğer iş yerleri için 875.000 TL kredi.</li>"
            "</ul>"
            "<p>Kredinin geri ödemesi yapı ruhsatından 2 yıl sonra başlar; vade 10 yıla kadardır. İlk yıl faiz "
            "alınmaz, sonraki yıllarda borç TÜFE oranının yarısı kadar güncellenir. Hibe geri ödenmez.</p>"
            "<p>Kampanyanın süresi 31 Aralık 2026'da doluyordu; Bakan Murat Kurum 8 Eylül 2026'da bir yıl "
            "uzatıldığını duyurdu. Yeni son tarih <b>31 Aralık 2027</b>, tutarlar aynı kaldı. Sözleşme aşamasında "
            "başvuru sürecini sizin adınıza takip ediyoruz.</p>",
            anchor="yarisi-bizden",
        ),
        _rt(WB_LOAN_HEADING, WB_LOAN_HTML, anchor="yeni-paket"),
        _rt(
            "Harç ve vergi muafiyetleri",
            "<p>6306 sayılı Afet Riski Altındaki Alanların Dönüştürülmesi Hakkında Kanun'un 7. maddesine göre "
            "riskli yapılarla ilgili işlemlerde <b>noter harcı, tapu ve kadastro harcı, belediye harçları, damga "
            "vergisi, veraset ve intikal vergisi, banka ve sigorta muameleleri vergisi</b> ile döner sermaye "
            "ücretleri alınmaz. Belediye harçlarındaki muafiyet, mevcut inşaat alanının 1,5 katına kadar olan yeni "
            "inşaat alanı için geçerlidir.</p>"
            "<p>Muafiyetin uygulanması için kat karşılığı ve diğer sözleşmelerin 6306 sayılı Kanun kapsamında "
            "yapıldığının belgelenmesi gerekir. Yeni konut teslimlerinde indirimli KDV oranı uygulanabilir; güncel "
            "oran ve koşullar için mali müşavirinize danışın.</p>",
            anchor="muafiyetler",
        ),
        _rt(
            "Başvuruda nasıl yardımcı oluyoruz?",
            "<p>Destek başvuruları hak sahibi adına yapılır; biz dosyanın eksiksiz ve zamanında hazırlanması için "
            "yanınızdayız: riskli yapı raporu, malik kararları ve sözleşmenin 6306 kapsamında düzenlenmesi, kira "
            "yardımı ve Yarısı Bizden başvurularında gereken belgelerin hazırlanması ve sürecin takibi.</p>",
            anchor="yardim",
        ),
        (
            "faq",
            {
                "is_active": True,
                "anchor": "sorular",
                "heading": "Devlet destekleri hakkında sorular",
                "items": [
                    {
                        "question": "Kentsel dönüşümde kira yardımı ne kadar?",
                        "answer": "<p>İstanbul'da aylık 8.000 TL'dir; 2026'da geçerli son resmî tutar budur ve "
                        "2027 tablosu henüz açıklanmadı. İBB'nin duyurduğu eşdeğer ek destekle toplam aylık "
                        "16.000 TL'ye çıkabilir. Ödeme süresi ve kiracıya yapılacak ödeme başvuruda "
                        "belirlenir.</p>",
                    },
                    {
                        "question": "Yarısı Bizden hibesini geri ödemem gerekir mi?",
                        "answer": "<p>Hayır. Konut için 875.000 TL'lik hibe geri ödenmez; aynı tutardaki kredi ise "
                        "yapı ruhsatından 2 yıl sonra başlayarak 10 yıla kadar vadeyle geri ödenir.</p>",
                    },
                    {
                        "question": "Kentsel dönüşümde tapu harcı ödenir mi?",
                        "answer": "<p>6306 sayılı Kanun kapsamındaki işlemlerde tapu ve kadastro harcı alınmaz. "
                        "Sözleşmenin bu Kanun kapsamında yapıldığının belgelenmesi gerekir.</p>",
                    },
                    {
                        "question": "Destek tutarları değişir mi?",
                        "answer": "<p>Evet, Bakanlık tutarları dönem dönem günceller. Bu sayfadaki rakamlar "
                        f"Bakanlık duyurularına dayanır; son kontrol tarihi {CHECKED}.</p>",
                    },
                ],
            },
        ),
        _rt(
            "Kaynaklar",
            "<ul>"
            + "".join(
                f'<li><a href="{url}" rel="noopener">{label}</a></li>'
                for url, label in (
                    (SRC_KIRA, "Bakanlık: İstanbul'da kira desteği 8.000 TL (22.12.2024)"),
                    (SRC_YARISI, "Bakanlık: Yarısı Bizden destek tutarları artırıldı (30.04.2025)"),
                    (SRC_PAKET, "Bakanlık: İstanbul için yeni destek paketi (03.04.2026)"),
                    (SRC_KILAVUZ, "Bakanlık: Riskli Yapı Malikleri İçin Uygulama Kılavuzu (06.2026)"),
                    (SRC_AFDIS, "Bakanlık: İklim ve Afetlere Dayanıklı Şehirler Projesi"),
                    (SRC_AKDM, "İstanbul Altyapı ve Kentsel Dönüşüm Müdürlüğü: kira yardımı"),
                    (SRC_UZATMA, "Anadolu Ajansı: Yarısı Bizden 31 Aralık 2027'ye uzatıldı (08.09.2026)"),
                    (SRC_IBB, "Karar: İBB'den eşdeğer kira ve 1,3 milyon TL inşaat desteği duyurusu (29.11.2026)"),
                )
            )
            + IBB_SOURCE_LIS
            + "</ul>",
            anchor="kaynaklar",
        ),
        (
            "cta_banner",
            {
                "is_active": True,
                "anchor": "",
                "heading": "Binanız hangi desteklerden yararlanabilir?",
                "text": "Ön analizde destek başvurularını da birlikte planlıyoruz; ücretsizdir.",
                "cta": {"label": "Ücretsiz ön analiz iste", "href": "/teklif-al/", "variant": "primary"},
            },
        ),
    ],
}
