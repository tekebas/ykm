"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { useIntlLocale, useLang, useLocalize, useT } from "@/i18n/client";
import type { TFunction } from "@/i18n/translate";
import { withBase } from "@/lib/site";
import type { LegalVersions } from "@/lib/types";
import type { ZoningContact, ZoningInfo, ZoningResult } from "@/lib/zoning/types";

import { Turnstile, TURNSTILE_SITE_KEY, type TurnstileHandle } from "@/components/wizard/Turnstile";

import { readZoningHandoff, writeContactHandoff } from "./handoff";

// Leaflet yalnız sonuç geldiğinde, tarayıcıda yüklenir
const ParcelMap = dynamic(() => import("./ParcelMap").then((m) => m.ParcelMap), {
  ssr: false,
  loading: () => <div className="h-[320px] w-full bg-night md:h-[440px]" />,
});

type Option = { name: string; slug: string };
type Contact = Omit<ZoningContact, "kvkkNoticeHash">;
type Errors = Partial<Record<"district" | "block" | "firstName" | "lastName" | "phone" | "email" | "kvkkNoticeAck" | "form", string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Arayüzde ön denetim (asıl doğrulama sunucuda). */
function check(d: string, b: string, p: string, c: Contact, t: TFunction): Errors {
  const e: Errors = {};
  if (!d) e.district = t("İlçe seçin.");
  if (!/^\d{1,6}$/.test(b) || !/^\d{1,6}$/.test(p)) e.block = t("Ada ve parsel numaralarını rakamla yazın.");
  if (c.firstName.trim().length < 2) e.firstName = t("Adınızı yazın.");
  if (c.lastName.trim().length < 2) e.lastName = t("Soyadınızı yazın.");
  const digits = c.phone.replace(/\D/g, "").replace(/^90/, "").replace(/^0/, "");
  if (!/^[2-5]\d{9}$/.test(digits)) e.phone = t("Geçerli bir telefon numarası yazın (ör. 0532 123 45 67).");
  if (!EMAIL.test(c.email.trim())) e.email = t("Geçerli bir e-posta adresi yazın.");
  if (!c.kvkkNoticeAck) e.kvkkNoticeAck = t("Sorgu için aydınlatma metnini onaylayın.");
  return e;
}

const fieldCls = "mt-2 block w-full border border-white/25 bg-surface px-4 py-3.5 text-lg text-fg outline-none focus:border-gilt disabled:opacity-50";

function Err({ msg }: { msg?: string }) {
  const t = useT();
  // Sunucudan gelen (Türkçe) doğrulama iletileri de sözlükte varsa çevrilir
  return msg ? <span role="alert" className="mt-1.5 block text-[15px] font-normal text-red-300">{t(msg)}</span> : null;
}

type Fmt = { n: (v: number, digits?: number) => string; m2: (v: number) => string };
const fmt = (intl: string): Fmt => {
  const n = (v: number, digits = 2) => v.toLocaleString(intl, { maximumFractionDigits: digits });
  return { n, m2: (v: number) => `${n(v, 0)} m²` };
};

/** Sonuç satırları: değeri olmayan satır gösterilmez. Değerler belediye kayıtlarından olduğu gibi (Türkçe) gelir. */
function rowsOf(info: ZoningInfo, t: TFunction, { n, m2 }: Fmt): [string, string][] {
  const s = info.setbacksM;
  const setbacks = [
    s.front ? t("ön {n} m", { n: n(s.front) }) : null,
    s.side ? t("yan {n} m", { n: n(s.side) }) : null,
    s.rear ? t("arka {n} m", { n: n(s.rear) }) : null,
  ].filter(Boolean);
  const rows: [string, string | null][] = [
    [t("Tapu mahallesi"), info.tapuNeighbourhood],
    [t("Parsel alanı"), info.plotAreaM2 ? m2(info.plotAreaM2) : null],
    [t("Kullanım (uygulama planı)"), info.landUse],
    [t("Emsal (KAKS)"), info.far ? n(info.far) : null],
    ["TAKS", info.coverage ? n(info.coverage) : null],
    [t("Kat adedi"), info.maxFloors ? String(info.maxFloors) : null],
    [t("Bina yüksekliği"), info.maxHeightM ? `${n(info.maxHeightM)} m` : null],
    [t("İnşaat nizamı"), info.buildingOrder],
    [t("Bahçe mesafeleri"), setbacks.length ? setbacks.join(", ") : null],
    [t("Plan"), [info.planName, info.planDate].filter(Boolean).join(" · ") || null],
    [t("Nazım plan kararı"), info.masterPlanUse],
    [t("Brüt yoğunluk"), info.densityPerHa ? t("{n} kişi/ha", { n: n(info.densityPerHa, 0) }) : null],
  ];
  return rows.filter((r): r is [string, string] => Boolean(r[1]));
}

/** Emsal ve TAKS'tan kaba alan hesabı (emsal dışı alanlar, terk ve çekmeler hariç). */
function estimates(info: ZoningInfo, t: TFunction, { m2 }: Fmt): [string, string][] {
  const a = info.plotAreaM2;
  if (!a) return [];
  const out: [string, string][] = [];
  if (info.far) out.push([t("Emsale esas inşaat alanı (yaklaşık)"), m2(a * info.far)]);
  if (info.coverage) out.push([t("Taban oturumu (yaklaşık)"), m2(a * info.coverage)]);
  return out;
}

/**
 * Ada / parsel imar durumu sorgulama (yalnız İstanbul). Sorgu `/api/imar/` üzerinden backend'e gider.
 * Sonuç: önce parsel sınırları çizili harita, altında imar bilgileri. Aynı ada/parsel birden çok tapu
 * mahallesinde çıkarsa ziyaretçi mahalleyi seçer. Her sorguda ad, soyad, telefon, e-posta ve KVKK onayı zorunlu;
 * ana sayfadaki kısa formdan gelen ilçe/ada/parsel doldurulur, sorgu iletişim bilgisi yazılınca çalışır.
 */
export function ZoningLookup({ districts, legal: initialLegal }: { districts: Option[]; legal: LegalVersions }) {
  const t = useT();
  const L = useLocalize();
  const lang = useLang();
  const f = fmt(useIntlLocale());
  const { m2 } = f;
  const [district, setDistrict] = useState("");
  const [block, setBlock] = useState("");
  const [parcel, setParcel] = useState("");
  const [contact, setContact] = useState<Contact>({ firstName: "", lastName: "", phone: "", email: "", kvkkNoticeAck: false, website: "" });
  const [legal, setLegal] = useState<LegalVersions>(initialLegal);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [result, setResult] = useState<ZoningResult | null>(null);
  const [turnstileReset, setTurnstileReset] = useState(0);
  const turnstileRef = useRef<TurnstileHandle | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const firstFieldRef = useRef<HTMLInputElement>(null);
  const setC = <K extends keyof Contact>(k: K, v: Contact[K]) => setContact((c) => ({ ...c, [k]: v }));

  const run = async (q: { district: string; block: string; parcel: string; tapuMahalle?: string }) => {
    setResult(null);
    const e = check(q.district, q.block, q.parcel, contact, t);
    if (!legal.aydinlatma) e.form = t("Sorgu şu anda yapılamıyor. Lütfen daha sonra tekrar deneyin.");
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    // Belirteç henüz yoksa (ilk doğrulama sürüyor ya da önceki sorguda kullanıldı) gelmesini bekle
    const turnstileToken = TURNSTILE_SITE_KEY ? await turnstileRef.current?.getToken() : null;
    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setErrors({ form: t("Güvenlik doğrulaması tamamlanamadı. Aşağıdaki güvenlik kutusu göründüyse işaretleyin, görünmediyse sayfayı yenileyip tekrar deneyin.") });
      setBusy(false);
      return;
    }
    resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    try {
      const res = await fetch(withBase("/api/imar/"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...q,
          contact: { ...contact, kvkkNoticeHash: legal.aydinlatma!.content_hash },
          turnstileToken: turnstileToken ?? undefined,
        }),
      });
      // Belirteç tek kullanımlık: her sorgudan sonra yenilenir
      setTurnstileReset((n) => n + 1);
      if (!res.ok) throw new Error();
      const data = (await res.json()) as ZoningResult;
      if (data.status === "invalid") {
        setErrors(data.errors as Errors);
        return;
      }
      if (data.status === "legal_changed") {
        setLegal(data.legal);
        setC("kvkkNoticeAck", false);
        setErrors({ kvkkNoticeAck: t("Aydınlatma metni güncellendi (sürüm {v}). Lütfen okuyup yeniden onaylayın.", { v: data.legal.aydinlatma?.version ?? "?" }) });
        return;
      }
      // Ön analiz formu aynı oturumda ad, telefon ve e-postayı yeniden sormasın (URL'ye yazılmaz)
      writeContactHandoff({ fullName: `${contact.firstName.trim()} ${contact.lastName.trim()}`, phone: contact.phone, email: contact.email.trim() });
      setResult(data);
    } catch {
      setErrors({ form: t("Sorgu şu anda yapılamadı. Lütfen daha sonra tekrar deneyin.") });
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
        // Sorgu iletişim bilgisi istediği için otomatik çalışmaz: değerler dolar, ziyaretçi bilgilerini yazar
        setBlock(h.block);
        setParcel(h.parcel);
        firstFieldRef.current?.focus({ preventScroll: true });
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
    if (!q) return L("/teklif-al/");
    const p = new URLSearchParams({ ilce: q.district, ada: q.block, parsel: q.parcel });
    const info = result?.status === "ok" ? result.info : null;
    if (info?.neighbourhood) p.set("mahalle", info.neighbourhood);
    const tapu = info?.tapuNeighbourhood || q.tapuMahalle;
    if (tapu) p.set("tapu", tapu);
    return L(`/teklif-al/?${p.toString()}`);
  })();
  const est = result?.status === "ok" ? estimates(result.info, t, f) : [];
  const districtName = (slug: string) => districts.find((d) => d.slug === slug)?.name ?? "";

  return (
    <div className="grid gap-8 lg:gap-10">
      <form onSubmit={submit} noValidate className="grid gap-5 border border-white/15 bg-raised p-5 sm:grid-cols-2 md:p-7 lg:grid-cols-4">
        <label className="block text-base font-medium text-fg">
          {t("İl")}
          <input value={t("İstanbul")} disabled className={fieldCls} />
        </label>
        <label className="block text-base font-medium text-fg">
          {t("İlçe")} *
          <select value={district} onChange={(e) => setDistrict(e.target.value)} className={fieldCls} required aria-invalid={Boolean(errors.district)}>
            <option value="">{t("Seçin")}</option>
            {districts.map((d) => (
              <option key={d.slug} value={d.slug}>{d.name}</option>
            ))}
          </select>
          <Err msg={errors.district} />
        </label>
        <label className="block text-base font-medium text-fg">
          {t("Ada")} *
          <input inputMode="numeric" value={block} onChange={(e) => setBlock(e.target.value.replace(/\D/g, ""))} className={fieldCls} placeholder={t("ör. {n}", { n: 185 })} maxLength={6} aria-invalid={Boolean(errors.block)} />
          <Err msg={errors.block} />
        </label>
        <label className="block text-base font-medium text-fg">
          {t("Parsel")} *
          <input inputMode="numeric" value={parcel} onChange={(e) => setParcel(e.target.value.replace(/\D/g, ""))} className={fieldCls} placeholder={t("ör. {n}", { n: 21 })} maxLength={6} aria-invalid={Boolean(errors.block)} />
        </label>

        <fieldset className="grid gap-5 border-t border-white/10 pt-5 sm:col-span-2 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-4">
          <legend className="float-left mb-1 w-full text-[17px] leading-relaxed text-stone-600 sm:col-span-2 lg:col-span-4">
            {t("Sonucu size özel hazırlayabilmemiz için iletişim bilgilerinizi yazın.")}
          </legend>
          <label className="block text-base font-medium text-fg">
            {t("Ad")} *
            <input ref={firstFieldRef} autoComplete="given-name" value={contact.firstName} onChange={(e) => setC("firstName", e.target.value)} className={fieldCls} maxLength={40} aria-invalid={Boolean(errors.firstName)} />
            <Err msg={errors.firstName} />
          </label>
          <label className="block text-base font-medium text-fg">
            {t("Soyad")} *
            <input autoComplete="family-name" value={contact.lastName} onChange={(e) => setC("lastName", e.target.value)} className={fieldCls} maxLength={40} aria-invalid={Boolean(errors.lastName)} />
            <Err msg={errors.lastName} />
          </label>
          <label className="block text-base font-medium text-fg">
            {t("Telefon")} *
            <input type="tel" inputMode="tel" autoComplete="tel" value={contact.phone} onChange={(e) => setC("phone", e.target.value)} className={fieldCls} placeholder="0532 123 45 67" maxLength={20} aria-invalid={Boolean(errors.phone)} />
            <Err msg={errors.phone} />
          </label>
          <label className="block text-base font-medium text-fg">
            {t("E-posta")} *
            <input type="email" inputMode="email" autoComplete="email" value={contact.email} onChange={(e) => setC("email", e.target.value)} className={fieldCls} maxLength={254} aria-invalid={Boolean(errors.email)} />
            <Err msg={errors.email} />
          </label>
          {/* Bot tuzağı: kullanıcı görmez */}
          <input type="text" tabIndex={-1} autoComplete="off" value={contact.website ?? ""} onChange={(e) => setC("website", e.target.value)} className="hidden" aria-hidden="true" />
        </fieldset>

        <label className="flex min-h-11 items-start gap-3 text-[17px] leading-relaxed text-stone-600 sm:col-span-2 lg:col-span-3">
          <input type="checkbox" checked={contact.kvkkNoticeAck} onChange={(e) => setC("kvkkNoticeAck", e.target.checked)} className="mt-1.5 size-5 shrink-0 accent-gilt" aria-invalid={Boolean(errors.kvkkNoticeAck)} />
          <span>
            {t("{link} okudum; iletişim bilgilerimin ve sorguladığım ada/parselin bu kapsamda işlenmesini anladım.", { link: "\u0000" })
              .split("\u0000")
              .flatMap((part, i) =>
                i === 0
                  ? [part]
                  : [
                      <Link key="kvkk" href={L(legal.aydinlatma?.path ?? "/kvkk/")} target="_blank" className="underline">
                        {t("KVKK Aydınlatma Metni’ni")}
                      </Link>,
                      legal.aydinlatma ? ` (${t("sürüm {v}", { v: legal.aydinlatma.version })})` : "",
                      part,
                    ],
              )}{" "}
            *
            <Err msg={errors.kvkkNoticeAck} />
          </span>
        </label>
        <button type="submit" disabled={busy} className="btn btn-gilt justify-center self-start sm:col-span-2 lg:col-span-1">
          {busy ? t("Sorgulanıyor…") : t("İmar durumunu sorgula")}
        </button>
        <div className="sm:col-span-2 lg:col-span-4">
          <Turnstile action="imar_sorgu" handleRef={turnstileRef} onToken={() => {}} onError={(m) => setErrors((x) => ({ ...x, form: m }))} resetSignal={turnstileReset} />
        </div>
        {errors.form ? <p role="alert" className="text-base text-red-300 sm:col-span-2 lg:col-span-4">{t(errors.form)}</p> : null}
        <p className="text-[15px] leading-relaxed text-stone-600 sm:col-span-2 lg:col-span-4">
          {t("Ada ve parsel numarası tapu senedinizde yazar. Sorgu birkaç saniye sürebilir. Bilgileriniz yalnız size dönüş yapmak için kullanılır.")}
          {lang !== "tr" ? ` ${t("İmar kayıtları belediye sistemlerinden Türkçe olarak gelir.")}` : ""}
        </p>
      </form>

      <div ref={resultRef} aria-live="polite" aria-busy={busy} className="scroll-mt-28">
        {busy ? (
          <div className="border border-white/15 bg-raised p-6 md:p-8">
            <p className="text-lg leading-relaxed text-stone-600">{t("İBB ve ilçe belediyesinden bilgiler alınıyor…")}</p>
          </div>
        ) : !result ? null : result.status === "ok" ? (
          <article className="border border-white/15 bg-raised">
            <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 p-6 md:p-8">
              <div>
                <p className="eyebrow text-gilt">{districtName(result.query.district)}</p>
                <h2 className="display mt-2 text-3xl leading-tight text-fg md:text-4xl">
                  {t("{block} ada {parcel} parsel", { block: result.query.block, parcel: result.query.parcel })}
                </h2>
              </div>
              {result.info.plotAreaM2 ? <p className="display text-3xl text-gilt md:text-4xl">{m2(result.info.plotAreaM2)}</p> : null}
            </header>
            {result.info.polygon.length ? (
              <ParcelMap polygon={result.info.polygon} label={`${result.query.block}/${result.query.parcel}`} />
            ) : null}
            <div className="grid gap-8 p-6 md:p-8 lg:grid-cols-[1.4fr_1fr] lg:gap-12">
              <dl className="grid content-start gap-x-10 divide-y divide-white/10 md:grid-cols-2 md:divide-y-0">
                {rowsOf(result.info, t, f).map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between gap-4 py-3 md:border-b md:border-white/10">
                    <dt className="basis-1/2 text-[17px] text-stone-600">{k}</dt>
                    <dd className="basis-1/2 text-end text-lg text-fg">{v}</dd>
                  </div>
                ))}
              </dl>
              <div>
                {est.length ? (
                  <dl className="border border-gilt/40 p-5">
                    {est.map(([k, v]) => (
                      <div key={k} className="flex items-baseline justify-between gap-4 py-1.5">
                        <dt className="text-[17px] text-stone-600">{k}</dt>
                        <dd className="text-end text-xl font-medium text-gilt">{v}</dd>
                      </div>
                    ))}
                    <p className="mt-2 text-[14px] leading-relaxed text-stone-600">
                      {t("Parsel alanı × emsal / TAKS. Yola terk, çekme mesafeleri ve emsal dışı alanlar hesaba katılmamıştır; kesin değildir.")}
                    </p>
                  </dl>
                ) : null}
                {result.info.notes.map((note) => (
                  <p key={note} className="mt-4 text-[15px] leading-relaxed text-stone-600">{t(note)}</p>
                ))}
                <p className="mt-4 text-[15px] leading-relaxed text-stone-600">
                  {t("Kaynak: {source}. Bilgi amaçlıdır; resmî imar durumu belgesi ilçe belediyesinden alınır.", { source: result.info.source.name })}
                </p>
                <Link href={quoteHref} className="btn btn-gilt mt-6">
                  {t("Bu parsel için ücretsiz ön analiz iste")} <span className="dir-arrow inline-block" aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
          </article>
        ) : result.status === "multiple" ? (
          <div className="border border-white/15 bg-raised p-6 md:p-8">
            <p className="display text-2xl leading-snug text-fg">
              {t("{block} ada {parcel} parsel bu ilçede birden çok tapu mahallesinde var.", { block: result.query.block, parcel: result.query.parcel })}
            </p>
            <p className="mt-3 text-[17px] leading-relaxed text-stone-600">{t("Tapunuzda yazan mahalleyi seçin:")}</p>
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
              {result.status === "not_found" ? t("Bu ada ve parsel için kayıt bulunamadı.") : t("İmar bilgisi şu anda alınamadı.")}
            </p>
            <p className="mt-3 max-w-3xl text-[17px] leading-relaxed text-stone-600">
              {result.status === "not_found"
                ? t("İlçeyi ve numaraları tapunuzla karşılaştırın; parsel yakın zamanda ifraz veya tevhit gördüyse kayıt farklı olabilir.")
                : "message" in result ? t(result.message ?? "") : ""}{" "}
              {t("{block} ada {parcel} parsel için imar durumunu sizin adınıza çıkarıp ücretsiz ön analizle birlikte iletelim.", {
                block: result.query.block,
                parcel: result.query.parcel,
              })}
            </p>
            <Link href={quoteHref} className="btn btn-gilt mt-5">
              {t("Ücretsiz ön analiz iste")} <span className="dir-arrow inline-block" aria-hidden="true">→</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
