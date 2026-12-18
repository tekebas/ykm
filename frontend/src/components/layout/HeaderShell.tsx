"use client";

import { useEffect, useState, type ReactNode } from "react";

/** Üst menü kabuğu: sayfa kaydırılınca `data-scrolled` alır (fotoğraflı açılışın üstünde saydam → lacivert). */
export function HeaderShell({ children }: { children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header data-scrolled={scrolled ? "" : undefined} className="site-header sticky top-0 z-40 border-b border-white/10 text-fg">
      {children}
    </header>
  );
}
