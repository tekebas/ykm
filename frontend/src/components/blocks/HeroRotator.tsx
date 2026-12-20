"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import { useT } from "@/i18n/client";
import { withBase } from "@/lib/site";

type Slide = { id: number; title: string; path: string; district: string | null; url: string };

const pad = (n: number) => String(n).padStart(2, "0");
const INTERVAL = 6500;

/**
 * İç sayfa vitrini (ör. Kentsel Dönüşüm): mesaj solda, arkada proje kapakları döner. Ana sayfa HeroSlider kullanır.
 * Eski ana sayfa vitrini: gerçek proje kapakları tam ekran, yumuşak geçişle döner (rakip sitelerdeki açılış).
 * İlk kare sunucuda render edilir (LCP, JS'siz de görünür). Fare üstündeyken ve azaltılmış harekette durur.
 * Sağ altta o anki proje adı + bağlantı, sayaç ve önceki/sonraki düğmeleri.
 */
export function HeroRotator({ slides, children }: { slides: Slide[]; children: React.ReactNode }) {
  const t = useT();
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

  return (
    <section
      aria-roledescription="vitrin"
      aria-label={t("Projelerimiz")}
      className="relative isolate overflow-hidden bg-night text-fg"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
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
      <div className="absolute inset-0 -z-10 bg-gradient-to-r rtl:bg-gradient-to-l from-night/85 via-night/40 to-transparent" aria-hidden="true" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-gradient-to-t from-night/85 to-transparent" aria-hidden="true" />

      <div className="container-x flex min-h-[calc(100svh-5rem)] flex-col justify-end pb-24 pt-24 md:min-h-[46rem] md:pb-28">
        {children}

        <div className="mt-16 flex flex-col gap-6 border-t border-white/15 pt-6 md:mt-20 md:flex-row md:items-end md:justify-between">
          <Link href={cur.path} className="group block" aria-live="polite">
            <span className="eyebrow text-gilt">{t("Proje {n}", { n: pad(idx + 1) })}</span>
            <span className="display mt-2 block text-3xl leading-tight transition-colors group-hover:text-gilt md:text-4xl">
              {cur.title} <span aria-hidden="true" className="dir-arrow text-2xl">→</span>
            </span>
            {cur.district ? <span className="eyebrow mt-2 block !text-xs text-stone-500">{t(cur.district)}, {t("İstanbul")}</span> : null}
          </Link>
          {count > 1 ? (
            <div className="flex items-center gap-6">
              <ol className="flex gap-2" aria-label={t("Vitrin projeleri")}>
                {slides.map((s, i) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => setIdx(i)}
                      aria-label={t("{title} göster", { title: s.title })}
                      aria-current={i === idx}
                      className="block py-3"
                    >
                      <span className="relative block h-[2px] w-12 overflow-hidden bg-white/20">
                        <span
                          className={`absolute inset-y-0 start-0 bg-gilt ${i === idx ? (paused ? "w-full" : "hero-progress") : i < idx ? "w-full" : "w-0"}`}
                          style={{ animationDuration: `${INTERVAL}ms` }}
                        />
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
              <p className="eyebrow !text-xs text-stone-500" aria-hidden="true">
                <span className="text-fg">{pad(idx + 1)}</span> / {pad(count)}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label={t("Önceki proje")}
                  className="flex h-12 w-12 items-center justify-center border border-white/25 transition-colors hover:border-gilt hover:text-gilt"
                >
                  <span className="dir-arrow" aria-hidden="true">←</span>
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label={t("Sonraki proje")}
                  className="flex h-12 w-12 items-center justify-center border border-white/25 transition-colors hover:border-gilt hover:text-gilt"
                >
                  <span className="dir-arrow" aria-hidden="true">→</span>
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
