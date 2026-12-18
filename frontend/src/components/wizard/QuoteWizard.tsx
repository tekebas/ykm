"use client";

import Link from "next/link";
import { useEffect, useReducer, useRef, useState } from "react";

import { track } from "@/lib/analytics";
import { withBase } from "@/lib/site";
import type { LegalVersions } from "@/lib/types";

import { AttachmentUploader } from "./AttachmentUploader";
import * as O from "./options";
import { Turnstile, TURNSTILE_SITE_KEY } from "./Turnstile";
import { uuid } from "@/lib/uuid";

type District = { name: string; slug: string };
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

const STEPS = ["Talep türü", "Konum", "Yapı", "Malik durumu", "İletişim"] as const;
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


const isLand = (f: Form) => f.building_type === "arsa";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** hasNeighbourhoods: seçilen ilçenin mahalle listesi geldiyse mahalle zorunlu (liste yoksa kilitlemeyiz) */
function stepErrors(step: number, f: Form, hasNeighbourhoods = true): Partial<Record<keyof Form, string>> {
  const e: Partial<Record<keyof Form, string>> = {};
  const req = (k: keyof Form, msg = "Lütfen seçin.") => { if (!f[k]) e[k] = msg; };
  if (step === 0) req("primary_type");
  if (step === 1) {
    req("district", "İlçe seçin.");
    if (f.district && hasNeighbourhoods) req("neighbourhood", "Mahalle seçin.");
    if (!f.ada.trim()) e.ada = "Ada no girin.";
    if (!f.parsel.trim()) e.parsel = "Parsel no girin.";
  }
  if (step === 2) {
    req("building_type"); req("construction_year"); req("risk_report_status");
    if (!isLand(f)) {
      const fc = Number(f.floor_count), uc = Number(f.unit_count);
      if (!(fc >= 1 && fc <= 40)) e.floor_count = "1-40 arası girin.";
      if (!(uc >= 1 && uc <= 500)) e.unit_count = "1-500 arası girin.";
    }
  }
  if (step === 3) { req("applicant_role"); req("agreement_level"); }
  if (step === 4) {
    if (f.full_name.trim().length < 2) e.full_name = "Adınızı girin.";
    if (f.phone.replace(/\D/g, "").length < 10) e.phone = "Geçerli bir telefon girin.";
    if (!EMAIL_RE.test(f.email.trim())) e.email = "Geçerli bir e-posta girin.";
    if (!f.kvkk_notice_ack) e.kvkk_notice_ack = "Devam etmek için onaylayın.";
  }
  return e;
}

function Choice({ name, options, value, onChange, error }: {
  name: string; options: readonly (readonly [string, string])[]; value: string; onChange: (v: string) => void; error?: string;
}) {
  return (
    <div role="radiogroup" aria-invalid={Boolean(error)} className="grid gap-2 sm:grid-cols-2">
      {options.map(([v, label]) => (
        <label key={v} className={`flex cursor-pointer items-center gap-3 border px-4 py-4 text-[17px] transition-colors ${value === v ? "border-accent bg-accent/5 text-fg" : "border-stone-200 hover:border-stone-400"}`}>
          <input type="radio" name={name} value={v} checked={value === v} onChange={() => onChange(v)} className="accent-accent" />
          {label}
        </label>
      ))}
      {error ? <p className="text-[15px] text-red-700 sm:col-span-2">{error}</p> : null}
    </div>
  );
}

const Field = ({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) => (
  <label className="block">
    <span className="eyebrow block !text-xs text-stone-600">{label}</span>
    {children}
    {error ? <span className="mt-1 block text-[15px] text-red-700">{error}</span> : null}
  </label>
);
const inputCls = "w-full border-0 border-b border-stone-300 bg-transparent px-0 py-3 text-lg focus:border-accent focus:outline-none focus:ring-0 disabled:text-stone-500";

export function QuoteWizard({ districts, legal: initialLegal }: { districts: District[]; legal: LegalVersions }) {
  const [s, dispatch] = useReducer(reducer, { step: 0, form: EMPTY, idempotencyKey: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [nb, setNb] = useState<{ district: string; items: District[] }>({ district: "", items: [] });
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileReset, setTurnstileReset] = useState(0);
  // Kullanıcıya gösterilen hukuki metin sürümleri; parmak izleri onayla birlikte gönderilir.
  const [legal, setLegal] = useState<LegalVersions>(initialLegal);
  const started = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const f = s.form;
  const done = s.done ?? null;
  const set = <K extends keyof Form>(field: K, value: Form[K]) => dispatch({ type: "set", field, value });

  // Taslağı geri yükle + rehber linklerinden ön doldurma (?ilce=kadikoy&tur=kat_karsiligi)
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
      .then((items: District[]) => setNb({ district, items }))
      .catch(() => {});
    return () => ctrl.abort();
  }, [f.district]);

  // Geri tuşu: URL değişmeden adım geri (history state ile; ?step= yok → indeks kirliliği yok)
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const step = (e.state as { ykmStep?: number } | null)?.ykmStep;
      if (typeof step === "number") dispatch({ type: "go", step });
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
    const e = stepErrors(s.step, f, neighbourhoods.length > 0);
    setErrors(e);
    if (Object.keys(e).length) return;
    if (!started.current) { started.current = true; track("wizard_start", { primary_type: f.primary_type }); }
    track("wizard_step_complete", { step: s.step + 1, primary_type: f.primary_type });
    goTo(s.step + 1);
  }

  async function submit() {
    const e = stepErrors(4, f, neighbourhoods.length > 0);
    setErrors(e);
    if (Object.keys(e).length) return;
    if (!legal.aydinlatma) {
      setServerError("Form şu an kullanılamıyor. Lütfen bizi telefonla arayın.");
      return;
    }
    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setServerError("Güvenlik doğrulaması tamamlanıyor, birkaç saniye sonra tekrar deneyin.");
      return;
    }
    setSubmitting(true);
    setServerError("");
    const qs = new URLSearchParams(window.location.search);
    const payload = {
      ...f,
      neighbourhood: f.neighbourhood || null,
      floor_count: isLand(f) ? null : Number(f.floor_count),
      unit_count: isLand(f) ? null : Number(f.unit_count),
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
          setErrors({ kvkk_notice_ack: `Metin güncellendi (sürüm ${fresh.aydinlatma?.version ?? "?"}). Lütfen okuyup yeniden onaylayın.` });
          setServerError(String(data.detail));
          return;
        }
        const fieldErrors: Partial<Record<keyof Form, string>> = {};
        for (const [k, v] of Object.entries(data)) if (k in EMPTY) fieldErrors[k as keyof Form] = String(Array.isArray(v) ? v[0] : v);
        setErrors(fieldErrors);
        setServerError(typeof data.detail === "string" ? data.detail : "Lütfen işaretli alanları kontrol edin.");
        return;
      }
      sessionStorage.removeItem(STORAGE_KEY);
      const d: Done = { public_ref: data.public_ref, upload_token: data.upload_token ?? null, at: Date.now() };
      sessionStorage.setItem(DONE_KEY, JSON.stringify(d));
      track("generate_lead", { primary_type: f.primary_type, district: f.district });
      dispatch({ type: "done", done: d });
    } catch {
      setTurnstileReset((n) => n + 1);
      setServerError("Bağlantı hatası. Bilgileriniz kaybolmadı, lütfen tekrar deneyin.");
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div role="status" className="bg-surface p-8 md:p-12">
        <h2 className="display text-4xl">Talebiniz alındı</h2>
        <p className="mt-2">Talep numaranız: <strong>{done.public_ref}</strong>. Ekibimiz en kısa sürede sizinle iletişime geçecek.</p>
        <p className="mt-2 text-[17px] text-stone-600">
          Bilgilerinizi inceleyip ön teklifinizi hazırlayacağız; hazır olduğunda size kişisel bir bağlantı göndereceğiz.
          Bağlantıdan teklifi görüntüleyebilir, PDF indirebilir ve yanıtınızı iletebilirsiniz.
        </p>
        <AttachmentUploader publicRef={done.public_ref} uploadToken={done.upload_token} />
        <button
          type="button"
          onClick={() => { sessionStorage.removeItem(DONE_KEY); window.location.reload(); }}
          className="mt-6 text-[15px] text-stone-600 underline"
        >
          Başka bir bina için yeni talep oluştur
        </button>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); if (s.step === 4) submit(); else next(); }} className="bg-surface p-6 md:p-12">
      <ol className="mb-10 flex gap-2" aria-label="Adımlar">
        {STEPS.map((label, i) => (
          <li key={label} className={`eyebrow flex-1 border-t pt-3 !text-xs ${i <= s.step ? "border-accent text-fg" : "border-stone-200 text-stone-400"}`} aria-current={i === s.step ? "step" : undefined}>
            <span className="block text-accent">{String(i + 1).padStart(2, "0")}</span><span className="hidden md:block">{label}</span>
          </li>
        ))}
      </ol>
      <h2 ref={headingRef} tabIndex={-1} className="display mb-8 text-4xl outline-none">{STEPS[s.step]}</h2>

      {/* Honeypot: ekran okuyuculardan ve kullanıcıdan gizli */}
      <input type="text" name="website" value={f.website} onChange={(e) => set("website", e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute left-[-9999px]" />

      {s.step === 0 && (
        <Choice name="primary_type" options={O.REQUEST_TYPES} value={f.primary_type} onChange={(v) => set("primary_type", v)} error={errors.primary_type} />
      )}

      {s.step === 1 && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="İl"><input className={inputCls} value="İstanbul" disabled /></Field>
          <Field label="İlçe *" error={errors.district}>
            <select className={inputCls} value={f.district} onChange={(e) => { set("district", e.target.value); set("neighbourhood", ""); }}>
              <option value="">Seçin</option>
              {districts.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
            </select>
          </Field>
          <Field label="Mahalle *" error={errors.neighbourhood}>
            <select className={inputCls} value={f.neighbourhood} onChange={(e) => set("neighbourhood", e.target.value)} disabled={!neighbourhoods.length}>
              <option value="">{neighbourhoods.length ? "Seçin" : "—"}</option>
              {neighbourhoods.map((n) => <option key={n.slug} value={n.slug}>{n.name}</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Ada *" error={errors.ada}><input className={inputCls} inputMode="numeric" maxLength={10} value={f.ada} onChange={(e) => set("ada", e.target.value)} /></Field>
            <Field label="Parsel *" error={errors.parsel}><input className={inputCls} maxLength={10} value={f.parsel} onChange={(e) => set("parsel", e.target.value)} /></Field>
          </div>
          <p className="text-[15px] leading-relaxed text-stone-600">
            Ada ve parsel numarası tapunuzda yazar. Elinizde yoksa{" "}
            <a href="https://parselsorgu.tkgm.gov.tr/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">TKGM Parsel Sorgu</a>{" "}
            veya e-Devlet&apos;ten öğrenebilirsiniz.
          </p>
        </div>
      )}

      {s.step === 2 && (
        <div className="space-y-5">
          <Choice name="building_type" options={O.BUILDING_TYPES} value={f.building_type} onChange={(v) => set("building_type", v)} error={errors.building_type} />
          <Field label="Yapım yılı *" error={errors.construction_year}>
            <select className={inputCls} value={f.construction_year} onChange={(e) => set("construction_year", e.target.value)}>
              <option value="">Seçin</option>
              {O.CONSTRUCTION_YEARS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          {!isLand(f) && (
            <div className="grid grid-cols-2 gap-4">
              <Field label="Kat sayısı *" error={errors.floor_count}><input className={inputCls} type="number" min={1} max={40} inputMode="numeric" value={f.floor_count} onChange={(e) => set("floor_count", e.target.value)} /></Field>
              <Field label="Bağımsız bölüm (daire/dükkan) *" error={errors.unit_count}><input className={inputCls} type="number" min={1} max={500} inputMode="numeric" value={f.unit_count} onChange={(e) => set("unit_count", e.target.value)} /></Field>
            </div>
          )}
          <Field label="Riskli yapı raporu *" error={errors.risk_report_status}>
            <select className={inputCls} value={f.risk_report_status} onChange={(e) => set("risk_report_status", e.target.value)}>
              <option value="">Seçin</option>
              {O.RISK_REPORT.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
        </div>
      )}

      {s.step === 3 && (
        <div className="space-y-5">
          <p className="text-[15px] font-medium">Başvuran olarak rolünüz *</p>
          <Choice name="applicant_role" options={O.APPLICANT_ROLES} value={f.applicant_role} onChange={(v) => set("applicant_role", v)} error={errors.applicant_role} />
          <p className="text-[15px] font-medium">Maliklerin ne kadarı dönüşüm konusunda anlaştı? *</p>
          <Choice name="agreement_level" options={O.AGREEMENT} value={f.agreement_level} onChange={(v) => set("agreement_level", v)} error={errors.agreement_level} />
          <p className="text-sm text-stone-500">Bilgilendirme amaçlıdır; hukuki görüş değildir.</p>
        </div>
      )}

      {s.step === 4 && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Ad soyad *" error={errors.full_name}><input className={inputCls} autoComplete="name" maxLength={80} value={f.full_name} onChange={(e) => set("full_name", e.target.value)} /></Field>
          <Field label="Telefon *" error={errors.phone}><input className={inputCls} type="tel" autoComplete="tel" inputMode="tel" placeholder="05xx xxx xx xx" value={f.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
          <Field label="E-posta * (talep özetiniz gönderilir)" error={errors.email}><input className={inputCls} type="email" autoComplete="email" value={f.email} onChange={(e) => set("email", e.target.value)} /></Field>
          <Field label="Size nasıl ulaşalım?">
            <select className={inputCls} value={f.preferred_channel} onChange={(e) => set("preferred_channel", e.target.value)}>
              <option value="">Fark etmez</option>
              {O.CHANNELS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Mesajınız (opsiyonel)"><textarea className={inputCls} rows={3} maxLength={1000} value={f.message} onChange={(e) => set("message", e.target.value)} /></Field>
          </div>
          <label className="flex items-start gap-2 text-[15px] sm:col-span-2">
            <input type="checkbox" checked={f.kvkk_notice_ack} onChange={(e) => set("kvkk_notice_ack", e.target.checked)} className="mt-1 accent-accent" />
            <span>
              <Link href={legal.aydinlatma?.path ?? "/kvkk/"} target="_blank" className="underline">KVKK Aydınlatma Metni</Link>’ni
              {legal.aydinlatma ? ` (sürüm ${legal.aydinlatma.version})` : ""} okudum. *
              {errors.kvkk_notice_ack ? <span className="block text-red-700">{errors.kvkk_notice_ack}</span> : null}
            </span>
          </label>
          {legal.acik_riza_pazarlama ? (
            <label className="flex items-start gap-2 text-[15px] sm:col-span-2">
              <input type="checkbox" checked={f.marketing_consent} onChange={(e) => set("marketing_consent", e.target.checked)} className="mt-1 accent-accent" />
              <span>
                Kampanya ve bilgilendirme iletileri almak için{" "}
                <Link href={legal.acik_riza_pazarlama.path ?? "/ticari-ileti-onayi/"} target="_blank" className="underline">açık rıza metnini</Link>{" "}
                onaylıyorum (isteğe bağlı; talebinizi etkilemez).
              </span>
            </label>
          ) : null}
          <Turnstile action="quote_submit" onToken={setTurnstileToken} onError={setServerError} resetSignal={turnstileReset} />
        </div>
      )}

      {serverError ? <p role="alert" className="mt-4 text-[15px] text-red-700">{serverError}</p> : null}

      <div className="mt-8 flex justify-between">
        <button type="button" onClick={() => goTo(s.step - 1)} disabled={s.step === 0} className="link-line text-stone-700 disabled:invisible">
          ← Geri
        </button>
        <button type="submit" disabled={submitting} className="btn btn-gilt disabled:opacity-60">
          {s.step === 4 ? (submitting ? "Gönderiliyor…" : "Ücretsiz ön analiz iste") : "Devam →"}
        </button>
      </div>
    </form>
  );
}
