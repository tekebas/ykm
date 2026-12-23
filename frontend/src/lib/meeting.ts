import type { TFunction } from "@/i18n/translate";

/** Kat malikleri toplantısı filmi: 67 sn'lik konuşma kolajı (özgün 16,5 dk'lık kayıt repoda tutulmaz). */
export const MEETING_FILM = {
  anchor: "kat-malikleri-toplantisi",
  video: "/video/kat-malikleri-toplantisi-sesli.mp4",
  poster: "/decor/kat-malikleri-konusma.webp",
  /** Bölüm zemini: aynı karenin bulanık, küçük kopyası */
  backdrop: "/decor/kat-malikleri-zemin.webp",
  width: 720,
  height: 900,
  uploadDate: "2026-12-23T09:00:00+03:00",
  seconds: 67,
  /** Filmin VideoObject, sitemap ve llms.txt kayıtlarında gösterilen sayfası (Türkçe yol) */
  page: "/kentsel-donusum/",
} as const;

export type MeetingCue = { at: number; chapter: string; text: string };

/** Bölümün giriş metni; VideoObject ve sitemap açıklaması da budur. */
export const meetingLead = (t: TFunction) =>
  t("Evini yenileyecek insanın aklında çok soru olur: Ödemeyi nasıl yapacağız, teminatımız ne, inşaat ne kadar sürer? Toplantılarımızda bunları bütün komşuların önünde açık açık konuşuyoruz. Kararı da sizlere bırakıyoruz.");

/** Altyazı: konuşmanın düzeltilmiş dökümü; `at` filmdeki saniye. Film yeniden kurgulanırsa birlikte güncellenir. */
export const meetingCues = (t: TFunction): MeetingCue[] => [
  { at: 0, chapter: t("1992'den beri"), text: t("Biz 92 yılından beri inşaat firmasıyız. Baba mesleğini sürdürüyoruz.") },
  { at: 4.7, chapter: t("1992'den beri"), text: t("O günden beri Beylikdüzü'nde, Büyükçekmece'de, Esenyurt'ta, Bağcılar'da, Yenibosna'da, Bahçelievler'de,") },
  { at: 11.75, chapter: t("1992'den beri"), text: t("yani İstanbul'un çeşitli ilçelerinde inşaatlarımız hâlihazırda devam etmektedir.") },
  { at: 16.3, chapter: t("Teknik şartname"), text: t("Burada kullanılacak olan malzeme isimleri, markaları") },
  { at: 19.65, chapter: t("Teknik şartname"), text: t("ve yapılacak olan inşaatın tümü, o teknik detay, şartnamemizde vardır.") },
  { at: 24.95, chapter: t("Aynı kalite"), text: t("Dolayısıyla biz 46 dairemize ne uygulayacaksak aynısını sizin dairenize de uygulayacağız.") },
  { at: 31, chapter: t("Aynı kalite"), text: t("Kaliteli bir ürün inşa etmemiz lazım. Yani yaşanabilir, refah bir daire ortamı yaratmamız lazım.") },
  { at: 36.2, chapter: t("Teminat"), text: t("Heyet, müteahhidin adındaki tüm taşınmazlara ipotek koyacaktır.") },
  { at: 41.65, chapter: t("Teminat"), text: t("Yani satılamaz şerhi koyacaktır.") },
  { at: 43.47, chapter: t("Her ay denetim"), text: t("Ayda bir, belirlemiş olduğunuz heyet inşaatın durumunu öğrenmek için bizden yazılı müracaatta bulunur.") },
  { at: 51.57, chapter: t("Her ay denetim"), text: t("Beraber bizim şantiye şefimiz ve mühendisimizle inşaatı gezerler, denetlerler.") },
  { at: 57.1, chapter: t("Her ay denetim"), text: t("Bunun bilgileri sizinle paylaşılacaktır.") },
  { at: 59.13, chapter: t("Karar sizin"), text: t("Bizimle veya bir başkasıyla, kiminle yol yürüyeceğinize siz karar vereceksiniz.") },
  { at: 63.7, chapter: t("Karar sizin"), text: t("Bunun karar mercii sizlersiniz.") },
];

/** Konuşma metni tek parça (VideoObject, llms-full.txt). */
export const meetingTranscript = (t: TFunction) => meetingCues(t).map((c) => c.text).join(" ");
