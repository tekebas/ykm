"use client";

import { useEffect, useRef, useState } from "react";

import type { HeroFilm as Film } from "@/lib/hero-films";
import { withBase } from "@/lib/site";

/**
 * Vitrin karesinin filmi: kapak fotoğrafının üstünde durur, gerçekten oynamaya başlayınca yumuşakça belirir.
 * Kare etkinleşince baştan oynar, bitince son karede bekler; ekrandan çıkınca ya da `paused` iken durur.
 * Oynatılamazsa `onFail` çağrılır ve kapak fotoğrafı kalır.
 */
export function HeroFilm({ film, active, paused, onFail }: { film: Film; active: boolean; paused: boolean; onFail: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [src] = useState(() => withBase(window.matchMedia("(min-width: 768px)").matches ? film.src : film.srcMobile));
  const [shown, setShown] = useState(false);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Kare her etkinleştiğinde film baştan başlar
  useEffect(() => {
    if (active && ref.current) ref.current.currentTime = 0;
  }, [active]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!active || paused || !inView) {
      el.pause();
      return;
    }
    if (el.ended) return;
    el.play().catch((e: DOMException) => {
      // AbortError: kare değişti, oynatma bilerek kesildi
      if (e.name !== "AbortError") onFail();
    });
  }, [active, paused, inView, onFail]);

  return (
    <video
      ref={ref}
      src={src}
      muted
      playsInline
      preload="auto"
      disablePictureInPicture
      aria-hidden="true"
      tabIndex={-1}
      onPlaying={() => setShown(true)}
      onError={onFail}
      className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ease-out ${shown ? "opacity-100" : "opacity-0"}`}
    />
  );
}
