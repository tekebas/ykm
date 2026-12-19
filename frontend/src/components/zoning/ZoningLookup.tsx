"use client";

import Link from "next/link";
import { useState } from "react";

import { withBase } from "@/lib/site";
import type { ZoningInfo, ZoningResult } from "@/lib/zoning/types";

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
 * Ada / parsel imar durumu sorgulama formu (yalnız İstanbul). Sorgu `/api/imar/` üzerinden backend'e gider;
 * aynı ada/parsel birden çok tapu mahallesinde çıkarsa ziyaretçi mahalleyi seçer.
 */
export function ZoningLookup({ districts }: { districts: Option[] }) {
  const [district, setDistrict] = useState("");
  const [block, setBlock] = useState("");
  const [parcel, setParcel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ZoningResult | null>(null);

  const run = async (tapuMahalle?: string) => {
    setError("");
    setResult(null);
    if (!district || !/^\d{1,6}$/.test(block) || !/^\d{1,6}$/.test(parcel)) {
      setError("İlçe seçin; ada ve parsel numaralarını rakamla yazın.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(withBase("/api/imar/"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ district, block, parcel, tapuMahalle }),
      });
      if (!res.ok) throw new Error();
      setResult((await res.json()) as ZoningResult);
    } catch {
      setError("Sorgu şu anda yapılamadı. Lütfen daha sonra tekrar deneyin.");
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    void run();
  };

  const q = result?.query;
  const quoteHref = q ? `/teklif-al/?ilce=${q.district}&ada=${q.block}&parsel=${q.parcel}` : "/teklif-al/";
  const est = result?.status === "ok" ? estimates(result.info) : [];

  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
      <form onSubmit={submit} noValidate className="grid content-start gap-5 sm:grid-cols-2">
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
        {error ? <p role="alert" className="text-base text-red-300 sm:col-span-2">{error}</p> : null}
        <button type="submit" disabled={busy} className="btn btn-gilt justify-center sm:col-span-2">
          {busy ? "Sorgulanıyor…" : "İmar durumunu sorgula"}
        </button>
        <p className="text-[15px] leading-relaxed text-stone-600 sm:col-span-2">
          Ada ve parsel numarası tapu senedinizde yazar. Sorgu birkaç saniye sürebilir; sorguladığınız bilgiler kaydedilmez.
        </p>
      </form>

      <div aria-live="polite" aria-busy={busy} className="border border-white/15 bg-raised p-6 md:p-8">
        <p className="eyebrow text-gilt">Sonuç</p>
        {busy ? (
          <p className="mt-4 text-lg leading-relaxed text-stone-600">İBB ve ilçe belediyesinden bilgiler alınıyor…</p>
        ) : !result ? (
          <p className="mt-4 text-lg leading-relaxed text-stone-600">
            İlçe, ada ve parsel numarasını girin; parselin alanı, imar planındaki kullanımı, emsal ve kat bilgisi burada görünür.
          </p>
        ) : result.status === "ok" ? (
          <>
            <p className="display mt-4 text-2xl leading-snug text-fg">
              {result.query.block} ada {result.query.parcel} parsel
              {result.info.neighbourhood ? <span className="text-stone-600"> · {result.info.neighbourhood}</span> : null}
            </p>
            <dl className="mt-4 divide-y divide-white/10">
              {rowsOf(result.info).map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="shrink-0 text-[17px] text-stone-600">{k}</dt>
                  <dd className="text-right text-lg text-fg">{v}</dd>
                </div>
              ))}
            </dl>
            {est.length ? (
              <dl className="mt-5 border border-gilt/40 p-4">
                {est.map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between gap-4 py-1.5">
                    <dt className="text-[17px] text-stone-600">{k}</dt>
                    <dd className="text-right text-lg font-medium text-gilt">{v}</dd>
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
          </>
        ) : result.status === "multiple" ? (
          <>
            <p className="display mt-4 text-2xl leading-snug text-fg">
              {result.query.block} ada {result.query.parcel} parsel bu ilçede birden çok tapu mahallesinde var.
            </p>
            <p className="mt-3 text-[17px] leading-relaxed text-stone-600">Tapunuzda yazan mahalleyi seçin:</p>
            <div className="mt-4 flex flex-wrap gap-3">
              {result.options.map((o) => (
                <button key={o} type="button" onClick={() => void run(o)} className="btn btn-outline-light">
                  {o}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <p className="display mt-4 text-2xl leading-snug text-fg">
              {result.status === "not_found" ? "Bu ada ve parsel için kayıt bulunamadı." : "İmar bilgisi şu anda alınamadı."}
            </p>
            <p className="mt-3 text-[17px] leading-relaxed text-stone-600">
              {result.status === "not_found"
                ? "İlçeyi ve numaraları tapunuzla karşılaştırın; parsel yakın zamanda ifraz veya tevhit gördüyse kayıt farklı olabilir."
                : result.message}{" "}
              {result.query.block} ada {result.query.parcel} parsel için imar durumunu sizin adınıza çıkarıp ücretsiz ön analizle
              birlikte iletelim.
            </p>
            <Link href={quoteHref} className="btn btn-gilt mt-5">
              Ücretsiz ön analiz iste <span aria-hidden="true">→</span>
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
