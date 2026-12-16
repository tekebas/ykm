"use client";

import { useEffect, useState, type ReactNode } from "react";

/** Sayfa `offset` px kaydırılana kadar alt öğelere `group-data-[hidden]/reveal:` ile gizleme uygulatır. */
export function RevealOnScroll({ children, offset = 240 }: { children: ReactNode; offset?: number }) {
  const [hidden, setHidden] = useState(true);
  useEffect(() => {
    const on = () => setHidden(window.scrollY < offset);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [offset]);
  return (
    <div className="group/reveal" data-hidden={hidden ? "" : undefined}>
      {children}
    </div>
  );
}
