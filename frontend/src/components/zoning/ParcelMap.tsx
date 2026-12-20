"use client";

import "leaflet/dist/leaflet.css";

import { useEffect, useRef } from "react";

import { useT } from "@/i18n/client";

type LatLng = [number, number];

/**
 * Parsel sınırını OpenStreetMap üzerinde çizer. Leaflet yalnız sonuç geldiğinde yüklenir (ilk açılışı ağırlaştırmaz).
 * Mobilde tek parmakla sayfa kaydırılabilsin diye harita sürükleme kapalı; yakınlaştırma düğmeleri açık.
 */
export function ParcelMap({ polygon, label }: { polygon: LatLng[][]; label: string }) {
  const t = useT();
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!el.current || !polygon.length) return;
    let disposed = false;
    let map: import("leaflet").Map | undefined;
    void import("leaflet").then((L) => {
      if (disposed || !el.current) return;
      const css = getComputedStyle(document.documentElement);
      const gold = css.getPropertyValue("--gold-400").trim() || "currentColor";
      const navy = css.getPropertyValue("--navy-600").trim() || "currentColor";
      const touch = window.matchMedia("(pointer: coarse)").matches;
      map = L.map(el.current, { scrollWheelZoom: false, dragging: !touch, attributionControl: true, zoomSnap: 0.5 });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      const shape = L.polygon(polygon, { color: navy, weight: 3, fillColor: gold, fillOpacity: 0.55 }).addTo(map);
      shape.bindTooltip(label, { direction: "center", className: "parcel-tip" });
      map.fitBounds(shape.getBounds(), { padding: [40, 40], maxZoom: 19 });
    });
    return () => {
      disposed = true;
      map?.remove();
    };
  }, [polygon, label]);

  return <div ref={el} role="img" aria-label={t("{label} sınırları haritada", { label })} className="parcel-map h-[320px] w-full md:h-[440px]" />;
}
