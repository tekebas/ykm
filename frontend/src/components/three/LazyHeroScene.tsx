"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

// three.js paketi yalnız bu bileşen görünür olduğunda ve uygun cihazda indirilir.
const HeroScene = dynamic(() => import("./HeroScene"), { ssr: false, loading: () => null });

function canUse3D(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (window.matchMedia("(max-width: 767px)").matches) return false; // mobilde statik görsel yeterli
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (nav.connection?.saveData) return false;
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 4) return false;
  if (navigator.hardwareConcurrency !== undefined && navigator.hardwareConcurrency < 4) return false;
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * `children` sunucuda render edilen statik görseldir (fallback). 3D sahne hazır olunca üstünde
 * belirir; WebGL yoksa, mobil/azaltılmış hareket/veri tasarrufu modundaysa veya bağlam düşerse
 * statik görsel kalır. Sahne ekrandan çıkınca çizim durur.
 */
export function LazyHeroScene({ children, className = "" }: { children?: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !canUse3D()) return;
    let started = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting);
        if (entry.isIntersecting && !started) {
          started = true;
          // Ana iş parçacığı boşaldığında başlat: LCP/INP'yi etkilemesin
          const start = () => setMounted(true);
          if ("requestIdleCallback" in window) window.requestIdleCallback(start, { timeout: 2500 });
          else setTimeout(start, 400);
        }
      },
      { rootMargin: "200px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const show3d = mounted && !failed;
  const fade = "absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none";
  return (
    <div ref={ref} className={`relative ${className}`}>
      <div className={`${fade} ${show3d && ready ? "opacity-0" : "opacity-100"}`}>{children}</div>
      {show3d ? (
        <div className={`${fade} ${ready ? "opacity-100" : "opacity-0"}`} aria-hidden="true">
          <HeroScene active={visible} onReady={() => setReady(true)} onFail={() => setFailed(true)} />
        </div>
      ) : null}
    </div>
  );
}
