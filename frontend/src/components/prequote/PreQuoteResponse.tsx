"use client";

import { useEffect, useState } from "react";

import { withBase } from "@/lib/site";

import type { PreQuoteData } from "./types";

type Props = { accessKey: string; initial: PreQuoteData };

/** Görüntülenme kaydı + müşteri yanıtı (olumlu: görüşme planlayalım / olumsuz). */
export function PreQuoteResponse({ accessKey, initial }: Props) {
  const [data, setData] = useState(initial);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"yes" | "no" | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(withBase(`/api/on-teklif/${accessKey}/viewed/`), { method: "POST", keepalive: true }).catch(() => {});
  }, [accessKey]);

  async function send(accepted: boolean) {
    setBusy(accepted ? "yes" : "no");
    setError("");
    try {
      const res = await fetch(withBase(`/api/on-teklif/${accessKey}/respond/`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accepted, note }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail ?? "Yanıt kaydedilemedi.");
      setData(json as PreQuoteData);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Yanıt kaydedilemedi.");
    } finally {
      setBusy(null);
    }
  }

  if (data.status === "accepted" || data.status === "rejected") {
    return (
      <div role="status" className="border-t-2 border-brand bg-white p-8">
        <p className="eyebrow text-brand">Yanıtınız alındı</p>
        <p className="display mt-4 text-3xl">
          {data.status === "accepted" ? "Teşekkürler, ekibimiz sizi arayacak." : "Teşekkürler, geri bildiriminizi aldık."}
        </p>
        <p className="mt-3 text-[15px] font-light text-stone-600">
          {data.status === "accepted"
            ? "Saha incelemesi ve kesin teklif için randevu planlamak üzere en kısa sürede iletişime geçeceğiz."
            : "Fikriniz değişirse veya teklifin güncellenmesini isterseniz bize her zaman ulaşabilirsiniz."}
        </p>
      </div>
    );
  }
  if (!data.can_respond) {
    return (
      <div className="border-t-2 border-stone-300 bg-white p-8">
        <p className="eyebrow text-stone-600">{data.status_label}</p>
        <p className="mt-3 text-[15px] font-light text-stone-600">
          Bu ön teklifin geçerlilik süresi doldu. Güncel teklif için bizimle iletişime geçin.
        </p>
      </div>
    );
  }
  return (
    <div className="border-t-2 border-brand bg-white p-8">
      <h2 className="display text-3xl">Ne düşünüyorsunuz?</h2>
      <p className="mt-3 text-[15px] font-light text-stone-600">
        Olumlu yanıt bağlayıcı değildir; saha incelemesi ve kesin teklif için görüşme planlamamızı sağlar.
      </p>
      <label className="mt-6 block">
        <span className="eyebrow block !text-[10px] text-stone-600">Notunuz (opsiyonel)</span>
        <textarea
          className="mt-2 w-full border border-stone-300 bg-paper px-4 py-3 text-[15px] focus:border-brand focus:outline-none"
          rows={3}
          maxLength={1000}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Ör. uygun olduğunuz gün/saat, sorularınız"
        />
      </label>
      {error ? <p className="mt-3 text-sm text-red-700" role="alert">{error}</p> : null}
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" className="btn btn-ink" disabled={busy !== null} onClick={() => send(true)}>
          {busy === "yes" ? "Gönderiliyor…" : "Uygun, görüşme planlayalım"}
        </button>
        <button type="button" className="btn btn-outline" disabled={busy !== null} onClick={() => send(false)}>
          {busy === "no" ? "Gönderiliyor…" : "Uygun değil"}
        </button>
      </div>
    </div>
  );
}
