"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { withBase } from "@/lib/site";
import type { ZoningInfo, ZoningResult } from "@/lib/zoning/types";

import { readZoningHandoff } from "./handoff";

// Leaflet yalnız sonuç geldiğinde, tarayıcıda yüklenir
const ParcelMap = dynamic(() => import("./ParcelMap").then((m) => m.ParcelMap), {
  ssr: false,
  loading: () => <div className="h-[320px] w-full bg-night md:h-[440px]" />,
});

type Option = { name: string; slug: string };

const fieldCls = "mt-2 block w-full border border-white/25 bg-surface px-4 py-3.5 text-lg text-fg outline-none focus:border-gilt disabled:opacity-50";

const n = (v: number, digits = 2) => v.toLocaleString("tr-TR", { maximumFractionDigits: digits });
const m2 = (v: number) => `${n(v, 0)} m²`;

/** Sonuç satırları: değeri olmayan satır gösterilmez. */
function rowsOf(info: ZoningInfo): [string, string][] {
  const s = info.setbacksM;
  const setbacks = [
    s.front ? `ön ${n(s.front)} m` : null,
    s.side ? `yan ${n(s.side)} m` : null,
    s.rear ? `arka ${n(s.rear)} m` : null,
  ].filter(Boolean);
  const rows: [string, string | null][] = [
    ["Tapu mahallesi", info.tapuNeighbourhood],
    ["Parsel alanı", info.plotAreaM2 ? m2(info.plotAreaM2) : null],
    ["Kullanım (uygulama planı)", info.landUse],
    ["Emsal (KAKS)", info.far ? n(info.far) : null],
    ["TAKS", info.coverage ? n(info.coverage) : null],
    ["Kat adedi", info.maxFloors ? String(info.maxFloors) : null],
    ["Bina yüksekliği", info.maxHeightM ? `${n(info.maxHeightM)} m` : null],
    ["İnşaat nizamı", info.buildingOrder],
    ["Bahçe mesafeleri", setbacks.length ? setbacks.join(", ") : null],
    ["Plan", [info.planName, info.planDate].filter(Boolean).join(" · ") || null],
    ["Nazım plan kararı", info.masterPlanUse],
    ["Brüt yoğunluk", info.densityPerHa ? `${n(info.densityPerHa, 0)} kişi/ha` : null],
  ];
  return rows.filter((r): r is [string, string] => Boolean(r[1]));
}

/** Emsal ve TAKS'tan kaba alan hesabı (emsal dışı alanlar, terk ve çekmeler hariç). */
function estimates(info: ZoningInfo): [string, string][] {
  const a = info.plotAreaM2;
  if (!a) return [];
  const out: [string, string][] = [];
  if (info.far) out.push(["Emsale esas inşaat alanı (yaklaşık)", m2(a * info.far)]);
  if (info.coverage) out.push(["Taban oturumu (yaklaşık)", m2(a * info.coverage)]);
  return out;
}

/**
 * Ada / parsel imar durumu sorgulama (yalnız İstanbul). Sorgu `/api/imar/` üzerinden backend'e gider.
 * Sonuç: önce parsel sınırları çizili harita, altında imar bilgileri. Aynı ada/parsel birden çok tapu
 * mahallesinde çıkarsa ziyaretçi mahalleyi seçer. Ana sayfadaki kısa formdan gelen sorgu otomatik çalışır.
 */
export function ZoningLookup({ districts }: { districts: Option[] }) {
  const [district, setDistrict] = useState("");
  const [block, setBlock] = useState("");
  const [parcel, setParcel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ZoningResult | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const run = async (q: { district: string; block: string; parcel: string; tapuMahalle?: string }) => {
    setError("");
    setResult(null);
    if (!q.district || !/^\d{1,6}$/.test(q.block) || !/^\d{1,6}$/.test(q.parcel)) {
      setError("İlçe seçin; ada ve parsel numaralarını rakamla yazın.");
      return;
    }
    setBusy(true);
    resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    try {
      const res = await fetch(withBase("/api/imar/"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(q),
      });
      if (!res.ok) throw new Error();
      setResult((await res.json()) as ZoningResult);
    } catch {
      setError("Sorgu şu anda yapılamadı. Lütfen daha sonra tekrar deneyin.");
    } finally {
      setBusy(false);
    }
  };

  // Ana sayfadaki kısa formdan ya da ilçe rehberinden (?ilce=) gelen değerler
  useEffect(() => {
    const h = readZoningHandoff();
    const ilce = new URLSearchParams(window.location.search).get("ilce");
    const d = h?.district || ilce || "";
    if (!d || !districts.some((x) => x.slug === d)) return;
    queueMicrotask(() => {
      setDistrict(d);
      if (h) {
        setBlock(h.block);
        setParcel(h.parcel);
        void run({ district: d, block: h.block, parcel: h.parcel });
      }
    });
    // Yalnız ilk açılışta
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    void run({ district, block, parcel });
  };

  const q = result?.query;
  const quoteHref = (() => {
    if (!q) return "/teklif-al/";
    const p = new URLSearchParams({ ilce: q.district, ada: q.block, parsel: q.parcel });
    const info = result?.status === "ok" ? result.info : null;
    if (info?.neighbourhood) p.set("mahalle", info.neighbourhood);
    const tapu = info?.tapuNeighbourhood || q.tapuMahalle;
    if (tapu) p.set("tapu", tapu);
    return `/teklif-al/?${p.toString()}`;
  })();
  const est = result?.status === "ok" ? estimates(result.info) : [];
  const districtName = (slug: string) => districts.find((d) => d.slug === slug)?.name ?? "";

  return (
    <div className="grid gap-8 lg:gap-10">
      <form onSubmit={submit} noValidate className="grid gap-5 border border-white/15 bg-raised p-5 sm:grid-cols-2 md:p-7 lg:grid-cols-[1fr_1.3fr_1fr_1fr_auto] lg:items-end">
        <label className="block text-base font-medium text-fg">
          İl
          <input value="İstanbul" disabled className={fieldCls} />
        </label>
        <label className="block text-base font-medium text-fg">
          İlçe
          <select value={district} onChange={(e) => setDistrict(e.target.value)} className={fieldCls} required>
            <option value="">Seçin</option>
            {districts.map((d) => (
              <option key={d.slug} value={d.slug}>{d.name}</option>
            ))}
          </select>
        </label>
        <label className="block text-base font-medium text-fg">
          Ada
          <input inputMode="numeric" value={block} onChange={(e) => setBlock(e.target.value.replace(/\D/g, ""))} className={fieldCls} placeholder="ör. 185" maxLength={6} />
        </label>
        <label className="block text-base font-medium text-fg">
          Parsel
          <input inputMode="numeric" value={parcel} onChange={(e) => setParcel(e.target.value.replace(/\D/g, ""))} className={fieldCls} placeholder="ör. 21" maxLength={6} />
        </label>
        <button type="submit" disabled={busy} className="btn btn-gilt justify-center sm:col-span-2 lg:col-span-1">
          {busy ? "Sorgulanıyor…" : "Sorgula"}
        </button>
        {error ? <p role="alert" className="text-base text-red-300 sm:col-span-2 lg:col-span-5">{error}</p> : null}
        <p className="text-[15px] leading-relaxed text-stone-600 sm:col-span-2 lg:col-span-5">
          Ada ve parsel numarası tapu senedinizde yazar. Sorgu birkaç saniye sürebilir; sorguladığınız bilgiler kaydedilmez.
        </p>
      </form>

      <div ref={resultRef} aria-live="polite" aria-busy={busy} className="scroll-mt-28">
        {busy ? (
          <div className="border border-white/15 bg-raised p-6 md:p-8">
            <p className="text-lg leading-relaxed text-stone-600">İBB ve ilçe belediyesinden bilgiler alınıyor…</p>
          </div>
        ) : !result ? null : result.status === "ok" ? (
          <article className="border border-white/15 bg-raised">
            <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 p-6 md:p-8">
              <div>
                <p className="eyebrow text-gilt">{districtName(result.query.district)}</p>
                <h2 className="display mt-2 text-3xl leading-tight text-fg md:text-4xl">
                  {result.query.block} ada {result.query.parcel} parsel
                </h2>
              </div>
              {result.info.plotAreaM2 ? <p className="display text-3xl text-gilt md:text-4xl">{m2(result.info.plotAreaM2)}</p> : null}
            </header>
            {result.info.polygon.length ? (
              <ParcelMap polygon={result.info.polygon} label={`${result.query.block}/${result.query.parcel}`} />
            ) : null}
            <div className="grid gap-8 p-6 md:p-8 lg:grid-cols-[1.4fr_1fr] lg:gap-12">
              <dl className="grid content-start gap-x-10 divide-y divide-white/10 md:grid-cols-2 md:divide-y-0">
                {rowsOf(result.info).map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between gap-4 py-3 md:border-b md:border-white/10">
                    <dt className="basis-1/2 text-[17px] text-stone-600">{k}</dt>
                    <dd className="basis-1/2 text-right text-lg text-fg">{v}</dd>
                  </div>
                ))}
              </dl>
              <div>
                {est.length ? (
                  <dl className="border border-gilt/40 p-5">
                    {est.map(([k, v]) => (
                      <div key={k} className="flex items-baseline justify-between gap-4 py-1.5">
                        <dt className="text-[17px] text-stone-600">{k}</dt>
                        <dd className="text-right text-xl font-medium text-gilt">{v}</dd>
                      </div>
                    ))}
                    <p className="mt-2 text-[14px] leading-relaxed text-stone-600">
                      Parsel alanı × emsal / TAKS. Yola terk, çekme mesafeleri ve emsal dışı alanlar hesaba katılmamıştır; kesin
                      değildir.
                    </p>
                  </dl>
                ) : null}
                {result.info.notes.map((note) => (
                  <p key={note} className="mt-4 text-[15px] leading-relaxed text-stone-600">{note}</p>
                ))}
                <p className="mt-4 text-[15px] leading-relaxed text-stone-600">
                  Kaynak: {result.info.source.name}. Bilgi amaçlıdır; resmî imar durumu belgesi ilçe belediyesinden alınır.
                </p>
                <Link href={quoteHref} className="btn btn-gilt mt-6">
                  Bu parsel için ücretsiz ön analiz iste <span aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
          </article>
        ) : result.status === "multiple" ? (
          <div className="border border-white/15 bg-raised p-6 md:p-8">
            <p className="display text-2xl leading-snug text-fg">
              {result.query.block} ada {result.query.parcel} parsel bu ilçede birden çok tapu mahallesinde var.
            </p>
            <p className="mt-3 text-[17px] leading-relaxed text-stone-600">Tapunuzda yazan mahalleyi seçin:</p>
            <div className="mt-4 flex flex-wrap gap-3">
              {result.options.map((o) => (
                <button key={o} type="button" onClick={() => void run({ ...result.query, tapuMahalle: o })} className="btn btn-outline-light">
                  {o}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="border border-white/15 bg-raised p-6 md:p-8">
            <p className="display text-2xl leading-snug text-fg">
              {result.status === "not_found" ? "Bu ada ve parsel için kayıt bulunamadı." : "İmar bilgisi şu anda alınamadı."}
            </p>
            <p className="mt-3 max-w-3xl text-[17px] leading-relaxed text-stone-600">
              {result.status === "not_found"
                ? "İlçeyi ve numaraları tapunuzla karşılaştırın; parsel yakın zamanda ifraz veya tevhit gördüyse kayıt farklı olabilir."
                : result.message}{" "}
              {result.query.block} ada {result.query.parcel} parsel için imar durumunu sizin adınıza çıkarıp ücretsiz ön analizle
              birlikte iletelim.
            </p>
            <Link href={quoteHref} className="btn btn-gilt mt-5">
              Ücretsiz ön analiz iste <span aria-hidden="true">→</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
