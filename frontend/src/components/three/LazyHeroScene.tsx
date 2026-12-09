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
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function LazyHeroScene({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !canUse3D()) return; // fallback: kapsayıcıdaki statik görsel kalır
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          // Ana iş parçacığı boşaldığında başlat: LCP/INP'yi etkilemesin
          const start = () => setShow(true);
          if ("requestIdleCallback" in window) window.requestIdleCallback(start, { timeout: 2000 });
          else setTimeout(start, 300);
          io.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={className} aria-hidden="true">
      {show ? <HeroScene /> : null}
    </div>
  );
}
