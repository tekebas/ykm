"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { useLang, useLocalize, useT } from "@/i18n/client";

export type KbCard = { slug: string; title: string; summary: string; category: string; categoryLabel: string; faqCount: number; text: string };

/** Türkçe duyarlı sadeleştirme: büyük/küçük harf ve şapka/nokta farkı aramayı etkilemez (ı=i, ş=s, ğ=g…). */
const fold = (s: string, lang = "tr") =>
  s
    .toLocaleLowerCase(lang)
    .replace(/ı/g, "i").replace(/ş/g, "s").replace(/ğ/g, "g").replace(/ç/g, "c").replace(/ö/g, "o").replace(/ü/g, "u")
    .replace(/[âîû]/g, (c) => ({ â: "a", î: "i", û: "u" })[c] ?? c)
    // Arapça: hareke ve tatvil yok sayılır, elif/ye/te-merbuta biçimleri birleşir
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[إأآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه");

/**
 * Aranabilir, filtrelenebilir bilgi bankası listesi. Arama tarayıcıda yapılır; URL'ye parametre
 * yazılmaz (indeks hijyeni). JS yokken tüm maddeler listelenir (sunucu çıktısı tam listedir).
 */
export function KbExplorer({ cards, categories }: { cards: KbCard[]; categories: { key: string; label: string }[] }) {
  const t = useT();
  const L = useLocalize();
  const lang = useLang();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const index = useMemo(() => cards.map((c) => ({ c, hay: fold(`${c.title} ${c.summary} ${c.text}`, lang) })), [cards, lang]);
  const terms = fold(q, lang).split(/\s+/).filter(Boolean);
  const shown = index.filter(({ c, hay }) => (!cat || c.category === cat) && terms.every((t) => hay.includes(t))).map(({ c }) => c);
  const counts = useMemo(() => Object.fromEntries(categories.map((k) => [k.key, cards.filter((c) => c.category === k.key).length])), [cards, categories]);
  const chip = (on: boolean) =>
    `min-h-11 whitespace-nowrap border px-4 text-base transition-colors ${on ? "border-gilt bg-gilt font-medium text-night" : "border-white/20 text-stone-700 hover:border-gilt hover:text-gilt"}`;

  return (
    <div>
      <div role="search" className="grid gap-4">
        <label className="block">
          <span className="sr-only">{t("Bilgi bankasında ara")}</span>
          <span className="flex items-center border border-white/25 bg-surface focus-within:border-gilt">
            <svg viewBox="0 0 24 24" className="ms-4 size-5 shrink-0 text-gilt" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("Ara: kiracı, kaç metrekare, ne kadar sürer, kira yardımı…")}
              className="w-full bg-transparent px-4 py-4 text-lg text-fg outline-none placeholder:text-stone-500"
              autoComplete="off"
              enterKeyHint="search"
            />
          </span>
        </label>
        <div className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0" role="group" aria-label={t("Konuya göre filtrele")}>
          <button type="button" onClick={() => setCat("")} aria-pressed={!cat} className={chip(!cat)}>
            {t("Tümü")} <span className="opacity-70">{cards.length}</span>
          </button>
          {categories
            .filter((k) => counts[k.key])
            .map((k) => (
              <button key={k.key} type="button" onClick={() => setCat(cat === k.key ? "" : k.key)} aria-pressed={cat === k.key} className={chip(cat === k.key)}>
                {k.label} <span className="opacity-70">{counts[k.key]}</span>
              </button>
            ))}
        </div>
      </div>

      <p role="status" className="mt-6 text-[15px] text-stone-500">
        {q || cat ? t("{n} madde bulundu", { n: shown.length }) : t("{n} madde", { n: shown.length })}
      </p>

      {shown.length ? (
        <ul className="mt-4 grid gap-3 md:grid-cols-2 md:gap-4">
          {shown.map((c) => (
            <li key={c.slug}>
              <Link href={L(`/kentsel-donusum/bilgi-bankasi/${c.slug}/`)} className="group flex h-full flex-col border border-white/15 bg-raised p-6 transition-colors hover:border-gilt md:p-7">
                <span className="eyebrow text-gilt">{c.categoryLabel}</span>
                <h2 className="display mt-3 text-[1.6rem] leading-tight text-fg md:text-[1.85rem]">{c.title}</h2>
                <span className="mt-3 line-clamp-4 text-[17px] leading-relaxed text-stone-600">{c.summary}</span>
                <span className="mt-auto flex items-center justify-between pt-5 text-base text-stone-500">
                  {c.faqCount ? <span>{t("{n} soru-cevap", { n: c.faqCount })}</span> : <span />}
                  <span className="font-medium text-gilt" aria-hidden="true">
                    {t("Oku")} <span className="dir-arrow inline-block transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1">→</span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-4 border border-white/15 bg-raised p-8 text-center">
          <p className="display text-2xl text-fg">{t("Aradığınızı bulamadık.")}</p>
          <p className="mt-2 text-[17px] text-stone-600">{t("Sorunuzu bize yazın, binanıza özel yanıtlayalım.")}</p>
          <Link href={L("/iletisim/")} className="btn btn-outline-light mt-5">
            {t("İletişime geç")}
          </Link>
        </div>
      )}
    </div>
  );
}
