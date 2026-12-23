"use client";

import { useEffect, useRef, useState } from "react";

import { useT } from "@/i18n/client";

/**
 * Sessiz, döngülü film: görünür olunca oynar, ekrandan çıkınca durur (dosya da ancak o zaman iner).
 * Azaltılmış hareket tercihinde kendiliğinden başlamaz. Ziyaretçi durdurduysa yeniden başlatılmaz.
 */
export function MeetingVideo({ src, poster, width, height, label }: { src: string; poster: string; width: number; height: number; label: string }) {
  const t = useT();
  const ref = useRef<HTMLVideoElement>(null);
  const paused = useRef(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    paused.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) el.pause();
        else if (!paused.current) el.play().catch(() => {}); // tarayıcı izin vermezse kapak ve düğme kalır
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  function toggle() {
    const el = ref.current;
    if (!el) return;
    paused.current = !el.paused;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  }

  return (
    <>
      <video
        ref={ref}
        src={src}
        poster={poster}
        width={width}
        height={height}
        muted
        loop
        playsInline
        preload="none"
        aria-label={label}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="block h-auto w-full"
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? t("Videoyu durdur") : t("Videoyu oynat")}
        className="absolute bottom-4 end-4 flex size-14 items-center justify-center border border-gilt bg-night/80 text-gilt transition-colors hover:bg-gilt hover:text-night"
      >
        <svg viewBox="0 0 24 24" className="size-6" fill="currentColor" aria-hidden="true">
          {playing ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M8 5v14l11-7z" />}
        </svg>
      </button>
    </>
  );
}
