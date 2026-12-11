"""Gerçek proje portföyü: biristanbulyapi.com'dan (müşterinin kendi sitesi, 2026-12-10'da alındı).

Kaynak sitede yalnız proje adı ve görseller var; durum, ilçe (Esenyurt hariç), daire/kat sayısı ve
tarih yayımlanmamış. Bu yüzden o alanlar BOŞ: doğrulanmamış bilgi eklenmez, panelden doldurulur.
Görseller `portfolio_images/` altında, kaynak sitedeki dosya adlarıyla (1600x1200 WebP).
"""

SOURCE = "biristanbulyapi.com"
COLLECTION = "Projeler"

# Yenibosna: ufuk'un yüklediği tanıtım filminden (2026-12-11). Görseller filmden alınmış 3D
# görselleştirme kareleridir (is_visualization). Metin yalnız filmdeki başlıklardan; ilçe, durum,
# daire/kat sayısı filmde yok → boş. "first": proje listesinde ve vitrinde ilk sıraya alınır.
PROJECTS = [
    {
        "slug": "yenibosna-kentsel-donusum-projesi",
        "title": "Yenibosna Kentsel Dönüşüm Projesi",
        "district": None,
        "summary": "Güvenli ve sağlam yapılar, bloklar arasında yeşil bir avlu, ağaçların arasından uzanan "
        "yürüyüş yolları, ahşap pergola altında oturma alanları ve avlu içi çocuk oyun alanı.",
        "images": [f"yenibosna-{i}.webp" for i in range(1, 9)],
        "caption": "Görselleştirme",
        "video_url": "/video/yenibosna-kentsel-donusum.mp4",
        "is_visualization": True,
        "first": True,
    },
    {
        "slug": "elmas-istanbul-konaklari",
        "title": "Elmas İstanbul Konakları",
        "district": None,
        "summary": "Estetik yaklaşımı, işlevselliği ve yaşama değer katan detayları bir araya getiren konut "
        "projemiz Elmas İstanbul Konakları'nın görsellerini inceleyin.",
        "images": ["elmas-1.webp", "elmas-2.webp", "elmas-3.webp", "elmas-4.webp"],
    },
    {
        "slug": "istanbul-rezidans-esenyurt",
        "title": "İstanbul Rezidans Esenyurt",
        "district": "Esenyurt",
        "summary": "Esenyurt'taki konut projemiz İstanbul Rezidans'ın görsellerini inceleyin; mimari "
        "anlayışımızı ve yaşam alanlarına verdiğimiz değeri yakından görün.",
        "images": ["rezidans-1.webp", "rezidans-2.webp", "rezidans-3.webp"],
    },
]
