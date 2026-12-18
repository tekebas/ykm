"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { withBase } from "@/lib/site";
import type { ZoningResult } from "@/lib/zoning/types";

type Option = { name: string; slug: string };

const fieldCls = "mt-2 block w-full border border-white/25 bg-surface px-4 py-3.5 text-lg text-fg outline-none focus:border-gilt disabled:opacity-50";

/**
 * Ada / parsel imar durumu sorgulama formu (yalnız İstanbul). Arayüz hazır; veri seti bağlanana kadar
 * servis "hazırlanıyor" yanıtı verir ve form ziyaretçiyi ön analize yönlendirir (lib/zoning).
 */
export function ZoningLookup({ districts }: { districts: Option[] }) {
  const [district, setDistrict] = useState("");
  const [neighbourhoods, setNeighbourhoods] = useState<Option[]>([]);
  const [neighbourhood, setNeighbourhood] = useState("");
  const [block, setBlock] = useState("");
  const [parcel, setParcel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ZoningResult | null>(null);

  // Mahalleler ilçe değişince yüklenir (durum sıfırlama onChange'te; effect yalnız ağ isteği yapar)
  useEffect(() => {
    if (!district) return;
    const ctrl = new AbortController();
    fetch(withBase(`/api/locations/${district}/`), { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : []))
      .then((items: Option[]) => setNeighbourhoods(items))
      .catch(() => {});
    return () => ctrl.abort();
  }, [district]);
  const pickDistrict = (slug: string) => {
    setDistrict(slug);
    setNeighbourhoods([]);
    setNeighbourhood("");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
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
        body: JSON.stringify({ district, neighbourhood: neighbourhood || undefined, block, parcel }),
      });
      if (!res.ok) throw new Error();
      setResult((await res.json()) as ZoningResult);
    } catch {
      setError("Sorgu şu anda yapılamadı. Lütfen daha sonra tekrar deneyin.");
    } finally {
      setBusy(false);
    }
  };

  const rows =
    result?.status === "ok"
      ? ([
          ["Emsal (KAKS)", result.info.far?.toLocaleString("tr-TR")],
          ["TAKS", result.info.coverage?.toLocaleString("tr-TR")],
          ["Kat adedi", result.info.maxFloors],
          ["Yükseklik", result.info.maxHeightM ? `${result.info.maxHeightM} m` : null],
          ["Kullanım", result.info.landUse],
          ["Parsel alanı", result.info.plotAreaM2 ? `${result.info.plotAreaM2.toLocaleString("tr-TR")} m²` : null],
          ["Plan", [result.info.planName, result.info.planDate].filter(Boolean).join(" · ") || null],
        ].filter(([, v]) => v !== null && v !== undefined && v !== "") as [string, string | number][])
      : [];

  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
      <form onSubmit={submit} noValidate className="grid gap-5 sm:grid-cols-2">
        <label className="block text-base font-medium text-fg sm:col-span-2">
          İl
          <input value="İstanbul" disabled className={fieldCls} />
        </label>
        <label className="block text-base font-medium text-fg">
          İlçe
          <select value={district} onChange={(e) => pickDistrict(e.target.value)} className={fieldCls} required>
            <option value="">Seçin</option>
            {districts.map((d) => (
              <option key={d.slug} value={d.slug}>{d.name}</option>
            ))}
          </select>
        </label>
        <label className="block text-base font-medium text-fg">
          Mahalle
          <select value={neighbourhood} onChange={(e) => setNeighbourhood(e.target.value)} className={fieldCls} disabled={!neighbourhoods.length}>
            <option value="">{neighbourhoods.length ? "Seçin (isteğe bağlı)" : "Önce ilçe seçin"}</option>
            {neighbourhoods.map((n) => (
              <option key={n.slug} value={n.slug}>{n.name}</option>
            ))}
          </select>
        </label>
        <label className="block text-base font-medium text-fg">
          Ada
          <input inputMode="numeric" value={block} onChange={(e) => setBlock(e.target.value.replace(/\D/g, ""))} className={fieldCls} placeholder="ör. 2794" maxLength={6} />
        </label>
        <label className="block text-base font-medium text-fg">
          Parsel
          <input inputMode="numeric" value={parcel} onChange={(e) => setParcel(e.target.value.replace(/\D/g, ""))} className={fieldCls} placeholder="ör. 12" maxLength={6} />
        </label>
        {error ? <p role="alert" className="text-base text-red-300 sm:col-span-2">{error}</p> : null}
        <button type="submit" disabled={busy} className="btn btn-gilt justify-center sm:col-span-2">
          {busy ? "Sorgulanıyor…" : "İmar durumunu sorgula"}
        </button>
      </form>

      <div aria-live="polite" className="border border-white/15 bg-raised p-6 md:p-8">
        <p className="eyebrow text-gilt">Sonuç</p>
        {!result ? (
          <p className="mt-4 text-lg leading-relaxed text-stone-600">
            Ada ve parsel numaranızı tapu senedinizde bulabilirsiniz. Sorguladığınız bilgiler kaydedilmez.
          </p>
        ) : result.status === "ok" ? (
          <>
            <dl className="mt-4 divide-y divide-white/10">
              {rows.map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="text-[17px] text-stone-600">{k}</dt>
                  <dd className="phone text-right text-lg text-fg">{v}</dd>
                </div>
              ))}
            </dl>
            {result.info.notes.map((n) => (
              <p key={n} className="mt-3 text-[15px] text-stone-500">{n}</p>
            ))}
            <p className="mt-4 text-[15px] text-stone-500">
              Kaynak: {result.info.source.name}
              {result.info.source.date ? ` (${result.info.source.date})` : ""}. Bilgi amaçlıdır; resmî imar durumu belgesi
              ilçe belediyesinden alınır.
            </p>
          </>
        ) : (
          <>
            <p className="display mt-4 text-2xl leading-snug text-fg">
              {result.status === "not_found" ? "Bu ada ve parsel için kayıt bulunamadı." : "İmar durumu sorgulama hazırlanıyor."}
            </p>
            <p className="mt-3 text-[17px] leading-relaxed text-stone-600">
              {result.query.block} ada {result.query.parcel} parsel için imar durumunu sizin adınıza çıkarıp ücretsiz ön analizle
              birlikte iletelim.
            </p>
            <Link href={`/teklif-al/?ilce=${result.query.district}`} className="btn btn-gilt mt-5">
              Ücretsiz ön analiz iste <span aria-hidden="true">→</span>
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
