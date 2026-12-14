"use client";

import Image from "next/image";
import { useRef, useState } from "react";

import { withBase } from "@/lib/site";
import type { Image as Img } from "@/lib/types";

export type FloorPlan = {
  kind: "unit" | "floor" | "site";
  title: string;
  unit_type?: string;
  count?: number | null;
  net_area?: number | null;
  gross_area?: number | null;
  rooms?: { name: string; area: number }[];
  note?: string;
  image: (Img & { zoom?: Img | null }) | null;
};

const KIND: Record<FloorPlan["kind"], string> = { unit: "Daire planı", floor: "Kat planı", site: "Vaziyet planı" };
const m2 = (n: number) => `${n.toLocaleString("tr-TR", { maximumFractionDigits: 2 })} m²`;
const pad = (n: number) => String(n).padStart(2, "0");

function facts(p: FloorPlan): [string, string][] {
  const out: [string, string][] = [];
  if (p.unit_type) out.push(["Daire tipi", p.unit_type]);
  if (p.count) out.push([p.kind === "floor" ? "Katta" : "Adet", `${p.count} daire`]);
  if (p.net_area) out.push(["Net alan", m2(p.net_area)]);
  if (p.gross_area) out.push([p.kind === "floor" ? "Kat alanı" : "Brüt alan", m2(p.gross_area)]);
  return out;
}

/**
 * Proje sayfası "Kat planları": solda plan listesi (mobilde yatay şerit), sağda seçili plan, büyütme ve
 * mekân-alan tablosu. Tüm planların metni sunucu HTML'inde de var (seçili olmayanlar gizli); görseli yalnız
 * görünen plan indirir. Büyütme yerel <dialog>: Esc ile kapanır, iki kademeli yakınlaştırma + kaydırma.
 */
export function FloorPlans({ plans, title }: { plans: FloorPlan[]; title: string }) {
  const [active, setActive] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  // Yakınlaştırınca tıklanan nokta (ya da merkez) ekranın ortasına gelsin
  const zoomTo = (rx = 0.5, ry = 0.5) => {
    setZoomed(true);
    requestAnimationFrame(() => {
      const el = stage.current;
      if (!el) return;
      el.scrollLeft = rx * el.scrollWidth - el.clientWidth / 2;
      el.scrollTop = ry * el.scrollHeight - el.clientHeight / 2;
    });
  };
  const items = plans.filter((p) => p.image);
  if (!items.length) return null;
  const cur = items[active];

  const show = () => {
    setZoomed(false);
    setOpen(true);
    dialog.current?.showModal();
  };
  const go = (d: number) => {
    setActive((i) => (i + d + items.length) % items.length);
    setZoomed(false);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
      {/* Plan listesi */}
      <div role="tablist" aria-label="Planlar" aria-orientation="vertical" className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] lg:col-span-4 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0">
        {items.map((p, i) => {
          const on = i === active;
          return (
            <button
              key={`${p.title}-${i}`}
              type="button"
              role="tab"
              id={`plan-tab-${i}`}
              aria-selected={on}
              aria-controls={`plan-panel-${i}`}
              onClick={() => {
                setActive(i);
                setZoomed(false);
              }}
              className={`group min-w-[15.5rem] shrink-0 border p-5 text-left transition-colors duration-300 lg:min-w-0 ${
                on ? "border-night bg-night text-[#ede7dc]" : "border-ink/15 bg-paper hover:border-brand"
              }`}
            >
              <span className={`eyebrow flex items-center justify-between gap-3 !text-[10px] ${on ? "text-gilt" : "text-brand"}`}>
                {KIND[p.kind]}
                <span className={on ? "text-[#a69d8e]" : "text-stone-400"}>{pad(i + 1)}</span>
              </span>
              <span className="display mt-3 block text-[1.45rem] leading-tight">{p.title}</span>
              {p.unit_type || p.net_area ? (
                <span className={`mt-3 flex items-baseline gap-3 text-[13px] ${on ? "text-[#cfc6b6]" : "text-stone-500"}`}>
                  {p.unit_type ? <span className={`phone text-lg ${on ? "text-[#ede7dc]" : "text-ink"}`}>{p.unit_type}</span> : null}
                  {p.net_area ? <span>net {m2(p.net_area)}</span> : null}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Seçili plan */}
      <div className="lg:col-span-8">
        {items.map((p, i) => (
          <div key={`${p.title}-${i}`} role="tabpanel" id={`plan-panel-${i}`} aria-labelledby={`plan-tab-${i}`} hidden={i !== active}>
            <figure className="relative bg-white">
              <button
                type="button"
                onClick={show}
                className="group relative block w-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                aria-label={`${p.title} planını büyüt`}
              >
                <span className="relative block" style={{ aspectRatio: `${p.image!.width} / ${p.image!.height}` }}>
                  <Image
                    src={withBase(p.image!.url)}
                    alt={`${title} — ${p.title} (${KIND[p.kind].toLocaleLowerCase("tr")})`}
                    fill
                    sizes="(min-width: 1024px) 60vw, 100vw"
                    className="object-contain"
                  />
                </span>
                <span className="eyebrow absolute bottom-4 right-4 flex items-center gap-2 bg-night/85 px-4 py-3 !text-[10px] text-[#ede7dc] transition-colors group-hover:bg-brand">
                  <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
                    <path d="M1 5V1h4M13 9v4H9M9 1h4v4M5 13H1V9" />
                  </svg>
                  Büyüt
                </span>
              </button>
            </figure>

            {facts(p).length ? (
              <dl className="mt-6 grid grid-cols-2 border-t hairline sm:grid-cols-4">
                {facts(p).map(([k, v]) => (
                  <div key={k} className="border-b hairline py-4 pr-4 sm:border-b-0">
                    <dt className="eyebrow !text-[10px] text-stone-500">{k}</dt>
                    <dd className="phone mt-1.5 text-xl text-ink md:text-2xl">{v}</dd>
                  </div>
                ))}
              </dl>
            ) : null}

            {p.rooms?.length ? (
              <table className="mt-6 w-full text-[15px]">
                <caption className="eyebrow pb-3 text-left !text-[10px] text-stone-500">Mekânlar ve alanları</caption>
                <tbody className="grid gap-x-10 sm:grid-cols-2">
                  {p.rooms.map((r, k) => (
                    <tr key={`${r.name}-${k}`} className="flex items-baseline gap-3 border-b hairline py-2 text-[14px] md:py-2.5 md:text-[15px]">
                      <th scope="row" className="font-light text-stone-600">
                        {r.name}
                      </th>
                      <td aria-hidden="true" className="flex-1 border-b border-dotted border-stone-300" />
                      <td className="phone text-right text-ink">{m2(r.area)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null}

            {p.note ? <p className="mt-5 text-[15px] font-light leading-relaxed text-stone-600">{p.note}</p> : null}
          </div>
        ))}
        {items.length > 1 ? (
          <div className="mt-6 flex items-center justify-between gap-4 lg:hidden">
            <button type="button" onClick={() => go(-1)} className="eyebrow border border-ink/20 px-4 py-3 !text-[10px]">
              ← Önceki
            </button>
            <span className="eyebrow !text-[10px] text-stone-500">
              {pad(active + 1)} / {pad(items.length)}
            </span>
            <button type="button" onClick={() => go(1)} className="eyebrow border border-ink/20 px-4 py-3 !text-[10px]">
              Sonraki →
            </button>
          </div>
        ) : null}
      </div>

      {/* Büyütülmüş plan */}
      <dialog
        ref={dialog}
        onClose={() => setOpen(false)}
        aria-label={`${cur.title} planı`}
        className="m-0 h-[100dvh] max-h-none w-screen max-w-none bg-night p-0 text-[#ede7dc] backdrop:bg-night/90"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4 md:px-8">
            <p className="min-w-0">
              <span className="eyebrow block !text-[10px] text-gilt">{KIND[cur.kind]}</span>
              <span className="display mt-1 block truncate text-xl md:text-2xl">{cur.title}</span>
            </p>
            <div className="flex shrink-0 items-center gap-2">
              {items.length > 1 ? (
                <>
                  <button type="button" onClick={() => go(-1)} aria-label="Önceki plan" className="h-11 w-11 border border-white/20 hover:border-gilt">
                    ←
                  </button>
                  <button type="button" onClick={() => go(1)} aria-label="Sonraki plan" className="h-11 w-11 border border-white/20 hover:border-gilt">
                    →
                  </button>
                </>
              ) : null}
              <button
                type="button"
                onClick={() => (zoomed ? setZoomed(false) : zoomTo())}
                className="eyebrow h-11 border border-white/20 px-4 !text-[10px] hover:border-gilt"
                aria-pressed={zoomed}
              >
                {zoomed ? "Sığdır" : "Yakınlaştır"}
              </button>
              <button type="button" onClick={() => dialog.current?.close()} aria-label="Kapat" className="h-11 w-11 bg-[#ede7dc] text-night hover:bg-gilt">
                ✕
              </button>
            </div>
          </div>
          <div ref={stage} className={`relative flex-1 bg-white ${zoomed ? "overflow-auto" : "overflow-hidden"}`}>
            {open && cur.image ? (
              // eslint-disable-next-line @next/next/no-img-element -- büyütmede yüksek çözünürlüklü özgün kopya, optimize edilmeden
              <img
                src={withBase((cur.image.zoom ?? cur.image).url)}
                alt={`${title} — ${cur.title}`}
                onClick={(e) => {
                  if (zoomed) return setZoomed(false);
                  const r = e.currentTarget.getBoundingClientRect();
                  zoomTo((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
                }}
                className={
                  zoomed
                    ? "max-w-none cursor-zoom-out"
                    : "absolute inset-0 m-auto h-full w-full cursor-zoom-in object-contain p-3 md:p-8"
                }
                style={zoomed ? { width: `min(${(cur.image.zoom ?? cur.image).width}px, 250%)` } : undefined}
              />
            ) : null}
          </div>
        </div>
      </dialog>
    </div>
  );
}
