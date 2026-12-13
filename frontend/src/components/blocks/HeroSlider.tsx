"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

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
  const cur = slides[idx];
  const next = slides[(idx + 1) % count];
  const place = [cur.neighbourhood, cur.district].filter(Boolean).join(", ");
  const status = cur.status ? STATUS[cur.status] : "";

  return (
    <section
      aria-roledescription="vitrin"
      aria-label="Konut projelerimiz"
      className="relative isolate overflow-hidden bg-night text-[#ede7dc]"
      // Fare üstündeyken DURMAZ: vitrin tam ekran olduğundan imleç hep üstünde, hiç ilerlemiyordu.
      // Yalnız klavye odağı içerideyken (okuma/gezinme) durur.
      onFocusCapture={(e) => setPaused(e.target.matches(":focus-visible"))}
      onBlurCapture={() => setPaused(false)}
    >
      {slides.map((s, i) => (
        <div
          key={s.id}
          aria-hidden={i !== idx}
          className={`absolute inset-0 -z-20 transition-opacity duration-[1400ms] ease-out ${i === idx ? "opacity-100" : "opacity-0"}`}
        >
          {i === 0 || i === idx || rest ? (
            <Image
              src={withBase(s.url)}
              alt=""
              fill
              priority={i === 0}
              fetchPriority={i === 0 ? "high" : "auto"}
              sizes="100vw"
              className={`object-cover ${i === idx ? "hero-kenburns" : ""}`}
            />
          ) : null}
        </div>
      ))}
      {/* Okunabilirlik: altta ve solda koyu degrade; görselin üstü ve sağı açık kalır */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-night/80 via-night/30 to-transparent" aria-hidden="true" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-3/5 bg-gradient-to-t from-night via-night/60 to-transparent" aria-hidden="true" />

      <div className="container-x flex min-h-[calc(100svh-5rem)] flex-col justify-end pb-10 pt-24 md:min-h-[46rem] md:pb-12">
        {eyebrow ? <p className="eyebrow mb-auto pt-4 text-[#cfc6b6]">{eyebrow}</p> : null}

        {/* Proje künyesi: kare değişince yeniden canlanır (key) */}
        <div key={cur.id} className="max-w-4xl" aria-live="polite">
          <p className="rise flex flex-wrap items-center gap-x-4 gap-y-2">
            {status ? (
              <span className="eyebrow border border-gilt/70 px-3 py-1.5 !text-[10px] text-gilt">{status}</span>
            ) : null}
            {place ? <span className="eyebrow !text-[10px] text-[#cfc6b6]">{place} · İstanbul</span> : null}
          </p>
          <p className="display rise rise-2 mt-6 text-[2.9rem] leading-[0.98] md:text-7xl xl:text-[6.25rem]">{cur.title}</p>
          {cur.facts?.length ? (
            <ul className="rise rise-3 mt-6 flex flex-wrap gap-x-8 gap-y-2 text-[15px] font-light text-[#cfc6b6]">
              {cur.facts.map((f) => (
                <li key={f} className="flex items-center gap-3">
                  <span className="h-px w-5 bg-gilt" aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="rise rise-4 mt-10 flex flex-wrap items-center gap-x-8 gap-y-5">
            <Link href={cur.path} className="btn btn-gilt">
              Projeyi incele <span aria-hidden="true">→</span>
            </Link>
            <Link href="/projeler/" className="link-line text-[#ede7dc]">
              Tüm projeler
            </Link>
          </div>
        </div>

        {count > 1 ? (
          <div className="mt-14 flex flex-col gap-5 border-t border-white/15 pt-5 md:mt-16 md:flex-row md:items-center md:justify-between">
            <ol className="flex flex-wrap gap-x-5 gap-y-3" aria-label="Vitrin projeleri">
              {slides.map((s, i) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => setIdx(i)}
                    aria-label={`${s.title} göster`}
                    aria-current={i === idx}
                    className={`group block text-left ${i === idx ? "text-[#ede7dc]" : "text-[#8f8778] hover:text-[#ede7dc]"}`}
                  >
                    <span className="relative block h-[2px] w-16 overflow-hidden bg-white/20 md:w-24">
                      <span
                        className={`absolute inset-y-0 left-0 bg-gilt ${i === idx ? (paused ? "w-full" : "hero-progress") : i < idx ? "w-full" : "w-0"}`}
                        style={{ animationDuration: `${INTERVAL}ms` }}
                      />
                    </span>
                    <span className="eyebrow mt-3 hidden max-w-24 truncate !text-[9px] lg:block">{s.title}</span>
                  </button>
                </li>
              ))}
            </ol>
            <div className="flex items-center gap-6">
              <p className="eyebrow hidden !text-[10px] text-[#a69d8e] sm:block" aria-hidden="true">
                Sıradaki · <span className="text-[#ede7dc]">{next.title}</span>
              </p>
              <p className="eyebrow !text-[10px] text-[#a69d8e]" aria-hidden="true">
                <span className="text-[#ede7dc]">{pad(idx + 1)}</span> / {pad(count)}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label="Önceki proje"
                  className="flex h-12 w-12 items-center justify-center border border-white/25 transition-colors hover:border-gilt hover:text-gilt"
                >
                  <span aria-hidden="true">←</span>
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label="Sonraki proje"
                  className="flex h-12 w-12 items-center justify-center border border-white/25 transition-colors hover:border-gilt hover:text-gilt"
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
