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
 * Geniş ekranda tam zemin kapak. `card`: mobil vitrin kartındaki yatay (3:2) görsel; fotoğrafın tamamına yakını görünür.
 */
function SlideImage({ s, first, active, card }: { s: HeroSlide; first: boolean; active?: boolean; card?: boolean }) {
  // Alt metin: proje adı ve ilçe (Google Görseller + ekran okuyucu); kare başlığıyla aynı bilgi
  const alt = [s.title, s.district].filter(Boolean).join(", ");
  const { props } = getImageProps({
    alt,
    fill: true,
    priority: first,
    quality: 80,
    src: withBase(s.url),
    sizes: card ? "(min-width: 768px) 1px, 88vw" : "(min-width: 768px) 100vw, 1px",
  });
  // eslint-disable-next-line jsx-a11y/alt-text, @next/next/no-img-element -- alt props içinde; srcSet getImageProps ile üretilir
  return <img {...props} className={`object-cover ${active ? "hero-kenburns" : ""}`} />;
}

const STATUS: Record<string, string> = {
  completed: "Tamamlandı",
  ongoing: "İnşaat sürüyor",
  planned: "Planlanan proje",
};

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
  // Ziyaretçi şeride dokunduysa otomatik geçiş biter: kontrol onda
  const [stopped, setStopped] = useState(false);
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
    if (count < 2 || paused || stopped || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!rest) return;
    const t = window.setTimeout(() => setIdx((i) => (i + 1) % count), INTERVAL);
    return () => window.clearTimeout(t);
  }, [idx, paused, stopped, count, rest]);

  const go = (d: number) => setIdx((i) => (i + d + count) % count);

  // Mobil vitrin: yatay kaydırmalı kart şeridi (scroll-snap). Kaydırma idx'i, idx de şeridi günceller.
  const rail = useRef<HTMLDivElement>(null);
  const auto = useRef(0); // programlı kaydırma sürerken kaydırma olayları idx'i geri çevirmesin
  const fromScroll = useRef(false);
  useEffect(() => {
    const el = rail.current;
    if (!el || el.offsetParent === null) return; // geniş ekranda şerit gizli
    if (fromScroll.current) {
      fromScroll.current = false;
      return;
    }
    const child = el.children[idx] as HTMLElement | undefined;
    if (!child) return;
    window.clearTimeout(auto.current);
    auto.current = window.setTimeout(() => (auto.current = 0), 800);
    el.scrollTo({
      left: child.offsetLeft - (el.clientWidth - child.clientWidth) / 2,
      behavior: "smooth",
    });
  }, [idx]);
  const onRailScroll = () => {
    const el = rail.current;
    if (!el || auto.current) return;
    const mid = el.scrollLeft + el.clientWidth / 2;
    let best = 0;
    let dist = Infinity;
    Array.from(el.children).forEach((c, i) => {
      const h = c as HTMLElement;
      const d = Math.abs(h.offsetLeft + h.clientWidth / 2 - mid);
      if (d < dist) {
        dist = d;
        best = i;
      }
    });
    if (best !== idx) {
      fromScroll.current = true;
      setIdx(best);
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
      // Fare üstündeyken DURMAZ: vitrin tam ekran olduğundan imleç hep üstünde, hiç ilerlemiyordu.
      // Yalnız klavye odağı içerideyken (okuma/gezinme) durur.
      onFocusCapture={(e) => setPaused(e.target.matches(":focus-visible"))}
      onBlurCapture={() => setPaused(false)}
    >
      {/* MOBİL: proje kartları şeridi. Her kart bir proje; sonraki kartın kenarı görünür, parmakla kaydırılır. */}
      <div className="pb-9 pt-24 md:hidden">
        <div className="container-x flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow flex items-center gap-3 text-gilt">
              <span className="h-px w-8 bg-current" aria-hidden="true" />
              Konut projeleri
            </p>
            <p className="display mt-3 text-[2.6rem] font-semibold leading-none">Projelerimiz</p>
          </div>
          <p className="display whitespace-nowrap pb-1 text-2xl text-stone-600" aria-hidden="true">
            <span className="text-gilt">{pad(idx + 1)}</span> / {pad(count)}
          </p>
        </div>
        <div
          ref={rail}
          onScroll={onRailScroll}
          onTouchStart={() => setStopped(true)}
          className="hero-rail mt-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-6 pb-1"
        >
          {slides.map((s, i) => {
            const where = [s.neighbourhood, s.district].filter(Boolean).join(", ");
            const st = s.status ? STATUS[s.status] : "";
            return (
              <Link
                key={s.id}
                href={s.path}
                aria-label={`${s.title}: projeyi incele`}
                className="group relative flex w-[86%] shrink-0 snap-center flex-col border border-white/15 bg-surface"
              >
                <span className="relative block aspect-[4/3] overflow-hidden">
                  <SlideImage s={s} first={i === 0} card />
                  {st ? (
                    <span className="tone-gold absolute left-0 top-0 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em]">{st}</span>
                  ) : null}
                </span>
                <span className="flex flex-1 flex-col px-5 pb-5 pt-4">
                  {where ? <span className="eyebrow text-gilt">{where}</span> : null}
                  <span className="display mt-2 text-[1.9rem] font-semibold leading-[1.05] text-fg">{s.title}</span>
                  {s.facts?.length ? <span className="mt-2 text-[17px] text-stone-700">{s.facts.join(" · ")}</span> : null}
                  <span className="h-5 shrink-0" aria-hidden="true" />
                  <span className="mt-auto flex items-center justify-between border-t border-white/15 pt-4 text-sm font-medium uppercase tracking-[0.14em] text-fg">
                    Projeyi incele{" "}
                    <span aria-hidden="true" className="text-gilt">
                      →
                    </span>
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
        <div className="container-x mt-6 flex items-center justify-between gap-5">
          <ol className="flex gap-2" aria-label="Vitrin projeleri">
            {slides.map((s, i) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => {
                    setStopped(true);
                    setIdx(i);
                  }}
                  aria-label={`${s.title} göster`}
                  aria-current={i === idx}
                  className="flex h-11 items-center"
                >
                  <span className={`block h-[3px] transition-all duration-500 ${i === idx ? "w-10 bg-gilt" : "w-5 bg-white/25"}`} />
                </button>
              </li>
            ))}
          </ol>
          <Link href="/projeler/" className="btn btn-gilt shrink-0 whitespace-nowrap">
            Tüm projeler <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>

      {/* GENİŞ EKRAN: tam zemin kapak */}
      <div className="absolute inset-0 -z-20 hidden overflow-hidden md:block">
        {slides.map((s, i) => (
          <div
            key={s.id}
            aria-hidden={i !== idx}
            className={`absolute inset-0 transition-opacity duration-[1400ms] ease-out ${i === idx ? "opacity-100" : "opacity-0"}`}
          >
            {i === 0 || i === idx || rest ? <SlideImage s={s} first={i === 0} active={i === idx} /> : null}
          </div>
        ))}
        {/* Saydam üst menünün arkası: logo ve menü her fotoğrafta okunsun */}
        <div className="absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-night/85 via-night/40 to-transparent" aria-hidden="true" />
      </div>
      {/* Geniş ekran okunabilirlik: altta ve solda koyu degrade; görselin üstü ve sağı açık kalır */}
      <div className="absolute inset-0 -z-10 hidden bg-gradient-to-r from-night/65 via-night/10 to-transparent md:block" aria-hidden="true" />
      <div
        className="absolute inset-x-0 bottom-0 -z-10 hidden h-1/2 bg-gradient-to-t from-night/95 via-night/45 to-transparent md:block"
        aria-hidden="true"
      />

      <div className="container-x relative hidden flex-col pb-10 pt-32 md:flex md:min-h-[100svh] md:justify-end">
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
