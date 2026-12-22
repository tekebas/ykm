"use client";

import Link from "next/link";
import { useEffect, useReducer, useRef, useState } from "react";

import { useLocalize, useT } from "@/i18n/client";
import type { TFunction } from "@/i18n/translate";
import { track } from "@/lib/analytics";
import { isValidPhone, latinDigits } from "@/lib/phone";
import { withBase } from "@/lib/site";
import type { LegalVersions } from "@/lib/types";

import { readContactHandoff } from "@/components/zoning/handoff";

import { AttachmentUploader } from "./AttachmentUploader";
import * as O from "./options";
import { Turnstile, TURNSTILE_SITE_KEY, type TurnstileHandle } from "./Turnstile";
import { uuid } from "@/lib/uuid";

type District = { name: string; slug: string };

/** Mahalle adı karşılaştırması: Türkçe harf, boşluk ve "mahallesi" eki yok sayılır. */
const nbKey = (s: string) =>
  s
    .toLocaleUpperCase("tr-TR")
    .replace(/[ÇĞİÖŞÜÂÎÛ]/g, (c) => ({ Ç: "C", Ğ: "G", İ: "I", Ö: "O", Ş: "S", Ü: "U", Â: "A", Î: "I", Û: "U" })[c] ?? c)
    .replace(/[^A-Z0-9]/g, "")
    .replace(/(MAHALLESI|MAH)$/, "");
type Form = {
  primary_type: string;
  extra_types: string[];
  district: string;
  neighbourhood: string;
  ada: string;
  parsel: string;
  building_type: string;
  construction_year: string;
  floor_count: string;
  unit_count: string;
  risk_report_status: string;
  applicant_role: string;
  agreement_level: string;
  full_name: string;
  phone: string;
  email: string;
  preferred_channel: string;
  message: string;
  kvkk_notice_ack: boolean;
  marketing_consent: boolean;
  website: string; // honeypot
};

const EMPTY: Form = {
  primary_type: "", extra_types: [], district: "", neighbourhood: "", ada: "", parsel: "",
  building_type: "", construction_year: "", floor_count: "", unit_count: "", risk_report_status: "",
  applicant_role: "", agreement_level: "", full_name: "", phone: "", email: "", preferred_channel: "",
  message: "", kvkk_notice_ack: false, marketing_consent: false, website: "",
};

// Kısa form (12/2026, ufuk): 2 adım. Yapı ve malik ayrıntıları formda sorulmaz; ekip görüşmede öğrenir.
const STEPS = ["Binanız", "İletişim"] as const;
const LAST = STEPS.length - 1;
const STORAGE_KEY = "ykm:wizard:v1"; // yalnız sessionStorage; kişisel veri sunucuya onaysız gitmez
// Gönderim sonrası: talep no + 24 saatlik yükleme belirteci. Sekme yenilense de belge eklenebilsin diye
// yalnız bu sekmenin sessionStorage'ında tutulur; sekme kapanınca silinir.
const DONE_KEY = "ykm:wizard:done:v1";
const UPLOAD_WINDOW_MS = 24 * 60 * 60 * 1000;
type Done = { public_ref: string; upload_token: string | null; at: number };

type State = { step: number; form: Form; idempotencyKey: string; done?: Done | null };
type Action =
  | { type: "set"; field: keyof Form; value: Form[keyof Form] }
  | { type: "go"; step: number }
  | { type: "hydrate"; state: Partial<State> }
  | { type: "done"; done: Done };

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case "set":
      return { ...s, form: { ...s.form, [a.field]: a.value } };
    case "go":
      return { ...s, step: Math.max(0, Math.min(STEPS.length - 1, a.step)) };
    case "hydrate":
      return { ...s, ...a.state, form: { ...s.form, ...(a.state.form ?? {}) } };
    case "done":
      return { ...s, done: a.done };
  }
}


const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** hasNeighbourhoods: seçilen ilçenin mahalle listesi geldiyse mahalle zorunlu (liste yoksa kilitlemeyiz) */
function stepErrors(step: number, f: Form, t: TFunction, hasNeighbourhoods = true): Partial<Record<keyof Form, string>> {
  const e: Partial<Record<keyof Form, string>> = {};
  const req = (k: keyof Form, msg = t("Lütfen seçin.")) => { if (!f[k]) e[k] = msg; };
  if (step === 0) {
    req("primary_type", t("Talep türünü seçin."));
    req("district", t("İlçe seçin."));
    if (f.district && hasNeighbourhoods) req("neighbourhood", t("Mahalle seçin."));
    if (!f.ada.trim()) e.ada = t("Ada no girin.");
    if (!f.parsel.trim()) e.parsel = t("Parsel no girin.");
  }
  if (step === LAST) {
    if (f.full_name.trim().length < 2) e.full_name = t("Adınızı girin.");
    if (!isValidPhone(f.phone)) e.phone = t("Geçerli bir telefon numarası yazın (ör. 0532 123 45 67; yurt dışı numaralarda ülke koduyla: +49…).");
    if (!EMAIL_RE.test(f.email.trim())) e.email = t("Geçerli bir e-posta girin.");
    if (!f.kvkk_notice_ack) e.kvkk_notice_ack = t("Devam etmek için onaylayın.");
  }
  return e;
}

function Choice({ name, options, value, onChange, error }: {
  name: string; options: readonly (readonly [string, string])[]; value: string; onChange: (v: string) => void; error?: string;
}) {
  const t = useT();
  return (
    <div role="radiogroup" aria-invalid={Boolean(error)} className="flex flex-wrap gap-2">
      {options.map(([v, label]) => (
        <label
          key={v}
          className={`flex min-h-12 cursor-pointer items-center border px-5 py-3 text-[17px] transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${value === v ? "border-fg bg-fg font-medium text-ground" : "border-stone-300 bg-ground hover:border-fg"}`}
        >
          <input type="radio" name={name} value={v} checked={value === v} onChange={() => onChange(v)} className="sr-only" />
          {t(label)}
        </label>
      ))}
      {error ? <p className="w-full text-[15px] text-red-700">{t(error)}</p> : null}
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  const t = useT();
  return (
    <label className="block">
      <span className="mb-2 block text-[15px] font-medium text-stone-700">{label}</span>
      {children}
      {/* Sunucu iletileri Türkçe gelir; sözlükte varsa çevrilir */}
      {error ? <span className="mt-1 block text-[15px] text-red-700">{t(error)}</span> : null}
    </label>
  );
}
const inputCls = "min-h-[3.25rem] w-full border border-stone-300 bg-ground px-4 py-3 text-lg text-fg transition-colors focus:border-fg focus:outline-none focus:ring-0 disabled:text-stone-500";

/** `uploads`: belge deposu (S3) tanımlı mı; değilse gönderim sonrası belge yükleme bölümü gösterilmez. */
export function QuoteWizard({ districts, legal: initialLegal, uploads }: { districts: District[]; legal: LegalVersions; uploads: boolean }) {
  const t = useT();
  const L = useLocalize();
  const [s, dispatch] = useReducer(reducer, { step: 0, form: EMPTY, idempotencyKey: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [nb, setNb] = useState<{ district: string; items: District[] }>({ district: "", items: [] });
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);
  const turnstileRef = useRef<TurnstileHandle | null>(null);
  // Kullanıcıya gösterilen hukuki metin sürümleri; parmak izleri onayla birlikte gönderilir.
  const [legal, setLegal] = useState<LegalVersions>(initialLegal);
  const started = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const f = s.form;
  const done = s.done ?? null;
  const set = <K extends keyof Form>(field: K, value: Form[K]) => dispatch({ type: "set", field, value });

  const pendingNb = useRef<string[]>([]);
  // Taslağı geri yükle + rehber linklerinden ön doldurma (?ilce=kadikoy&tur=kat_karsiligi&ada=12&parsel=3)
  useEffect(() => {
    try {
      const d = JSON.parse(sessionStorage.getItem(DONE_KEY) ?? "null") as Done | null;
      if (d?.public_ref && Date.now() - d.at < UPLOAD_WINDOW_MS) { dispatch({ type: "done", done: d }); return; }
      sessionStorage.removeItem(DONE_KEY);
    } catch {}
    let saved: Partial<State> = {};
    try { saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "{}"); } catch {}
    const qs = new URLSearchParams(window.location.search);
    const ilce = qs.get("ilce"), tur = qs.get("tur");
    const form: Partial<Form> = { ...(saved.form ?? {}) };
    if (ilce && districts.some((d) => d.slug === ilce)) form.district = ilce;
    if (tur && O.REQUEST_TYPES.some(([v]) => v === tur)) form.primary_type = tur;
    // İmar durumu sorgusundan gelen ada/parsel (yalnız rakam)
    const ada = qs.get("ada"), parsel = qs.get("parsel");
    if (ada && /^\d{1,6}$/.test(ada)) form.ada = ada;
    if (parsel && /^\d{1,6}$/.test(parsel)) form.parsel = parsel;
    // İmar sorgusundan gelen mahalle adları (idari, sonra tapu): mahalle listesi yüklenince eşleştirilir
    pendingNb.current = [qs.get("mahalle"), qs.get("tapu")].filter((x): x is string => Boolean(x)).map(nbKey);
    // İmar sorgusunda yazılan iletişim bilgisi (oturumda): boş alanlara konur
    const c = readContactHandoff();
    if (c) {
      form.full_name ||= c.fullName;
      form.phone ||= c.phone;
      form.email ||= c.email;
    }
    dispatch({ type: "hydrate", state: { ...saved, form: form as Form, idempotencyKey: saved.idempotencyKey || uuid().replace(/-/g, "") } });
  }, [districts]);

  useEffect(() => {
    if (s.idempotencyKey && !s.done) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  }, [s]);

  // Mahalleler yalnız ilçe seçilince çekilir; eski ilçenin listesi türetilerek gizlenir
  const neighbourhoods = nb.district === f.district ? nb.items : [];
  useEffect(() => {
    if (!f.district) return;
    const ctrl = new AbortController();
    const district = f.district;
    fetch(withBase(`/api/locations/${district}/`), { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : []))
      .then((items: District[]) => {
        setNb({ district, items });
        const want = pendingNb.current;
        if (!want.length) return;
        pendingNb.current = [];
        const hit = want.map((w) => items.find((i) => nbKey(i.name) === w)).find(Boolean);
        if (hit) dispatch({ type: "set", field: "neighbourhood", value: hit.slug });
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, [f.district]);

  // Geri tuşu: URL değişmeden adım geri (history state ile; ?step= yok → indeks kirliliği yok)
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      // İlk adımın geçmiş kaydında ykmStep yoktur: oraya dönülünce ilk adım gösterilir
      dispatch({ type: "go", step: (e.state as { ykmStep?: number } | null)?.ykmStep ?? 0 });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  function goTo(step: number) {
    dispatch({ type: "go", step });
    window.history.pushState({ ykmStep: step }, "");
    requestAnimationFrame(() => headingRef.current?.focus());
  }

  function next() {
    const e = stepErrors(s.step, f, t, neighbourhoods.length > 0);
    setErrors(e);
    if (Object.keys(e).length) return;
    if (!started.current) { started.current = true; track("wizard_start", { primary_type: f.primary_type }); }
    track("wizard_step_complete", { step: s.step + 1, primary_type: f.primary_type });
    goTo(s.step + 1);
  }

  async function submit() {
    const e = stepErrors(LAST, f, t, neighbourhoods.length > 0);
    setErrors(e);
    if (Object.keys(e).length) return;
    if (!legal.aydinlatma) {
      setServerError(t("Form şu an kullanılamıyor. Lütfen bizi telefonla arayın."));
      return;
    }
    setSubmitting(true);
    setServerError("");
    // Belirteç henüz yoksa (ilk doğrulama sürüyor ya da önceki denemede kullanıldı) gelmesini bekle
    const turnstileToken = TURNSTILE_SITE_KEY ? await turnstileRef.current?.getToken() : null;
    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setServerError(t("Güvenlik doğrulaması tamamlanamadı. Aşağıdaki güvenlik kutusu göründüyse işaretleyin, görünmediyse sayfayı yenileyip tekrar deneyin."));
      setSubmitting(false);
      return;
    }
    const qs = new URLSearchParams(window.location.search);
    const payload = {
      ...f,
      neighbourhood: f.neighbourhood || null,
      floor_count: null,
      unit_count: null,
      email: f.email.trim(),
      marketing_consent: f.marketing_consent && Boolean(legal.acik_riza_pazarlama),
      kvkk_notice_hash: legal.aydinlatma.content_hash,
      marketing_text_hash: f.marketing_consent ? (legal.acik_riza_pazarlama?.content_hash ?? "") : "",
      utm_source: qs.get("utm_source") ?? "",
      utm_medium: qs.get("utm_medium") ?? "",
      utm_campaign: qs.get("utm_campaign") ?? "",
      gclid: qs.get("gclid") ?? "",
      landing_path: window.location.pathname,
      referrer: document.referrer.slice(0, 300),
      entry_district: qs.get("ilce") ?? "",
      idempotencyKey: s.idempotencyKey,
      turnstileToken: turnstileToken ?? undefined,
    };
    try {
      const res = await fetch(withBase("/api/quote/"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) {
        setTurnstileReset((n) => n + 1); // belirteç tek kullanımlık: yeni deneme için yenile
        if (res.status === 409 && data.code === "legal_text_changed" && data.legal) {
          // Metin, kullanıcı okuduktan sonra güncellendi: güncel sürümü göster, onayı yeniden iste.
          const fresh = data.legal as LegalVersions;
          setLegal(fresh);
          set("kvkk_notice_ack", false);
          set("marketing_consent", false);
          setErrors({ kvkk_notice_ack: t("Metin güncellendi (sürüm {v}). Lütfen okuyup yeniden onaylayın.", { v: fresh.aydinlatma?.version ?? "?" }) });
          setServerError(t(String(data.detail)));
          return;
        }
        const fieldErrors: Partial<Record<keyof Form, string>> = {};
        for (const [k, v] of Object.entries(data)) if (k in EMPTY) fieldErrors[k as keyof Form] = String(Array.isArray(v) ? v[0] : v);
        setErrors(fieldErrors);
        setServerError(typeof data.detail === "string" ? t(data.detail) : t("Lütfen işaretli alanları kontrol edin."));
        return;
      }
      sessionStorage.removeItem(STORAGE_KEY);
      const d: Done = { public_ref: data.public_ref, upload_token: data.upload_token ?? null, at: Date.now() };
      sessionStorage.setItem(DONE_KEY, JSON.stringify(d));
      track("generate_lead", { primary_type: f.primary_type, district: f.district });
      dispatch({ type: "done", done: d });
    } catch {
      setTurnstileReset((n) => n + 1);
      setServerError(t("Bağlantı hatası. Bilgileriniz kaybolmadı, lütfen tekrar deneyin."));
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div role="status" className="border-t-4 border-gilt bg-surface p-8 shadow-[0_40px_80px_-50px_rgb(15_22_64/0.55)] md:p-12">
        <h2 className="display text-4xl">{t("Talebiniz alındı")}</h2>
        <p className="mt-2">
          {t("Talep numaranız:")} <strong className="phone">{done.public_ref}</strong>. {t("Ekibimiz en kısa sürede sizinle iletişime geçecek.")}
        </p>
        <p className="mt-2 text-[17px] text-stone-600">
          {t("Bilgilerinizi inceleyip ön teklifinizi hazırlayacağız; hazır olduğunda size kişisel bir bağlantı göndereceğiz. Bağlantıdan teklifi görüntüleyebilir, PDF indirebilir ve yanıtınızı iletebilirsiniz.")}
        </p>
        {uploads ? <AttachmentUploader publicRef={done.public_ref} uploadToken={done.upload_token} /> : null}
        <button
          type="button"
          onClick={() => { sessionStorage.removeItem(DONE_KEY); window.location.reload(); }}
          className="mt-6 text-[15px] text-stone-600 underline"
        >
          {t("Başka bir bina için yeni talep oluştur")}
        </button>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); if (s.step === LAST) submit(); else next(); }} className="border-t-4 border-gilt bg-surface p-6 shadow-[0_40px_80px_-50px_rgb(15_22_64/0.55)] md:p-12">
      <ol className="mb-8 flex gap-3" aria-label={t("Adımlar")}>
        {STEPS.map((label, i) => (
          <li key={label} className={`flex flex-1 items-center gap-3 border-t-2 pt-3 text-[15px] font-medium ${i <= s.step ? "border-fg text-fg" : "border-stone-200 text-stone-500"}`} aria-current={i === s.step ? "step" : undefined}>
            <span className="display text-2xl leading-none text-accent">{i + 1}</span>
            {t(label)}
          </li>
        ))}
      </ol>
      <h2 ref={headingRef} tabIndex={-1} className="display mb-7 text-4xl font-semibold outline-none md:text-5xl">
        {s.step === 0 ? t("Binanız nerede?") : t("Size nasıl ulaşalım?")}
      </h2>

      {/* Honeypot: ekran okuyuculardan ve kullanıcıdan gizli */}
      <input type="text" name="website" value={f.website} onChange={(e) => set("website", e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute start-[-9999px]" />

      {s.step === 0 && (
        <div className="space-y-6">
          <div>
            <p className="mb-2 text-[15px] font-medium text-stone-700">{t("Ne için arıyorsunuz?")} *</p>
            <Choice name="primary_type" options={O.REQUEST_TYPES} value={f.primary_type} onChange={(v) => set("primary_type", v)} error={errors.primary_type} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={`${t("İlçe (İstanbul)")} *`} error={errors.district}>
              <select className={inputCls} value={f.district} onChange={(e) => { set("district", e.target.value); set("neighbourhood", ""); }}>
                <option value="">{t("Seçin")}</option>
                {districts.map((d) => <option key={d.slug} value={d.slug}>{t(d.name)}</option>)}
              </select>
            </Field>
            <Field label={`${t("Mahalle")} *`} error={errors.neighbourhood}>
              <select className={inputCls} value={f.neighbourhood} onChange={(e) => set("neighbourhood", e.target.value)} disabled={!neighbourhoods.length}>
                <option value="">{neighbourhoods.length ? t("Seçin") : t("Önce ilçe seçin")}</option>
                {neighbourhoods.map((n) => <option key={n.slug} value={n.slug}>{n.name}</option>)}
              </select>
            </Field>
            <Field label={`${t("Ada")} *`} error={errors.ada}><input className={inputCls} inputMode="numeric" maxLength={10} value={f.ada} onChange={(e) => set("ada", latinDigits(e.target.value))} /></Field>
            <Field label={`${t("Parsel")} *`} error={errors.parsel}><input className={inputCls} maxLength={10} value={f.parsel} onChange={(e) => set("parsel", latinDigits(e.target.value))} /></Field>
          </div>
          <p className="text-[15px] leading-relaxed text-stone-600">
            {t("Ada ve parsel numarası tapunuzda yazar. Elinizde yoksa")}{" "}
            <a href="https://parselsorgu.tkgm.gov.tr/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{t("TKGM Parsel Sorgu")}</a>{" "}
            {t("veya e-Devlet'ten öğrenebilirsiniz.")}
          </p>
        </div>
      )}

      {s.step === LAST && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={`${t("Ad soyad")} *`} error={errors.full_name}><input className={inputCls} autoComplete="name" maxLength={80} value={f.full_name} onChange={(e) => set("full_name", e.target.value)} /></Field>
          <Field label={`${t("Telefon")} *`} error={errors.phone}><input className={inputCls} type="tel" autoComplete="tel" inputMode="tel" placeholder="05xx xxx xx xx" value={f.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
          <div className="sm:col-span-2"><Field label={t("E-posta * (talep özetiniz gönderilir)")} error={errors.email}><input className={inputCls} type="email" autoComplete="email" value={f.email} onChange={(e) => set("email", e.target.value)} /></Field></div>
          <div className="sm:col-span-2">
            <Field label={t("Eklemek istedikleriniz (isteğe bağlı)")}><textarea className={inputCls} rows={3} placeholder={t("Kat ve daire sayısı, binanın yaşı gibi bilgileri buraya yazabilirsiniz.")} maxLength={1000} value={f.message} onChange={(e) => set("message", e.target.value)} /></Field>
          </div>
          <label className="flex items-start gap-2 text-[15px] sm:col-span-2">
            <input type="checkbox" checked={f.kvkk_notice_ack} onChange={(e) => set("kvkk_notice_ack", e.target.checked)} className="mt-1 accent-accent" />
            <span>
              <Link href={L(legal.aydinlatma?.path ?? "/kvkk/")} target="_blank" className="underline">{t("KVKK Aydınlatma Metni’ni")}</Link>
              {legal.aydinlatma ? ` (${t("sürüm {v}", { v: legal.aydinlatma.version })})` : ""} {t("okudum.")} *
              {errors.kvkk_notice_ack ? <span className="block text-red-700">{t(errors.kvkk_notice_ack)}</span> : null}
            </span>
          </label>
          {legal.acik_riza_pazarlama ? (
            <label className="flex items-start gap-2 text-[15px] sm:col-span-2">
              <input type="checkbox" checked={f.marketing_consent} onChange={(e) => set("marketing_consent", e.target.checked)} className="mt-1 accent-accent" />
              <span>
                {t("Kampanya ve bilgilendirme iletileri almak için")}{" "}
                <Link href={L(legal.acik_riza_pazarlama.path ?? "/ticari-ileti-onayi/")} target="_blank" className="underline">{t("açık rıza metnini")}</Link>{" "}
                {t("onaylıyorum (isteğe bağlı; talebinizi etkilemez).")}
              </span>
            </label>
          ) : null}
          <Turnstile action="quote_submit" handleRef={turnstileRef} onToken={() => {}} onError={setServerError} resetSignal={turnstileReset} />
        </div>
      )}

      {serverError ? <p role="alert" className="mt-4 text-[15px] text-red-700">{serverError}</p> : null}

      <div className="mt-8 flex justify-between">
        <button type="button" onClick={() => goTo(s.step - 1)} disabled={s.step === 0} className="link-line text-stone-700 disabled:invisible">
          <span className="dir-arrow inline-block">←</span> {t("Geri")}
        </button>
        <button type="submit" disabled={submitting} className="btn btn-gilt disabled:opacity-60">
          {s.step === LAST ? (
            submitting ? t("Gönderiliyor…") : t("Ücretsiz ön analiz iste")
          ) : (
            <>
              {t("Devam")} <span className="dir-arrow inline-block">→</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
