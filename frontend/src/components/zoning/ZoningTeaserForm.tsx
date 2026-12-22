"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { useT } from "@/i18n/client";
import { latinDigits } from "@/lib/phone";

import { writeZoningHandoff } from "./handoff";

type Option = { name: string; slug: string };

const fieldCls = "mt-2 block w-full border border-white/25 bg-surface px-4 py-3.5 text-lg text-fg outline-none focus:border-gilt";

/** Ana sayfadaki kısa imar sorgusu: değerleri oturumda bırakıp sorgu sayfasına geçer, sorgu orada çalışır. */
export function ZoningTeaserForm({ districts, path }: { districts: Option[]; path: string }) {
  const t = useT();
  const router = useRouter();
  const [district, setDistrict] = useState("");
  const [block, setBlock] = useState("");
  const [parcel, setParcel] = useState("");
  const [error, setError] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!district || !/^\d{1,6}$/.test(block) || !/^\d{1,6}$/.test(parcel)) {
      setError(t("İlçe seçin; ada ve parsel numaralarını rakamla yazın."));
      return;
    }
    writeZoningHandoff({ district, block, parcel });
    router.push(path);
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_auto] lg:items-end">
      <label className="block text-base font-medium text-fg sm:col-span-2 lg:col-span-1">
        {t("İlçe")}
        <select value={district} onChange={(e) => setDistrict(e.target.value)} className={fieldCls}>
          <option value="">{t("Seçin")}</option>
          {districts.map((d) => (
            <option key={d.slug} value={d.slug}>{d.name}</option>
          ))}
        </select>
      </label>
      <label className="block text-base font-medium text-fg">
        {t("Ada")}
        <input inputMode="numeric" value={block} onChange={(e) => setBlock(latinDigits(e.target.value).replace(/\D/g, ""))} className={fieldCls} placeholder={t("ör. {n}", { n: 185 })} maxLength={6} />
      </label>
      <label className="block text-base font-medium text-fg">
        {t("Parsel")}
        <input inputMode="numeric" value={parcel} onChange={(e) => setParcel(latinDigits(e.target.value).replace(/\D/g, ""))} className={fieldCls} placeholder={t("ör. {n}", { n: 21 })} maxLength={6} />
      </label>
      <button type="submit" className="btn btn-gilt justify-center sm:col-span-2 lg:col-span-1">
        {t("İmar durumunu sorgula")}
      </button>
      {error ? <p role="alert" className="text-base text-red-300 sm:col-span-2 lg:col-span-4">{error}</p> : null}
    </form>
  );
}
