"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Görünür olunca 0'dan hedefe sayan rakam. Sunucu çıktısı ve JS'siz görünüm doğrudan hedef değerdir
 * (arama motoru ve ekran okuyucu gerçek rakamı okur); azaltılmış harekette animasyon yok.
 */
export function CountUp({ value, pad = 2, duration = 1400 }: { value: number; pad?: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState(value);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now();
        const tick = (t: number) => {
          const k = Math.min(1, (t - t0) / duration);
          setN(Math.round(value * (1 - Math.pow(1 - k, 3))));
          if (k < 1) raf = requestAnimationFrame(tick);
        };
        setN(0);
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, duration]);
  return (
    <span ref={ref} aria-label={String(value)}>
      {String(n).padStart(pad, "0")}
    </span>
  );
}
