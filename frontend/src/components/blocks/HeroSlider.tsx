"use client";

import { getImageProps } from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { useLocalize, useT } from "@/i18n/client";
import { withBase } from "@/lib/site";
import type { ProjectStatus } from "@/lib/types";

export type HeroSlide = {
  id: number;
  title: string;
  path: string;
  district: string | null;
  neighbourhood?: string | null;
  status?: ProjectStatus;
  facts?: string[];
  url: string;
};

const pad = (n: number) => String(n).padStart(2, "0");
const INTERVAL = 7000;
/**
 * Kapak. Mobilde vitrin ekranı dolduran dikey sahnedir; fotoğraf yatay olduğundan etkin karede
 * ortalanmış durur ve yerinde çok hafif yakınlaşır (yana gezinme efekti yok).
 */
function SlideImage({ s, first, active }: { s: HeroSlide; first: boolean; active: boolean }) {
  // Alt metin: proje adı ve ilçe (Google Görseller + ekran okuyucu); kare başlığıyla aynı bilgi
  const alt = [s.title, s.district].filter(Boolean).join(", ");
  const { props } = getImageProps({ alt, fill: true, priority: first, quality: 80, src: withBase(s.url), sizes: "100vw" });
  // eslint-disable-next-line jsx-a11y/alt-text, @next/next/no-img-element -- alt props içinde; srcSet getImageProps ile üretilir
  return <img {...props} className={`object-contain md:object-cover ${active ? "hero-kenburns" : ""}`} />;
}

/** Mobil zemin: aynı fotoğrafın küçük kopyası, bulanık ve büyütülmüş (şeritteki küçük görselle aynı dosya, ek indirme yok). */
function Backdrop({ s }: { s: HeroSlide }) {
  const { props } = getImageProps({ alt: "", fill: true, quality: 70, src: withBase(s.url), sizes: "120px" });
  // eslint-disable-next-line jsx-a11y/alt-text, @next/next/no-img-element -- dekoratif (alt="")
  return <img {...props} className="scale-125 object-cover blur-2xl" />;
}

/** Mobil "Sıradaki proje" kartındaki küçük önizleme (yalnız diğer kareler yüklendikten sonra). */
function Thumb({ s }: { s: HeroSlide }) {
  const { props } = getImageProps({ alt: "", fill: true, quality: 70, src: withBase(s.url), sizes: "120px" });
  // eslint-disable-next-line jsx-a11y/alt-text, @next/next/no-img-element -- dekoratif (alt="")
  return <img {...props} className="object-cover" />;
}

const STATUS: Record<string, string> = { completed: "Tamamlandı", ongoing: "İnşaat sürüyor", planned: "Planlanan proje" };

/**
 * Ana sayfa açılışı: gayrimenkul projesi vitrini. Her kare bir proje: tam ekran kapak, durum etiketi,
 * konum, büyük proje adı, künye (bağımsız bölüm, kat) ve "Projeyi incele". Kentsel dönüşüm mesajı
 * vitrinin hemen altındaki bölümde (StreamField Hero → UrbanIntro).
 * İlk kare sunucuda render edilir (LCP, JS'siz de görünür). Klavye odağında ve azaltılmış harekette durur;
 * sekme arka plandayken zamanlayıcı tarayıcıca yavaşlatılır.
 */
export function HeroSlider({ slides, eyebrow }: { slides: HeroSlide[]; eyebrow?: string }) {
  const t = useT();
  const L = useLocalize();
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  // Künye giriş animasyonu yalnız kare değişince: ilk açılışta metin anında görünür (LCP)
  const [anim, setAnim] = useState(false);
  const show = (i: number) => {
    setAnim(true);
    setIdx(i);
  };
  // Diğer kareler ilk kare (LCP) ve sayfa yüklendikten sonra indirilir: mobilde açılışı yavaşlatmasın
  const [rest, setRest] = useState(false);
  const count = slides.length;

  useEffect(() => {
    if (count < 2) return;
    const start = () => window.setTimeout(() => setRest(true), 1500);
    if (document.readyState === "complete") {
      const t = start();
      return () => window.clearTimeout(t);
    }
    let t = 0;
    const onLoad = () => (t = start());
    window.addEventListener("load", onLoad, { once: true });
    return () => {
      window.removeEventListener("load", onLoad);
      window.clearTimeout(t);
    };
  }, [count]);

  useEffect(() => {
    if (count < 2 || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!rest) return;
    const t = window.setTimeout(() => {
      setAnim(true);
      setIdx((i) => (i + 1) % count);
    }, INTERVAL);
    return () => window.clearTimeout(t);
  }, [idx, paused, count, rest]);

  const go = (d: number) => show((idx + d + count) % count);
  // Parmakla kaydırma: yatay hareket 40 px'i geçerse önceki/sonraki proje (dikey kaydırmaya karışmaz)
  // Mobil proje şeridi: etkin kapak görünür alana kayar (sayfa dikey kaymaz)
  const strip = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = strip.current;
    const item = el?.children[idx] as HTMLElement | undefined;
    if (!el || !item) return;
    el.scrollTo({ left: item.offsetLeft - el.offsetLeft - 24, behavior: "smooth" });
  }, [idx]);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const onTouchStart = (e: React.TouchEvent) => {
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    swiped.current = false;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const t = touch.current;
    touch.current = null;
    if (!t || count < 2) return;
    const dx = e.changedTouches[0].clientX - t.x;
    const dy = e.changedTouches[0].clientY - t.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      swiped.current = true;
      go(dx < 0 ? 1 : -1);
    }
  };
  const cur = slides[idx];
  const next = slides[(idx + 1) % count];
  const place = [cur.neighbourhood, cur.district].filter(Boolean).join(", ");
  const status = cur.status ? t(STATUS[cur.status]) : "";

  return (
    <section
      aria-roledescription="vitrin"
      aria-label={t("Konut projelerimiz")}
      data-hero-overlay=""
      className="relative isolate -mt-20 overflow-hidden bg-night text-fg"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      // Fare üstündeyken DURMAZ: vitrin tam ekran olduğundan imleç hep üstünde, hiç ilerlemiyordu.
      // Yalnız klavye odağı içerideyken (okuma/gezinme) durur.
      onFocusCapture={(e) => setPaused(e.target.matches(":focus-visible"))}
      onBlurCapture={() => setPaused(false)}
    >
      {/* Mobil zemin: fotoğrafın bulanık kopyası + koyu ton; asıl fotoğraf üstte kırpılmadan durur */}
      <div className="absolute inset-0 -z-30 overflow-hidden md:hidden" aria-hidden="true">
        {slides.map((s, i) => (
          <div key={s.id} className={`absolute inset-0 transition-opacity duration-[1400ms] ease-out ${i === idx ? "opacity-100" : "opacity-0"}`}>
            {i === 0 || rest ? <Backdrop s={s} /> : null}
          </div>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-0 -z-20 bg-night/75 md:hidden" aria-hidden="true" />
      {/* Görsel. Mobil: menünün altında 3:2 kutu, fotoğrafın TAMAMI görünür (kırpma ve yakınlaşma yok; site sahibi 2026-12-19).
          Geniş ekran: tam zemin, saydam üst menü fotoğrafın üstünde durur. */}
      <div className="absolute inset-x-0 top-[132px] -z-10 aspect-[3/2] overflow-hidden md:inset-0 md:-z-20 md:aspect-auto">
        {slides.map((s, i) => (
          <div
            key={s.id}
            aria-hidden={i !== idx}
            className={`absolute inset-0 transition-opacity duration-[1400ms] ease-out ${i === idx ? "opacity-100" : "opacity-0"}`}
          >
            {i === 0 || i === idx || rest ? <SlideImage s={s} first={i === 0} active={i === idx} /> : null}
          </div>
        ))}
      </div>
      {/* Okunabilirlik: üstte menü için ince, altta yazı için koyu degrade; fotoğrafın ortası açık kalır */}
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 hidden h-44 bg-gradient-to-b from-night/85 via-night/40 to-transparent md:block" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 -z-10 hidden bg-gradient-to-r rtl:bg-gradient-to-l from-night/65 via-night/10 to-transparent md:block" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 hidden h-1/2 bg-gradient-to-t from-night/95 via-night/45 to-transparent md:block" aria-hidden="true" />
      {/* Fotoğrafa dokununca projeye gider (yalnız mobil). Kaydırma tıklama sayılmaz. */}
      <Link
        href={cur.path}
        tabIndex={-1}
        aria-hidden="true"
        className="absolute inset-x-0 top-[132px] aspect-[3/2] md:hidden"
        onClick={(e) => {
          if (swiped.current) e.preventDefault();
        }}
      />

      <div className="container-x pointer-events-none relative flex min-h-[100svh] flex-col gap-4 pb-6 pt-[88px] md:justify-end md:gap-0 md:pb-10 md:pt-32">
        {/* Mobil üst satır: bölüm adı ve tüm projeler */}
        <div className="pointer-events-auto flex items-center justify-between md:hidden">
          <p className="eyebrow flex items-center gap-3 !text-xs text-gilt">
            <span className="h-px w-8 bg-current" aria-hidden="true" />
            {t("Konut projelerimiz")}
          </p>
          <Link href={L("/projeler/")} className="eyebrow inline-flex min-h-11 items-center gap-2 !text-xs text-fg">
            {t("Tümü")} <span aria-hidden="true" className="dir-arrow text-gilt">→</span>
          </Link>
        </div>
        {/* Mobil: fotoğraf kutusunun akıştaki yeri (fotoğraf arkada mutlak konumlu) */}
        <div className="-mx-6 -mt-4 aspect-[3/2] shrink-0 md:hidden" aria-hidden="true" />

        {/* Mobil: büyük dış hat sıra numarası (dekor), kare değişince yeniden gelir */}
        <p
          key={`n-${cur.id}`}
          aria-hidden="true"
          className={`display outline-text pointer-events-none absolute end-6 top-[calc(132px+66.667vw+0.5rem)] text-[3.75rem] font-semibold leading-none md:hidden ${anim ? "hero-in" : ""}`}
        >
          {pad(idx + 1)}
        </p>

        <div className="flex flex-1 flex-col justify-between gap-4 md:block md:flex-none">
          {/* Proje künyesi: mobilde buzlu cam panel; kare değişince yeniden canlanır (key) */}
          <div
            key={cur.id}
            className="pointer-events-auto relative max-w-5xl"
            aria-live="polite"
          >
            {eyebrow ? (
              <p className="eyebrow mb-5 hidden items-center gap-4 text-gilt md:flex">
                <span className="h-px w-10 bg-current" aria-hidden="true" />
                {eyebrow}
              </p>
            ) : null}
            {/* Konum ve durum: tek sade satır, ör. "TAMAMLANDI  Esenyurt" */}
            <p className={`rise ${anim ? "hero-in" : ""} flex flex-wrap items-center gap-x-3 gap-y-2 text-[17px] tracking-wide text-stone-800`}>
              {status ? <span className="tone-gold px-3 py-1 text-sm font-semibold uppercase tracking-[0.12em]">{status}</span> : null}
              {place ? <span>{place}</span> : null}
            </p>
            <p className={`display rise rise-2 ${anim ? "hero-in hero-in-2" : ""} mt-2 text-[2.35rem] font-semibold leading-[0.95] md:mt-6 md:text-8xl xl:text-[7.5rem]`}>{cur.title}</p>
            {cur.facts?.length ? (
              <>
                {/* Mobil: künye rakamları büyük, açıklaması küçük ("80" / "bağımsız bölüm") */}
                <dl className={`mt-3 flex flex-wrap gap-x-6 gap-y-1 md:hidden ${anim ? "hero-in hero-in-3" : ""}`}>
                  {cur.facts.slice(0, 2).map((f) => {
                    const m = f.match(/^([\d.,+]+)\s+(.+)$/);
                    return (
                      <div key={f} className="flex items-baseline gap-2">
                        <dt className="sr-only">{m ? m[2] : f}</dt>
                        <dd className="flex items-baseline gap-2">
                          {m ? <span className="display text-3xl font-semibold leading-none text-gilt">{m[1]}</span> : null}
                          <span className="text-sm uppercase tracking-[0.12em] text-stone-700">{m ? m[2] : f}</span>
                        </dd>
                      </div>
                    );
                  })}
                </dl>
                <ul className="rise rise-3 mt-6 hidden flex-wrap gap-x-8 gap-y-2 text-[17px] text-stone-700 md:flex">
                  {cur.facts.map((f) => (
                    <li key={f} className="flex items-center gap-3">
                      <span className="h-px w-5 bg-gilt" aria-hidden="true" />
                      {f}
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
            <div className={`rise rise-4 ${anim ? "hero-in hero-in-4" : ""} mt-4 flex items-center gap-2 md:mt-10 md:flex-wrap md:gap-x-8 md:gap-y-5`}>
              <Link href={cur.path} className="btn btn-gilt flex-1 justify-center whitespace-nowrap max-md:!px-4 md:flex-none">
                {t("Projeyi incele")} <span className="dir-arrow" aria-hidden="true">→</span>
              </Link>
              {count > 1 ? (
                <>
                  <button type="button" onClick={() => go(-1)} aria-label={t("Önceki proje")} className="flex h-11 w-11 shrink-0 items-center justify-center border border-white/25 md:hidden">
                    <span className="dir-arrow" aria-hidden="true">←</span>
                  </button>
                  <button type="button" onClick={() => go(1)} aria-label={t("Sonraki proje")} className="flex h-11 w-11 shrink-0 items-center justify-center border border-white/25 md:hidden">
                    <span className="dir-arrow" aria-hidden="true">→</span>
                  </button>
                </>
              ) : null}
              <Link href={L("/projeler/")} className="link-line hidden text-fg md:inline-flex">
                {t("Tüm projeler")}
              </Link>
            </div>
          </div>

          {/* Mobil proje şeridi: tüm projeler küçük kapaklarla yan yana; etkin olanın altında ilerleme çizgisi */}
          {count > 1 ? (
            <ol ref={strip} className="pointer-events-auto -mx-6 flex snap-x scroll-px-6 gap-3 overflow-x-auto px-6 pb-1 [scrollbar-width:none] md:hidden" aria-label={t("Vitrin projeleri")}>
              {slides.map((s, i) => (
                <li key={s.id} className="w-[36%] shrink-0 snap-start">
                  <button type="button" onClick={() => show(i)} aria-label={t("{title} göster", { title: s.title })} aria-current={i === idx} className="block w-full text-start">
                    <span className={`relative block aspect-[3/2] overflow-hidden border bg-white/10 ${i === idx ? "border-gilt" : "border-white/15"}`}>
                      {i === 0 || rest ? <Thumb s={s} /> : null}
                    </span>
                    <span className="relative mt-2 block h-[2px] w-full overflow-hidden bg-white/20">
                      <span
                        className={`absolute inset-y-0 start-0 bg-gilt ${i === idx ? (paused ? "w-full" : "hero-progress") : "w-0"}`}
                        style={{ animationDuration: `${INTERVAL}ms` }}
                      />
                    </span>
                    <span className={`mt-1.5 block truncate text-sm ${i === idx ? "text-fg" : "text-stone-600"}`}>
                      <span className="text-gilt">{pad(i + 1)}</span> {s.title}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          ) : null}
        </div>

        {/* Sağ boşluk: sabit WhatsApp + asistan düğmeleri okların üstüne binmesin (çok geniş ekranda kenarda kalırlar) */}
        {count > 1 ? (
          <div className="pointer-events-auto mt-8 hidden items-center justify-between gap-5 border-t border-white/20 pt-5 md:mt-12 md:flex md:pe-60 min-[1820px]:pe-0">
            <ol className="flex gap-x-5" aria-label={t("Vitrin projeleri")}>
              {slides.map((s, i) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => show(i)}
                    aria-label={t("{title} göster", { title: s.title })}
                    aria-current={i === idx}
                    className={`group block text-start ${i === idx ? "text-fg" : "text-stone-500 hover:text-fg"}`}
                  >
                    <span className="relative block h-[2px] w-12 lg:w-24 overflow-hidden bg-white/20">
                      <span
                        className={`absolute inset-y-0 start-0 bg-gilt ${i === idx ? (paused ? "w-full" : "hero-progress") : i < idx ? "w-full" : "w-0"}`}
                        style={{ animationDuration: `${INTERVAL}ms` }}
                      />
                    </span>
                    <span className="eyebrow mt-3 hidden max-w-24 truncate !text-xs lg:block">{s.title}</span>
                  </button>
                </li>
              ))}
            </ol>
            <div className="flex items-center gap-4 md:gap-6">
              <p className="eyebrow hidden max-w-72 truncate !text-xs text-stone-500 xl:block" aria-hidden="true">
                {t("Sıradaki")} · <span className="text-fg">{next.title}</span>
              </p>
              <p className="eyebrow hidden !text-xs text-stone-500 sm:block" aria-hidden="true">
                <span className="text-fg">{pad(idx + 1)}</span> / {pad(count)}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label={t("Önceki proje")}
                  className="flex h-11 w-11 items-center justify-center border border-white/25 transition-colors hover:border-gilt hover:text-gilt"
                >
                  <span className="dir-arrow" aria-hidden="true">←</span>
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label={t("Sonraki proje")}
                  className="flex h-11 w-11 items-center justify-center border border-white/25 transition-colors hover:border-gilt hover:text-gilt"
                >
                  <span className="dir-arrow" aria-hidden="true">→</span>
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
