"use client";

import Image from "next/image";
import { useRef, useState } from "react";

import { useIntlLocale, useLang, useT } from "@/i18n/client";
import type { TFunction } from "@/i18n/translate";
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
const fmtM2 = (n: number, intl: string) => `${n.toLocaleString(intl, { maximumFractionDigits: 2 })} m²`;
const pad = (n: number) => String(n).padStart(2, "0");
/** "4+1 dubleks" gibi panelden gelen daire tipinde yalnız "dubleks" sözcüğü çevrilir. */
const unitType = (v: string, t: TFunction) => v.replace(/dubleks/gi, () => t("dubleks"));

function facts(p: FloorPlan, t: TFunction, m2: (n: number) => string): [string, string][] {
  const out: [string, string][] = [];
  if (p.unit_type) out.push([t("Daire tipi"), unitType(p.unit_type, t)]);
  if (p.count) out.push([p.kind === "floor" ? t("Katta") : t("Adet"), t("{n} daire", { n: p.count })]);
  if (p.net_area) out.push([t("Net alan"), m2(p.net_area)]);
  if (p.gross_area) out.push([p.kind === "floor" ? t("Kat alanı") : t("Brüt alan"), m2(p.gross_area)]);
  return out;
}

/**
 * Proje sayfası "Kat planları": solda plan listesi (mobilde yatay şerit), sağda seçili plan, büyütme ve
 * mekân-alan tablosu. Tüm planların metni sunucu HTML'inde de var (seçili olmayanlar gizli); görseli yalnız
 * görünen plan indirir. Büyütme yerel <dialog>: Esc ile kapanır, iki kademeli yakınlaştırma + kaydırma.
 */
export function FloorPlans({ plans, title }: { plans: FloorPlan[]; title: string }) {
  const t = useT();
  const lang = useLang();
  const intl = useIntlLocale();
  const m2 = (n: number) => fmtM2(n, intl);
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
      <div role="tablist" aria-label={t("Planlar")} aria-orientation="vertical" className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] lg:col-span-4 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0">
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
              className={`group min-w-[15.5rem] shrink-0 border p-5 text-start transition-colors duration-300 lg:min-w-0 ${
                on ? "border-night bg-night text-fg" : "border-fg/15 bg-ground hover:border-accent"
              }`}
            >
              <span className={`eyebrow flex items-center justify-between gap-3 !text-xs ${on ? "text-gilt" : "text-accent"}`}>
                {t(KIND[p.kind])}
                <span className={on ? "text-stone-500" : "text-stone-400"}>{pad(i + 1)}</span>
              </span>
              <span className="display mt-3 block text-[1.45rem] leading-tight">{p.title}</span>
              {p.unit_type || p.net_area ? (
                <span className={`mt-3 flex items-baseline gap-3 text-[15px] ${on ? "text-stone-700" : "text-stone-500"}`}>
                  {p.unit_type ? <span className={`phone text-lg ${on ? "text-fg" : "text-fg"}`}>{unitType(p.unit_type, t)}</span> : null}
                  {p.net_area ? <span>{t("net {area}", { area: m2(p.net_area) })}</span> : null}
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
            <figure className="relative bg-surface">
              <button
                type="button"
                onClick={show}
                className="group relative block w-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                aria-label={t("{title} planını büyüt", { title: p.title })}
              >
                <span className="relative block" style={{ aspectRatio: `${p.image!.width} / ${p.image!.height}` }}>
                  <Image
                    src={withBase(p.image!.url)}
                    alt={`${title} — ${p.title} (${t(KIND[p.kind]).toLocaleLowerCase(lang)})`}
                    fill
                    sizes="(min-width: 1024px) 60vw, 100vw"
                    className="object-contain"
                  />
                </span>
                <span className="eyebrow absolute bottom-4 end-4 flex items-center gap-2 bg-night/85 px-4 py-3 !text-xs text-fg transition-colors group-hover:bg-accent">
                  <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
                    <path d="M1 5V1h4M13 9v4H9M9 1h4v4M5 13H1V9" />
                  </svg>
                  {t("Büyüt")}
                </span>
              </button>
            </figure>

            {facts(p, t, m2).length ? (
              <dl className="mt-6 grid grid-cols-2 border-t hairline sm:grid-cols-4">
                {facts(p, t, m2).map(([k, v]) => (
                  <div key={k} className="border-b hairline py-4 pe-4 sm:border-b-0">
                    <dt className="eyebrow !text-xs text-stone-500">{k}</dt>
                    <dd className="phone mt-1.5 text-xl text-fg md:text-2xl">{v}</dd>
                  </div>
                ))}
              </dl>
            ) : null}

            {p.rooms?.length ? (
              <table className="mt-6 w-full text-[17px]">
                <caption className="eyebrow pb-3 text-start !text-xs text-stone-500">{t("Mekânlar ve alanları")}</caption>
                <tbody className="grid gap-x-10 sm:grid-cols-2">
                  {p.rooms.map((r, k) => (
                    <tr key={`${r.name}-${k}`} className="flex items-baseline gap-3 border-b hairline py-2 text-base md:py-2.5 md:text-[17px]">
                      <th scope="row" className="text-stone-600">
                        {r.name}
                      </th>
                      <td aria-hidden="true" className="flex-1 border-b border-dotted border-stone-300" />
                      <td className="phone text-end text-fg">{m2(r.area)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null}

            {p.note ? <p className="mt-5 text-[17px] leading-relaxed text-stone-600">{p.note}</p> : null}
          </div>
        ))}
        {items.length > 1 ? (
          <div className="mt-6 flex items-center justify-between gap-4 lg:hidden">
            <button type="button" onClick={() => go(-1)} className="eyebrow border border-fg/20 px-4 py-3 !text-xs">
              <span className="dir-arrow inline-block">←</span> {t("Önceki")}
            </button>
            <span className="eyebrow !text-xs text-stone-500">
              {pad(active + 1)} / {pad(items.length)}
            </span>
            <button type="button" onClick={() => go(1)} className="eyebrow border border-fg/20 px-4 py-3 !text-xs">
              {t("Sonraki")} <span className="dir-arrow inline-block">→</span>
            </button>
          </div>
        ) : null}
      </div>

      {/* Büyütülmüş plan */}
      <dialog
        ref={dialog}
        onClose={() => setOpen(false)}
        aria-label={t("{title} planı", { title: cur.title })}
        className="m-0 h-[100dvh] max-h-none w-screen max-w-none bg-night p-0 text-fg backdrop:bg-night/90"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4 md:px-8">
            <p className="min-w-0">
              <span className="eyebrow block !text-xs text-gilt">{t(KIND[cur.kind])}</span>
              <span className="display mt-1 block truncate text-xl md:text-2xl">{cur.title}</span>
            </p>
            <div className="flex shrink-0 items-center gap-2">
              {items.length > 1 ? (
                <>
                  <button type="button" onClick={() => go(-1)} aria-label={t("Önceki plan")} className="h-11 w-11 border border-white/20 hover:border-gilt">
                    <span className="dir-arrow inline-block">←</span>
                  </button>
                  <button type="button" onClick={() => go(1)} aria-label={t("Sonraki plan")} className="h-11 w-11 border border-white/20 hover:border-gilt">
                    <span className="dir-arrow inline-block">→</span>
                  </button>
                </>
              ) : null}
              <button
                type="button"
                onClick={() => (zoomed ? setZoomed(false) : zoomTo())}
                className="eyebrow h-11 border border-white/20 px-4 !text-xs hover:border-gilt"
                aria-pressed={zoomed}
              >
                {zoomed ? t("Sığdır") : t("Yakınlaştır")}
              </button>
              <button type="button" onClick={() => dialog.current?.close()} aria-label={t("Kapat")} className="h-11 w-11 bg-fg text-night hover:bg-gilt">
                ✕
              </button>
            </div>
          </div>
          <div ref={stage} className={`relative flex-1 bg-surface ${zoomed ? "overflow-auto" : "overflow-hidden"}`}>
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
