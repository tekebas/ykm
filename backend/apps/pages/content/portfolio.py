"""Gerçek proje portföyü.

Kaynaklar:
- biristanbulyapi.com (müşterinin kendi sitesi, 2026-12-10): ilk iki projenin adı ve özet metni.
- Yenibosna tanıtım filmi (ufuk, 2026-12-11).
- ufuk'un "PROJELER" klasörü (2026-12-13): klasör adları (bitmiş / planlanan), dosya adları (ilçe, mahalle,
  apartman adı), İstanbul Rezidans broşürü (99 bağımsız bölüm, 4 işyeri, Doğan Araslı Bulvarı),
  Bağcılar Kirazlı kat planı (2794 ada, A1 blok, normal katta 6 adet 3+1) ve kesit görseli (16 kat).
- Güncel "PROJELER" klasörü (2026-12-14): Bağcılar Kirazlı daire planları (Arten Mimarlık PDF'leri: orta,
  köşe üst, köşe alt 3+1) ve Elmas İstanbul Konakları broşürü (80 daire; 2+1, 3+1 dubleks, 4+1 dubleks;
  A, B, C1, C2 blokları; sosyal alanlar; A blok tip 4 planı ve vaziyet planı). Broşür sayfalarından
  yalnız yazısız/logosuz bölümler kırpıldı.

Kural: yalnız bu kaynaklarda yazan bilgi girilir. Kaynakta olmayan alan (teslim tarihi, kat sayısı,
daire sayısı...) BOŞ kalır ve panelden doldurulur. Görsellerin tümü 3D görselleştirmedir.
Görseller `portfolio_images/` altında; asıllarından en uzun kenar ≤2400 px, WebP q80, EXIF/GPS'siz.

Alanlar: status ("completed" | "ongoing" | "planned" | ""), district, neighbourhood, unit_count,
floor_count, is_visualization, caption, video_url, first (listede ilk sıraya al),
floor_plans (kat planları; ProjectPage.floor_plans boşsa doldurulur, bkz. _plan).
Var olan sayfalar için (import_portfolio yeniden çalışınca): boş künye alanları doldurulur;
`replaces_summary` editör değiştirmediyse özeti, `replaces_gallery` editör değiştirmediyse galeriyi yeniler.
"""

SOURCE = "biristanbulyapi.com + PROJELER klasörü"
COLLECTION = "Projeler"

VIS = "Görselleştirme"
_IN = {"Esenyurt": "Esenyurt'ta", "Beylikdüzü": "Beylikdüzü'nde"}


def _imgs(key, n):
    return [f"{key}-{i}.webp" for i in range(1, n + 1)]


def _rooms(*pairs):
    return [{"name": n, "area": a} for n, a in pairs]


def _plan(image, kind, title, unit_type="", count=None, net=None, gross=None, rooms=(), note=""):
    return {
        "image": image,
        "kind": kind,
        "title": title,
        "unit_type": unit_type,
        "count": count,
        "net_area": net,
        "gross_area": gross,
        "rooms": list(rooms),
        "note": note,
    }


BAGCILAR_PLANS = [
    _plan(
        "bagcilar-kirazli-2.webp",
        "floor",
        "A1 Blok · Normal kat",
        "6 × 3+1",
        6,
        gross="550",
        note="Her normal katta iki orta, iki köşe üst ve iki köşe alt olmak üzere altı adet 3+1 daire.",
    ),
    _plan(
        "bagcilar-kirazli-plan-orta.webp",
        "unit",
        "A1 Blok · Orta daire",
        "3+1",
        2,
        "78.11",
        "91.39",
        _rooms(
            ("Salon", "20.32"),
            ("Mutfak", "8.00"),
            ("Yatak odası", "12.11"),
            ("Oda", "8.75"),
            ("Oda", "8.19"),
            ("Banyo", "4.78"),
            ("WC", "1.92"),
            ("Antre", "11.30"),
            ("Balkon", "2.31"),
        ),
    ),
    _plan(
        "bagcilar-kirazli-plan-kose-ust.webp",
        "unit",
        "A1 Blok · Köşe daire (üst)",
        "3+1",
        2,
        "78.87",
        "92.15",
        _rooms(
            ("Salon", "21.01"),
            ("Mutfak", "7.47"),
            ("Yatak odası", "12.91"),
            ("Oda", "8.75"),
            ("Oda", "8.04"),
            ("Banyo", "5.12"),
            ("WC", "1.87"),
            ("Antre", "10.85"),
            ("Balkon", "2.48"),
        ),
    ),
    _plan(
        "bagcilar-kirazli-plan-kose-alt.webp",
        "unit",
        "A1 Blok · Köşe daire (alt)",
        "3+1",
        2,
        "78.18",
        "91.46",
        _rooms(
            ("Salon", "20.72"),
            ("Mutfak", "8.29"),
            ("Yatak odası", "12.91"),
            ("Oda", "8.98"),
            ("Oda", "8.24"),
            ("Banyo", "5.12"),
            ("WC", "2.04"),
            ("Antre", "8.89"),
            ("Balkon", "2.58"),
        ),
    ),
]

ELMAS_PLANS = [
    _plan(
        "elmas-ik-plan-vaziyet.webp",
        "site",
        "Vaziyet planı",
        note="A, B, C1 ve C2 blokları; ortada havuz ve peyzajlı ortak alan.",
    ),
    _plan("elmas-ik-plan-dubleks-alt.webp", "floor", "A Blok · Dubleks alt kat"),
    _plan(
        "elmas-ik-plan-tip4.webp",
        "unit",
        "A Blok · Tip 4 dubleks",
        "4+1 dubleks",
        6,
        "139",
        "166",
        _rooms(
            ("Salon", "27.00"),
            ("Mutfak", "9.00"),
            ("Ebeveyn yatak odası", "11.50"),
            ("Ebeveyn banyosu", "4.00"),
            ("Yatak odası 1", "8.50"),
            ("Yatak odası 2", "9.50"),
            ("Yatak odası (üst kat)", "23.00"),
            ("Banyo", "3.50"),
            ("Banyo (üst kat)", "3.50"),
            ("Giriş holü", "7.00"),
            ("Merdiven", "3.00"),
            ("Balkon 1", "11.00"),
            ("Balkon 2", "3.00"),
            ("Balkon 3", "2.50"),
            ("Teras", "13.50"),
        ),
        note="Alt katta salon, mutfak ve üç yatak odası; üst katta yatak odası, banyo ve teras.",
    ),
]

ELMAS_OLD_SUMMARY = (
    "Estetik yaklaşımı, işlevselliği ve yaşama değer katan detayları bir araya getiren konut "
    "projemiz Elmas İstanbul Konakları'nın görsellerini inceleyin."
)


def _apt(slug, title, district, neighbourhood, key, n, summary=None):
    """Bitmiş apartman projeleri: klasörde yalnız konum ve ad var."""
    place = f"{district} {neighbourhood} Mahallesi'nde" if neighbourhood else _IN[district]
    return {
        "slug": slug,
        "title": title,
        "district": district,
        "neighbourhood": neighbourhood,
        "status": "completed",
        "summary": summary or f"{place} tamamladığımız konut projesi {title.split(' (')[0]}.",
        "images": _imgs(key, n),
        "caption": VIS,
        "is_visualization": True,
    }


PROJECTS = [
    {
        "slug": "yenibosna-kentsel-donusum-projesi",
        "title": "Yenibosna Kentsel Dönüşüm Projesi",
        "district": "Bahçelievler",
        "status": "planned",
        "summary": "Güvenli ve sağlam yapılar, bloklar arasında yeşil bir avlu, ağaçların arasından uzanan "
        "yürüyüş yolları, ahşap pergola altında oturma alanları ve avlu içi çocuk oyun alanı.",
        "images": [f"yenibosna-{i}.webp" for i in range(1, 9)],
        "caption": VIS,
        "video_url": "/video/yenibosna-kentsel-donusum.mp4",
        "is_visualization": True,
        "first": True,
    },
    {
        "slug": "bahcelievler-konut-projesi",
        "title": "Bahçelievler Konut Projesi",
        "district": "Bahçelievler",
        "status": "planned",
        "summary": "Bahçelievler'de planladığımız iki bloklu konut projesi.",
        "images": _imgs("bahcelievler-konut", 6),
        "caption": VIS,
        "is_visualization": True,
    },
    {
        "slug": "bagcilar-kirazli-konut-projesi",
        "title": "Bağcılar Kirazlı Konut Projesi",
        "district": "Bağcılar",
        "neighbourhood": "Kirazlı",
        "status": "planned",
        "floor_count": 16,
        "summary": "Bağcılar Kirazlı'da planladığımız 16 katlı proje: 2 kat dükkân ve 14 kat konut. A blok "
        "normal katta 6 adet 3+1 daire (net 78–79 m², brüt 91–92 m²).",
        # kat planı artık "Kat planları" bölümünde; galeride yalnız kesit görseli kalır
        "images": _imgs("bagcilar-kirazli", 1),
        "caption": VIS,
        "is_visualization": True,
        "replaces_gallery": True,
        "floor_plans": BAGCILAR_PLANS,
    },
    {
        "slug": "elmas-istanbul-konaklari",
        "title": "Elmas İstanbul Konakları",
        "district": "Büyükçekmece",
        "unit_count": 80,
        "summary": "Büyükçekmece'de 2+1, 3+1 dubleks ve 4+1 dubleks dairelerden oluşan 80 daireli konut "
        "projemiz. A, B, C1 ve C2 bloklarında yatay mimariyi modern çizgilerle buluşturuyor; açık havuz, çocuk "
        "havuzu, pilates ve spor alanları, bay ve bayan hamam, sauna ve masaj odaları sunuyor.",
        "replaces_summary": ELMAS_OLD_SUMMARY,
        "images": _imgs("elmas-ik", 20),
        "floor_plans": ELMAS_PLANS,
        "caption": VIS,
        "is_visualization": True,
        "replaces_gallery": True,
    },
    {
        "slug": "istanbul-rezidans-esenyurt",
        "title": "İstanbul Rezidans Esenyurt",
        "district": "Esenyurt",
        "status": "completed",
        "unit_count": 99,
        "summary": "Esenyurt'un merkez caddesi Doğan Araslı Bulvarı üzerinde tamamladığımız konut projesi "
        "(Elysium Evleri): 1+1 ve 2+1 seçenekleriyle 99 bağımsız bölüm ve 4 işyeri; 24 saat kamera ve "
        "güvenlik, lobi hizmeti, 2 asansör, kapalı ve açık otopark.",
        "replaces_summary": "Esenyurt'taki konut projemiz İstanbul Rezidans'ın görsellerini inceleyin; mimari "
        "anlayışımızı ve yaşam alanlarına verdiğimiz değeri yakından görün.",
        "images": _imgs("rezidans-esenyurt", 6),
        "caption": VIS,
        "is_visualization": True,
        "replaces_gallery": True,
    },
    _apt("ecrin-su-evleri", "Ecrin Su Evleri", "Beylikdüzü", None, "ecrin-su-evleri", 2),
    _apt("bedirhan-apartmani", "Bedirhan Apartmanı", "Beylikdüzü", "Kavaklı", "bedirhan-apt", 1),
    _apt("sen-apartmani", "Şen Apartmanı", "Beylikdüzü", None, "sen-apt", 2),
    _apt("irmak-apartmani", "Irmak Apartmanı", "Esenyurt", None, "irmak-apt", 1),
    _apt("kirac-apartmani", "Kıraç Apartmanı", "Esenyurt", None, "kirac-apt", 1),
    _apt(
        "kanca-apartmani-mehmet-akif-ersoy",
        "Kanca Apartmanı (Mehmet Akif Ersoy)",
        "Esenyurt",
        "Mehmet Akif Ersoy",
        "kanca-apt-mae",
        2,
    ),
    _apt("erten-apartmani", "Erten Apartmanı", "Esenyurt", "Mehmet Akif Ersoy", "erten-apt", 1),
    _apt("yildiz-apartmani", "Yıldız Apartmanı", "Esenyurt", "Yeşilkent", "yildiz-apt", 2),
    _apt("hasankeyf-apartmani", "Hasankeyf Apartmanı", "Esenyurt", "Mehterçeşme", "hasankeyf-apt", 2),
    _apt(
        "kanca-apartmani-mehtercesme",
        "Kanca Apartmanı (Mehterçeşme)",
        "Esenyurt",
        "Mehterçeşme",
        "kanca-apt-mehtercesme",
        2,
    ),
    _apt(
        "mehtercesme-cumhuriyet-caddesi-projesi",
        "Cumhuriyet Caddesi Projesi",
        "Esenyurt",
        "Mehterçeşme",
        "cumhuriyet-cad",
        1,
        summary="Esenyurt Mehterçeşme Mahallesi'nde, Cumhuriyet Caddesi üzerinde tamamladığımız konut projesi.",
    ),
    _apt("aktas-apartmani", "Aktaş Apartmanı", "Esenyurt", "Mehterçeşme", "aktas-apt", 1),
]
