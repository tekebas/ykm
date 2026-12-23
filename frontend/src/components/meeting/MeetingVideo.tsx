"use client";

import { useEffect, useRef, useState } from "react";

import { useT } from "@/i18n/client";

export type MeetingCue = { at: number; chapter: string; text: string };

/**
 * Döngülü film: görünür olunca SESSİZ oynar (tarayıcılar sesli otomatik oynatmayı engeller), ekrandan çıkınca durur;
 * dosya da ancak görünür olunca iner. Ses düğmesine ilk basışta film baştan, sesli başlar.
 * Konuşmalar altyazı olarak hep görünür. Azaltılmış hareket tercihinde kendiliğinden başlamaz.
 */
export function MeetingVideo({ src, poster, width, height, label, cues }: { src: string; poster: string; width: number; height: number; label: string; cues: MeetingCue[] }) {
  const t = useT();
  const ref = useRef<HTMLVideoElement>(null);
  const paused = useRef(false);
  const heard = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [active, setActive] = useState(0);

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

  function toggleSound() {
    const el = ref.current;
    if (!el) return;
    el.muted = !el.muted;
    setMuted(el.muted);
    if (el.muted) return;
    if (!heard.current) {
      heard.current = true;
      el.currentTime = 0; // konuşma baştan dinlensin
    }
    paused.current = false;
    el.play().catch(() => {});
  }

  function syncCue() {
    const now = ref.current?.currentTime ?? 0;
    setActive(Math.max(0, cues.filter((c) => c.at <= now).length - 1));
  }

  const cue = cues[active];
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
        onTimeUpdate={syncCue}
        onSeeked={syncCue}
        className="block h-auto w-full"
      />
      {/* Altyazı ve düğmeler görüntünün altında: salondaki katılımcıların üstünü kapatmasın. Yükseklik sabit, sayfa oynamasın. */}
      <div className="bg-night p-4 md:p-5">
        <div className="min-h-[8.5rem] sm:min-h-[7rem]">
          <p className="eyebrow !text-xs text-gilt">{cue.chapter}</p>
          <p className="mt-1.5 text-[17px] leading-snug text-fg">{cue.text}</p>
        </div>
        <div className="mt-3 flex items-center justify-between gap-3">
          <button type="button" onClick={toggleSound} className={`btn !min-h-12 !px-5 !py-2 ${muted ? "btn-gilt" : "btn-outline-light"}`}>
            <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" stroke="none" />
              {muted ? <path d="M15.5 9.5l5 5m0-5l-5 5" /> : <path d="M15 9a4.2 4.2 0 010 6M17.5 6.5a7.8 7.8 0 010 11" />}
            </svg>
            {muted ? t("Sesi aç") : t("Sesi kapat")}
          </button>
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? t("Videoyu durdur") : t("Videoyu oynat")}
            className="flex size-12 shrink-0 items-center justify-center border border-gilt text-gilt transition-colors hover:bg-gilt hover:text-night"
          >
            <svg viewBox="0 0 24 24" className="size-6" fill="currentColor" aria-hidden="true">
              {playing ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M8 5v14l11-7z" />}
            </svg>
          </button>
        </div>
      </div>
    </>
  );
}
