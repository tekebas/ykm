import { getImageProps } from "next/image";
import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { getLocalizer } from "@/i18n/paths";
import { getLang, getT } from "@/i18n/server";
import { videoLd } from "@/lib/jsonld";
import { MEETING_FILM as film } from "@/lib/meeting";
import { withBase } from "@/lib/site";

import { MeetingVideo, type MeetingCue } from "./MeetingVideo";

/**
 * Kat malikleri toplantısı: ana sayfa ve Kentsel Dönüşüm sayfasında filmli sahne.
 * Toplantının yeri, tarihi ve hangi projeye ait olduğu bilinmediği için yazılmaz (CLAUDE.md §7).
 */
export async function MeetingFilm({ stepsHref, ldPath }: { stepsHref: string; /** Verilirse VideoObject üretilir (tek sayfada). */ ldPath?: string }) {
  const [lang, t, L] = await Promise.all([getLang(), getT(), getLocalizer()]);
  const poster = getImageProps({ src: withBase(film.poster), alt: "", width: film.width, height: film.height, quality: 70 }).props.src;
  const lead = t("Evini yenileyecek insanın aklında çok soru olur: Ödemeyi nasıl yapacağız, teminatımız ne, inşaat ne kadar sürer? Toplantılarımızda bunları bütün komşuların önünde açık açık konuşuyoruz. Kararı da sizlere bırakıyoruz.");
  const label = t("Kat malikleri toplantısından konuşmalar: sahnede masa, perdede daire planı, salonda kat malikleri");
  // Altyazı: konuşmanın düzeltilmiş dökümü; `at` filmdeki saniye. Film yeniden kurgulanırsa birlikte güncellenir.
  const cues: MeetingCue[] = [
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
  const facts = [
    [t("Teknik şartname"), t("Kullanılacak malzeme ve markalar yazılı olarak belirlenir.")],
    [t("Teminat"), t("Kat maliklerinin güvencesi sözleşmeyle kayıt altına alınır.")],
    [t("Denetim"), t("İnşaat, maliklerin belirlediği heyetle birlikte düzenli olarak incelenir.")],
  ];
  return (
    <section id={film.anchor} aria-labelledby="toplanti-baslik" className="relative isolate scroll-mt-20 overflow-hidden bg-night text-fg">
      {/* Zemin: salonun bulanık ışığı; yazı tarafı lacivertle kapanır */}
      <div className="absolute inset-0 -z-10 bg-cover bg-center" style={{ backgroundImage: `url(${withBase(film.backdrop)})` }} aria-hidden="true" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-night/85 via-night/80 to-night lg:bg-gradient-to-r lg:from-night lg:via-night/90 lg:to-night/25 rtl:lg:bg-gradient-to-l" aria-hidden="true" />
      <div className="container-x grid gap-12 py-16 md:py-24 lg:grid-cols-12 lg:items-center lg:gap-16 lg:py-28">
        <div className="lg:col-span-7">
          <p className="eyebrow flex items-center gap-4 text-gilt">
            {t("Kat malikleri toplantısı")} <span className="h-px w-12 bg-gilt/50" aria-hidden="true" />
          </p>
          <h2 id="toplanti-baslik" className="display mt-5 text-[2.9rem] font-semibold leading-[0.98] md:text-7xl xl:text-[5.5rem]">
            {t("Kat malikleriyle")} <em className="inline-block text-gilt">{t("aynı salonda,")}</em> {t("yüz yüze.")}
          </h2>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-stone-700 md:mt-8 md:text-xl">{lead}</p>
          {/* Mobilde sayfa uzamasın: üç kısa not yalnız geniş ekranda */}
          <dl className="mt-12 hidden max-w-2xl grid-cols-3 border-t hairline-light md:grid">
            {facts.map(([k, v]) => (
              <div key={k} className="py-6 pe-6">
                <dt className="eyebrow text-gilt">{k}</dt>
                <dd className="mt-2 text-[17px] leading-snug">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-4 md:mt-10">
            <Link href={L("/iletisim/")} className="btn btn-gilt">
              {t("Binanız için görüşelim")} <span className="dir-arrow" aria-hidden="true">→</span>
            </Link>
            <Link href={stepsHref} className="link-line text-fg hover:text-gilt">
              {t("Süreci adım adım görün")}
            </Link>
          </div>
        </div>
        {/* Film: altın köşe çizgisiyle çerçevelenmiş dikey kadraj; mobilde başlıktan hemen önce */}
        <div className="relative order-first mx-auto w-full max-w-[30rem] lg:order-none lg:col-span-5">
          <span className="absolute -end-3 -top-3 h-2/5 w-2/5 border-e-2 border-t-2 border-gilt md:-end-5 md:-top-5" aria-hidden="true" />
          <span className="absolute -bottom-3 -start-3 h-2/5 w-2/5 border-b-2 border-s-2 border-gilt md:-bottom-5 md:-start-5" aria-hidden="true" />
          <div className="relative shadow-[0_50px_90px_-30px_rgb(0_0_0/0.8)]">
            <MeetingVideo src={withBase(film.video)} poster={poster} width={film.width} height={film.height} label={label} cues={cues} />
          </div>
        </div>
      </div>
      {ldPath ? (
        <JsonLd
          data={videoLd({ lang, name: t("Kat malikleri toplantısı"), description: lead, contentUrl: film.video, thumbnail: film.poster, uploadDate: film.uploadDate, path: ldPath, anchor: film.anchor, duration: film.duration, transcript: cues.map((c) => c.text).join(" ") })}
        />
      ) : null}
    </section>
  );
}
