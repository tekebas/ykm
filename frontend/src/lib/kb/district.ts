import { kbPath } from "./index";

export type DistrictQuestion = { q: string; a: string; more: { label: string; path: string } };

/**
 * İlçe rehberlerinde gösterilen, ilçe adıyla sorulan sorular. Mevzuat İstanbul'un her ilçesinde aynıdır;
 * ilçeye göre değişen yalnız başvurulacak belediye ve parselin imar durumudur. Bu yüzden cevaplar
 * rakam içermez (tutarlar tek yerde, ilgili bilgi bankası maddesinde durur) ve o maddeye bağlanır.
 */
export function districtQuestions(d: string): DistrictQuestion[] {
  const b = `${d} Belediyesi`;
  return [
    {
      q: `${d} ilçesinde kentsel dönüşüm nasıl yapılır?`,
      a: `Süreç İstanbul'un her ilçesinde aynı sırayla ilerler: maliklerden biri Bakanlıkça lisanslı bir kuruluşa riskli yapı tespiti yaptırır, malikler hisseleri oranında salt çoğunlukla karar alır, müteahhitle sözleşme imzalanır, bina boşaltılıp yıkılır ve ${b}'nden alınan yapı ruhsatıyla yeni bina yapılır.`,
      more: { label: "Süreç adım adım", path: kbPath("kentsel-donusum-sureci-adim-adim") },
    },
    {
      q: `${d} ilçesinde kentsel dönüşüm için nereye başvurulur?`,
      a: `Riskli yapı tespiti için Bakanlıkça lisanslandırılmış bir kuruluşa; yıkım ruhsatı, yapı ruhsatı ve kira yardımı için ${b}'ne; tespite itiraz için Bakanlığın İstanbul'daki Kentsel Dönüşüm Müdürlüğü'ne başvurulur.`,
      more: { label: "Hangi işlem için hangi kurum", path: kbPath("kentsel-donusum-baskanligi-ve-il-mudurlugu-ne-yapar") },
    },
    {
      q: `${d} ilçesinde kira yardımı başvurusu nereye yapılır?`,
      a: `İstanbul'da kira yardımı işlemleri ilçe belediyelerine devredilmiştir. Binanız ${d} sınırlarındaysa başvuruyu, tahliye veya yıkımdan itibaren bir yıl içinde ${b}'ne yaparsınız.`,
      more: { label: "Başvuru adımları ve gerekli evraklar", path: kbPath("kira-yardimi-basvurusu-nasil-yapilir") },
    },
    {
      q: `${d} ilçesinde kaç metrekare daire alacağımı nasıl öğrenirim?`,
      a: `Yeni binada size düşecek alan, parselin imar durumuna ve müteahhitle yapılan paylaşıma bağlıdır; mevzuatta sabit bir oran yoktur. İmar durumu parsele özeldir: ada ve parsel numaranızla ${b}'nden imar durumunu öğrenebilirsiniz.`,
      more: { label: "Kaç metrekare daire alırım?", path: kbPath("kentsel-donusumde-kac-metrekare-daire-alirim") },
    },
    {
      q: `${d} ilçesinde kentsel dönüşüm firması nasıl seçilir?`,
      a: "Müteahhidi malikler hisseleri oranında salt çoğunlukla seçer. Firmanın müteahhitlik yetki belgesine, bitirdiği binalara, teklifin teslim süresine ve teminat hükümlerine bakın; teklifleri aynı kalemlerle karşılaştırın.",
      more: { label: "Müteahhit seçerken kontrol listesi", path: kbPath("kentsel-donusumde-muteahhit-nasil-secilir") },
    },
    {
      q: `${d} ilçesinde kiracılar kentsel dönüşümde ne hak alır?`,
      a: `Kiracı karara katılmaz ve tahliye süresine uyar; buna karşılık aylık kira yardımı tutarının iki katını tek seferde alabilir. Başvuru ${b}'ne yapılır.`,
      more: { label: "Kiracının hakları", path: kbPath("kentsel-donusumde-kiracinin-haklari") },
    },
  ];
}
