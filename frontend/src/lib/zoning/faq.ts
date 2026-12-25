import { kbPath } from "@/lib/kb";

/** İmar sorgusu sayfasının giriş metni (sayfa ve Markdown sürümü). */
export const ZONING_LEAD =
  "Ada ve parsel numarasıyla parselinizi haritada sınırlarıyla görün; alanını, emsalini, kat adedini ve plan kararını öğrenin. Bilgiler İBB e-Plan ve ilçe belediyesinin e-İmar sisteminden anlık alınır.";

/**
 * Sorgu aracının yanında görünen kısa soru-cevaplar: araç tek başına "ince içerik" sayılır; arama motorları ve
 * yapay zekâ yanıtları "emsal nedir, ada parsel nereden öğrenilir" sorularını buradan alıntılayabilir.
 * Yalnız tanım ve yol tarifi; değişken rakam yok (örnek hesaplar açıkça örnektir).
 */
export const ZONING_FAQ: { q: string; a: string; link?: { href: string; label: string } }[] = [
  {
    q: "Ada ve parsel numaramı nereden öğrenirim?",
    a: "Tapu senedinizde yazar. Tapu elinizde değilse e-Devlet'teki tapu bilgileri sorgulamasından ya da Tapu ve Kadastro Genel Müdürlüğü'nün Parsel Sorgu uygulamasında haritadan bulabilirsiniz.",
  },
  {
    q: "Emsal (KAKS) nedir?",
    a: "Kat alanı katsayısıdır: parselde yapılabilecek toplam kat alanının parsel alanına oranı. Örneğin 500 m² parselde emsal 2 ise yaklaşık 1.000 m² kat alanı yapılabilir. Otopark ve sığınak gibi bazı alanlar emsale dahil edilmez.",
  },
  {
    q: "TAKS nedir?",
    a: "Taban alanı katsayısıdır: binanın zemine oturan alanının parsel alanına oranı. Örneğin TAKS 0,40 ise 500 m² parselde binanın taban alanı en fazla 200 m² olur.",
  },
  {
    q: "İmar durumu kentsel dönüşümde neden önemli?",
    a: "Yeni binanın kaç kat ve kaç metrekare olacağını, dolayısıyla kaç daire çıkacağını imar hakları belirler. Malik toplantısından ve müteahhit tekliflerinden önce bilmek, teklifleri karşılaştırmayı kolaylaştırır.",
    link: { href: kbPath("kentsel-donusumde-kac-metrekare-daire-alirim"), label: "Kentsel dönüşümde kaç metrekare daire alırım?" },
  },
  {
    q: "Bu sorgu resmî imar durumu belgesi yerine geçer mi?",
    a: "Hayır. Sonuçlar İBB e-Plan ve ilçe belediyelerinin e-İmar sistemlerinden bilgi amaçlı alınır. Proje ve ruhsat işlemleri için resmî imar durumu belgesi ilçe belediyesinin imar müdürlüğünden alınır.",
  },
];
