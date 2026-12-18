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
  /** Mobil için kare kırpım (yoksa geniş görsel kullanılır) */
  squareUrl?: string;
};

const pad = (n: number) => String(n).padStart(2, "0");
const INTERVAL = 7000;
/**
 * Sanat yönetimi: geniş ekranda 16:9 kapak, mobilde kare kırpım. Tek <img> + <source>: tarayıcı yalnız birini indirir.
 * (16:9 görsel dar ve uzun bir kutuya `cover` ile sığdırılınca ~2 kat büyütülüyordu: mobilde bulanık görünüm.)
 */
function SlideImage({ s, first, active }: { s: HeroSlide; first: boolean; active: boolean }) {
  // Alt metin: proje adı ve ilçe (Google Görseller + ekran okuyucu); kare başlığıyla aynı bilgi
  const alt = [s.title, s.district].filter(Boolean).join(", ");
  const common = { alt, fill: true, priority: first, quality: 80 } as const;
  const wide = getImageProps({ ...common, src: withBase(s.url), sizes: "100vw" }).props;
  const { props: mobile } = getImageProps({
    ...common,
    src: withBase(s.squareUrl ?? s.url),
    sizes: s.squareUrl ? "100vw" : "180vw",
  });
  return (
    <picture>
      <source media="(min-width: 768px)" srcSet={wide.srcSet} sizes={wide.sizes} />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- alt props içinde */}
      <img {...mobile} className={`object-cover ${active ? "hero-kenburns" : ""}`} />
    </picture>
  );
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
    const t = window.setTimeout(() => setIdx((i) => (i + 1) % count), INTERVAL);
    return () => window.clearTimeout(t);
  }, [idx, paused, count, rest]);

  const go = (d: number) => setIdx((i) => (i + d + count) % count);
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
      className="relative isolate -mt-20 overflow-hidden bg-night text-fg"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      // Fare üstündeyken DURMAZ: vitrin tam ekran olduğundan imleç hep üstünde, hiç ilerlemiyordu.
      // Yalnız klavye odağı içerideyken (okuma/gezinme) durur.
      onFocusCapture={(e) => setPaused(e.target.matches(":focus-visible"))}
      onBlurCapture={() => setPaused(false)}
    >
      {/* Görsel: mobilde akış içinde kare kutu (yazı altında, görselin ortasında değil), md'den itibaren tam zemin */}
      <div className="relative aspect-[4/5] overflow-hidden md:absolute md:inset-0 md:-z-20 md:aspect-auto">
        {slides.map((s, i) => (
          <div
            key={s.id}
            aria-hidden={i !== idx}
            className={`absolute inset-0 transition-opacity duration-[1400ms] ease-out ${i === idx ? "opacity-100" : "opacity-0"}`}
          >
            {i === 0 || i === idx || rest ? <SlideImage s={s} first={i === 0} active={i === idx} /> : null}
          </div>
        ))}
        {/* Mobil: görselin altı koyu zemine yumuşakça karışır */}
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-night to-transparent md:hidden" aria-hidden="true" />
        {/* Saydam üst menünün arkası: logo ve menü her fotoğrafta okunsun */}
        <div className="absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-night/85 via-night/40 to-transparent" aria-hidden="true" />
        {/* Görsele dokununca projeye gider (yalnız mobil; geniş ekranda yazı katmanı üstte). Kaydırma tıklama sayılmaz. */}
        <Link
          href={cur.path}
          tabIndex={-1}
          aria-hidden="true"
          className="absolute inset-0 md:hidden"
          onClick={(e) => {
            if (swiped.current) e.preventDefault();
          }}
        />
      </div>
      {/* Geniş ekran okunabilirlik: altta ve solda koyu degrade; görselin üstü ve sağı açık kalır */}
      <div className="absolute inset-0 -z-10 hidden bg-gradient-to-r from-night/65 via-night/10 to-transparent md:block" aria-hidden="true" />
      <div className="absolute inset-x-0 bottom-0 -z-10 hidden h-1/2 bg-gradient-to-t from-night/95 via-night/45 to-transparent md:block" aria-hidden="true" />

      <div className="container-x relative -mt-10 flex flex-col pb-8 md:mt-0 md:min-h-[100svh] md:justify-end md:pb-10 md:pt-32">
        

        {/* Proje künyesi: kare değişince yeniden canlanır (key) */}
        <div key={cur.id} className="max-w-5xl" aria-live="polite">
          {eyebrow ? (
            <p className="eyebrow mb-5 hidden items-center gap-4 text-gilt md:flex">
              <span className="h-px w-10 bg-current" aria-hidden="true" />
              {eyebrow}
            </p>
          ) : null}
          {/* Konum ve durum: tek sade satır (çerçeveli etiket yerine), ör. "Esenyurt — Tamamlandı" */}
          <p className="rise flex flex-wrap items-center gap-x-3 text-[17px] tracking-wide text-stone-800">
            {place ? <span>{place}</span> : null}
                        {status ? <span className="tone-gold px-3 py-1 text-sm font-semibold uppercase tracking-[0.12em]">{status}</span> : null}
          </p>
          <p className="display rise rise-2 mt-4 text-[2.9rem] font-semibold leading-[0.96] md:mt-6 md:text-8xl xl:text-[7.5rem]">{cur.title}</p>
          {cur.facts?.length ? (
            <ul className="rise rise-3 mt-4 flex flex-wrap gap-x-8 gap-y-2 text-[17px] text-stone-700 md:mt-6">
              {cur.facts.map((f) => (
                <li key={f} className="flex items-center gap-3">
                  <span className="h-px w-5 bg-gilt" aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="rise rise-4 mt-7 flex flex-wrap items-center gap-x-8 gap-y-5 md:mt-10">
            <Link href={cur.path} className="btn btn-gilt">
              Projeyi incele <span aria-hidden="true">→</span>
            </Link>
            <Link href="/projeler/" className="link-line text-fg">
              Tüm projeler
            </Link>
          </div>
        </div>

        {count > 1 ? (
          <div className="mt-8 flex items-center justify-between gap-5 border-t border-white/20 pt-5 md:mt-12">
            <ol className="flex gap-x-3 py-3 md:gap-x-5 md:py-0" aria-label="Vitrin projeleri">
              {slides.map((s, i) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => setIdx(i)}
                    aria-label={`${s.title} göster`}
                    aria-current={i === idx}
                    className={`group block text-left ${i === idx ? "text-fg" : "text-stone-500 hover:text-fg"}`}
                  >
                    <span className="relative block h-[2px] w-10 overflow-hidden bg-white/20 md:w-24">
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
