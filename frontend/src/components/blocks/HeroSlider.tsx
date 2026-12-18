"use client";

import { getImageProps } from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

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
 * soldan sağa yavaşça gezinir (hero-kenburns, mobilde "pan"), böylece binanın tamamı görünür.
 */
function SlideImage({ s, first, active }: { s: HeroSlide; first: boolean; active: boolean }) {
  // Alt metin: proje adı ve ilçe (Google Görseller + ekran okuyucu); kare başlığıyla aynı bilgi
  const alt = [s.title, s.district].filter(Boolean).join(", ");
  const { props } = getImageProps({ alt, fill: true, priority: first, quality: 80, src: withBase(s.url), sizes: "100vw" });
  // eslint-disable-next-line jsx-a11y/alt-text, @next/next/no-img-element -- alt props içinde; srcSet getImageProps ile üretilir
  return <img {...props} className={`object-cover ${active ? "hero-kenburns" : ""}`} />;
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
  const status = cur.status ? STATUS[cur.status] : "";

  return (
    <section
      aria-roledescription="vitrin"
      aria-label="Konut projelerimiz"
      data-hero-overlay=""
      className="relative isolate -mt-20 h-[92svh] min-h-[620px] overflow-hidden bg-night text-fg md:h-auto md:min-h-0"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      // Fare üstündeyken DURMAZ: vitrin tam ekran olduğundan imleç hep üstünde, hiç ilerlemiyordu.
      // Yalnız klavye odağı içerideyken (okuma/gezinme) durur.
      onFocusCapture={(e) => setPaused(e.target.matches(":focus-visible"))}
      onBlurCapture={() => setPaused(false)}
    >
      {/* Görsel: her ekranda tam zemin; saydam üst menü fotoğrafın üstünde durur */}
      <div className="absolute inset-0 -z-20 overflow-hidden">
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
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-60 bg-gradient-to-b from-night/90 via-night/55 to-transparent md:h-44 md:from-night/85 md:via-night/40" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 -z-10 hidden bg-gradient-to-r from-night/65 via-night/10 to-transparent md:block" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[62%] bg-gradient-to-t from-night via-night/75 to-transparent md:h-1/2 md:from-night/95 md:via-night/45" aria-hidden="true" />
      {/* Fotoğrafa dokununca projeye gider (yalnız mobil). Kaydırma tıklama sayılmaz. */}
      <Link
        href={cur.path}
        tabIndex={-1}
        aria-hidden="true"
        className="absolute inset-0 md:hidden"
        onClick={(e) => {
          if (swiped.current) e.preventDefault();
        }}
      />

      <div className="container-x pointer-events-none relative flex h-full flex-col justify-between pb-6 pt-[88px] md:min-h-[100svh] md:justify-end md:pb-10 md:pt-32">
        {/* Mobil üst şerit: hikâye tarzı ilerleme çizgileri, sıra ve tüm projeler */}
        {count > 1 ? (
          <div className="pointer-events-auto md:hidden">
            <ol className="flex gap-1.5" aria-label="Vitrin projeleri">
              {slides.map((s, i) => (
                <li key={s.id} className="flex-1">
                  <button
                    type="button"
                    onClick={() => show(i)}
                    aria-label={`${s.title} göster`}
                    aria-current={i === idx}
                    className="flex h-11 w-full items-center"
                  >
                    <span className="relative block h-[3px] w-full overflow-hidden bg-white/25">
                      <span
                        className={`absolute inset-y-0 left-0 bg-gilt ${i === idx ? (paused ? "w-full" : "hero-progress") : i < idx ? "w-full" : "w-0"}`}
                        style={{ animationDuration: `${INTERVAL}ms` }}
                      />
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <div className="-mt-1 flex items-center justify-between">
              <p className="eyebrow !text-xs text-stone-700" aria-hidden="true">
                <span className="text-fg">{pad(idx + 1)}</span> / {pad(count)} · Projelerimiz
              </p>
              <Link href="/projeler/" className="eyebrow inline-flex min-h-11 items-center gap-2 !text-xs text-gilt">
                Tümü <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        ) : (
          <span />
        )}

        {/* Proje künyesi: kare değişince yeniden canlanır (key) */}
        <div key={cur.id} className="pointer-events-auto max-w-5xl" aria-live="polite">
          {eyebrow ? (
            <p className="eyebrow mb-5 hidden items-center gap-4 text-gilt md:flex">
              <span className="h-px w-10 bg-current" aria-hidden="true" />
              {eyebrow}
            </p>
          ) : null}
          {/* Konum ve durum: tek sade satır, ör. "Esenyurt  TAMAMLANDI" */}
          <p className={`rise ${anim ? "hero-in" : ""} flex flex-wrap items-center gap-x-3 gap-y-2 text-[17px] tracking-wide text-stone-800`}>
            {status ? <span className="tone-gold px-3 py-1 text-sm font-semibold uppercase tracking-[0.12em]">{status}</span> : null}
            {place ? <span>{place}</span> : null}
          </p>
          <p className={`display rise rise-2 ${anim ? "hero-in hero-in-2" : ""} mt-3 text-[3.1rem] font-semibold leading-[0.94] md:mt-6 md:text-8xl xl:text-[7.5rem]`}>{cur.title}</p>
          {cur.facts?.length ? (
            <ul className={`rise rise-3 ${anim ? "hero-in hero-in-3" : ""} mt-4 flex flex-wrap gap-x-8 gap-y-2 text-[17px] text-stone-700 md:mt-6`}>
              {cur.facts.map((f) => (
                <li key={f} className="flex items-center gap-3">
                  <span className="h-px w-5 bg-gilt" aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>
          ) : null}
          <div className={`rise rise-4 ${anim ? "hero-in hero-in-4" : ""} mt-6 flex flex-wrap items-center gap-x-8 gap-y-5 md:mt-10`}>
            <Link href={cur.path} className="btn btn-gilt w-full justify-center sm:w-auto">
              Projeyi incele <span aria-hidden="true">→</span>
            </Link>
            <Link href="/projeler/" className="link-line hidden text-fg md:inline-flex">
              Tüm projeler
            </Link>
          </div>
          {/* Mobil: sıradaki proje kartı (önizleme + ad); dokununca vitrin ilerler */}
          {count > 1 ? (
            <button
              type="button"
              onClick={() => go(1)}
              className="mt-4 flex w-full items-center gap-4 border border-white/20 bg-night/40 p-2 pr-4 text-left backdrop-blur-sm md:hidden"
            >
              <span className="relative block h-12 w-[72px] shrink-0 overflow-hidden bg-white/10">{rest ? <Thumb s={next} /> : null}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-medium uppercase tracking-[0.16em] text-stone-600">Sıradaki proje</span>
                <span className="display block truncate text-xl font-semibold leading-tight">{next.title}</span>
              </span>
              <span aria-hidden="true" className="text-gilt">→</span>
            </button>
          ) : null}
        </div>

        {count > 1 ? (
          <div className="pointer-events-auto mt-8 hidden items-center justify-between gap-5 border-t border-white/20 pt-5 md:mt-12 md:flex">
            <ol className="flex gap-x-5" aria-label="Vitrin projeleri">
              {slides.map((s, i) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => show(i)}
                    aria-label={`${s.title} göster`}
                    aria-current={i === idx}
                    className={`group block text-left ${i === idx ? "text-fg" : "text-stone-500 hover:text-fg"}`}
                  >
                    <span className="relative block h-[2px] w-24 overflow-hidden bg-white/20">
                      <span
                        className={`absolute inset-y-0 left-0 bg-gilt ${i === idx ? (paused ? "w-full" : "hero-progress") : i < idx ? "w-full" : "w-0"}`}
                        style={{ animationDuration: `${INTERVAL}ms` }}
                      />
                    </span>
                    <span className="eyebrow mt-3 hidden max-w-24 truncate !text-xs lg:block">{s.title}</span>
                  </button>
                </li>
              ))}
            </ol>
            <div className="flex items-center gap-4 md:gap-6">
              <p className="eyebrow hidden !text-xs text-stone-500 sm:block" aria-hidden="true">
                Sıradaki · <span className="text-fg">{next.title}</span>
              </p>
              <p className="eyebrow hidden !text-xs text-stone-500 sm:block" aria-hidden="true">
                <span className="text-fg">{pad(idx + 1)}</span> / {pad(count)}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label="Önceki proje"
                  className="flex h-11 w-11 items-center justify-center border border-white/25 transition-colors hover:border-gilt hover:text-gilt"
                >
                  <span aria-hidden="true">←</span>
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label="Sonraki proje"
                  className="flex h-11 w-11 items-center justify-center border border-white/25 transition-colors hover:border-gilt hover:text-gilt"
                >
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
