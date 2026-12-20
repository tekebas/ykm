"use client";

import Image from "next/image";
import { useRef, useState } from "react";

import { useLang, useT } from "@/i18n/client";
import { withBase } from "@/lib/site";

export type GalleryItem = { url: string; width: number; height: number; alt: string; caption?: string };

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Mozaik deseni 5'li gruplar: 1 büyük (2x2) + 4 küçük. Son grupta küçükler eksikse boşluk kalmasın diye
 * sondakiler genişler (masaüstü 4 sütun, mobil 2 sütun).
 */
function smallSpan(i: number, count: number) {
  const k = Math.min(4, count - (i - (i % 5)) - 1); // bu gruptaki küçük görsel sayısı
  const pos = (i % 5) - 1; // gruptaki sırası (0..k-1)
  const mobileWide = k % 2 === 1 && pos === k - 1 ? "col-span-2" : "";
  if (k === 4) return mobileWide;
  if (k === 3) return pos === 2 ? `${mobileWide} md:col-span-2` : mobileWide;
  if (k === 2) return "md:col-span-2";
  return `${mobileWide} md:col-span-2 md:row-span-2`; // k === 1
}

/**
 * Proje galerisi: mozaik ızgara + tam ekran görüntüleyici.
 * Görüntüleyici yerel <dialog>: odak hapsi, Esc ile kapanma ve arka plan kilidi tarayıcıdan gelir.
 * Ok tuşları / kaydırma ile gezinme. Görseller sunucu HTML'inde de var (JS'siz ve tarayıcı botları için).
 */
export function ProjectGallery({ items, title }: { items: GalleryItem[]; title: string }) {
  const t = useT();
  const rtl = useLang() === "ar";
  const dialog = useRef<HTMLDialogElement>(null);
  const [idx, setIdx] = useState(0);
  const [shown, setShown] = useState(false); // büyük görsel yalnız görüntüleyici açıkken indirilir
  const touchX = useRef<number | null>(null);
  const opener = useRef<HTMLElement | null>(null);

  const open = (i: number, el: HTMLElement) => {
    opener.current = el;
    setIdx(i);
    setShown(true);
    dialog.current?.showModal();
  };
  const count = items.length;
  const go = (d: number) => setIdx((i) => (i + d + count) % count);

  if (!items.length) return null;
  const cur = items[idx];

  return (
    <>
      <ul className="grid auto-rows-[38vw] grid-cols-2 gap-3 md:auto-rows-[min(17vw,15rem)] md:grid-cols-4 md:gap-5">
        {items.map((g, i) => {
          const big = i % 5 === 0;
          return (
            <li key={g.url} className={big ? `col-span-2 row-span-2 ${i === count - 1 ? "md:col-span-4" : ""}` : smallSpan(i, count)}>
              <figure className="h-full">
                <button
                  type="button"
                  onClick={(e) => open(i, e.currentTarget)}
                  className="group relative block h-full w-full overflow-hidden bg-stone-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  aria-label={t("{name} — büyüt ({n}/{count})", { name: g.alt || title, n: i + 1, count })}
                >
                  <Image
                    src={withBase(g.url)}
                    alt={g.alt || t("{title} — görsel {n}", { title, n: i + 1 })}
                    fill
                    sizes={big ? "(min-width: 768px) 50vw, 100vw" : "(min-width: 768px) 25vw, 50vw"}
                    className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
                  />
                  <span
                    className="absolute bottom-3 end-3 flex h-10 w-10 items-center justify-center bg-night/70 text-fg opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
                    aria-hidden="true"
                  >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.2">
                      <path d="M1 5V1h4M13 9v4H9M9 1h4v4M5 13H1V9" />
                    </svg>
                  </span>
                  {g.caption ? (
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night/80 to-transparent px-4 pb-3 pt-8 text-start text-sm text-fg">
                      {g.caption}
                    </span>
                  ) : null}
                </button>
              </figure>
            </li>
          );
        })}
      </ul>

      <dialog
        ref={dialog}
        aria-label={t("{title} galerisi", { title })}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-night/97 p-0 text-fg backdrop:bg-night/80"
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
        onKeyDown={(e) => {
          // Sağdan sola düzende "sonraki" soldadır
          if (e.key === "ArrowRight") go(rtl ? -1 : 1);
          if (e.key === "ArrowLeft") go(rtl ? 1 : -1);
        }}
        onClose={() => {
          setShown(false);
          opener.current?.focus();
        }}
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 50) go((dx < 0) !== rtl ? 1 : -1);
          touchX.current = null;
        }}
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between px-5 py-4 md:px-10 md:py-6">
            <p className="eyebrow !text-xs text-stone-500">
              <span className="text-gilt" aria-live="polite">
                {pad(idx + 1)}
              </span>{" "}
              / {pad(items.length)} · {title}
            </p>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className="flex h-11 w-11 items-center justify-center border border-white/20 transition-colors hover:border-gilt hover:text-gilt"
              aria-label={t("Galeriyi kapat")}
              autoFocus
            >
              <svg width="14" height="14" viewBox="0 0 14 14" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
                <path d="M1 1l12 12M13 1L1 13" />
              </svg>
            </button>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 md:px-24">
            {/* Büyük görsel: CMS rendition'ı (en çok 1600px) olduğu gibi; yalnız açıkken yüklenir */}
            {shown ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
              key={cur.url}
              src={withBase(cur.url)}
              alt={cur.alt || t("{title} — görsel {n}", { title, n: idx + 1 })}
              width={cur.width}
              height={cur.height}
              className="max-h-full w-auto max-w-full object-contain"
              />
            ) : null}
            {items.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label={t("Önceki görsel")}
                  className="absolute start-2 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center border border-white/20 bg-night/50 transition-colors hover:border-gilt hover:text-gilt md:start-8"
                >
                  <span className="dir-arrow" aria-hidden="true">←</span>
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label={t("Sonraki görsel")}
                  className="absolute end-2 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center border border-white/20 bg-night/50 transition-colors hover:border-gilt hover:text-gilt md:end-8"
                >
                  <span className="dir-arrow" aria-hidden="true">→</span>
                </button>
              </>
            ) : null}
          </div>
          <div className="px-5 py-4 text-center md:py-6">
            {cur.caption ? <p className="text-[15px] text-stone-600">{cur.caption}</p> : null}
            {items.length > 1 ? (
              <ul className="mt-3 flex justify-center gap-2" aria-hidden="true">
                {items.map((g, i) => (
                  <li key={g.url}>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => setIdx(i)}
                      className={`block h-[3px] w-8 transition-colors ${i === idx ? "bg-gilt" : "bg-white/20 hover:bg-white/40"}`}
                    />
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      </dialog>
    </>
  );
}
