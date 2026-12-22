"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { useIntlLocale, useLang, useLocalize, useT } from "@/i18n/client";
import type { Lang } from "@/i18n/config";
import { track } from "@/lib/analytics";
import { WB_LOAN, wbLoan } from "@/lib/support-loan";
import { activeUnitPrices, UNIT_PRICES } from "@/lib/unit-prices";

/**
 * Ziyaretçiye açık ön hesaplama araçları. Hesap tamamen tarayıcıda yapılır; girilen değerler
 * sunucuya gönderilmez ve URL'ye yazılmaz (parametre URL'si üretmez: indeks hijyeni).
 * Resmî rakamlar (kaynak ve tarih sayfada yazar):
 *  - Yapı yaklaşık birim maliyetleri 2026, RG 03.02.2026/33157: III-B 21.050, IV-A 26.450 TL/m² (KDV hariç)
 *  - Yarısı Bizden (Bakanlık, 30.04.2025): konut 875.000 hibe + 875.000 kredi + 125.000 taşınma;
 *    diğer konut 1.750.000 kredi; iş yeri 437.500 + 437.500 + 125.000; diğer iş yeri 875.000 kredi
 *  - Kira yardımı İstanbul aylık 8.000 TL (Bakanlık, 22.12.2024; 2025'ten itibaren)
 *  - Dünya Bankası destekli ÇŞB kredisi (3 milyon TL): koşullar ve formül lib/support-loan.ts'te
 */

// İstanbul'da güncel piyasa yapım maliyeti için alt sınır (firma kabulü, 12/2026). Bakanlığın 2026 resmî
// birim maliyetleri (III-B 21.050, IV-A 26.450 TL/m²) harç ve denetim hesabı içindir, piyasa maliyeti değildir.
// Değer content/kentsel-donusum/birim-fiyatlar.json dosyasından gelir (güncel tablo geldiğinde orası dolar).
const MIN_UNIT_COST = UNIT_PRICES.min_unit_cost;
// Bakanlık kira yardımı, İstanbul: 8.000 TL/ay (22.12.2024'ten beri; 13.12.2026 itibarıyla 2027 tablosu yok).
// İBB 29.11.2026'da Yarısı Bizden'e uygun maliklere aynı tutarda ek kira desteği duyurdu (22.12.2026: açıklanmış meclis kararı yok).
const RENT_ISTANBUL = 8000;
const YB = { homeGrant: 875000, homeLoan: 875000, move: 125000, extraHomeLoan: 1750000, shopGrant: 437500, shopLoan: 437500, extraShopLoan: 875000 };

/**
 * Sayı biçimi dile göre: Türkçede binlik ayırıcı nokta, ondalık virgül (2,07); İngilizce/Arapçada binlik virgül,
 * ondalık nokta (2.07). Ziyaretçinin yazdığı değer de aynı kurala göre okunur.
 */
function numberFormat(lang: Lang, intl: string) {
  const fmt = (n: number, opts?: Intl.NumberFormatOptions) => n.toLocaleString(intl, opts);
  const num = (s: string) => {
    const clean = lang === "tr" ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
    const v = Number(clean.trim());
    return Number.isFinite(v) && v > 0 ? v : 0;
  };
  return {
    fmt,
    num,
    tl: (n: number) => `${fmt(Math.round(n))} TL`,
    m2: (n: number) => `${fmt(Math.round(n))} m²`,
    dec: (n: number) => fmt(n, { maximumFractionDigits: 2 }),
  };
}

function Field({ label, hint, value, onChange, suffix }: { label: string; hint?: string; value: string; onChange: (v: string) => void; suffix?: string }) {
  return (
    <label className="block">
      <span className="text-base font-medium text-fg">{label}</span>
      <span className="mt-2 flex items-center border border-fg/20 bg-surface focus-within:border-accent">
        <input
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-transparent px-4 py-3.5 text-lg text-fg outline-none"
        />
        {suffix ? <span className="px-4 text-[15px] text-stone-500">{suffix}</span> : null}
      </span>
      {hint ? <span className="mt-1.5 block text-[15px] leading-snug text-stone-500">{hint}</span> : null}
    </label>
  );
}

function Results({ rows, note }: { rows: [string, string, boolean?][]; note?: string }) {
  const t = useT();
  const L = useLocalize();
  return (
    <div className="bg-night p-6 text-fg md:p-8 print:border print:border-black print:bg-white print:text-black">
      <p className="eyebrow text-gilt print:text-black">{t("Tahmini sonuç")}</p>
      <dl className="mt-4 divide-y divide-white/10 print:divide-black/20">
        {rows.map(([k, v, strong]) => (
          <div key={k} className="flex items-baseline justify-between gap-4 py-3">
            <dt className="text-[17px] text-stone-700 print:text-black">{k}</dt>
            <dd className={`phone shrink-0 text-end ${strong ? "text-2xl text-gilt print:text-black" : "text-lg"}`}>{v}</dd>
          </div>
        ))}
      </dl>
      {note ? <p className="mt-4 text-[15px] leading-relaxed text-stone-500 print:text-black">{note}</p> : null}
      {/* Her sonuçta: kesin veri değildir, kesin hesap için iletişim */}
      <div className="mt-6 flex flex-col gap-3 border-t border-white/15 pt-5 sm:flex-row sm:items-center sm:justify-between print:border-black/30">
        <p className="text-[15px] leading-relaxed text-fg print:text-black">
          <b className="font-medium text-gilt print:text-black">{t("Bu sonuç kesin değildir.")}</b>{" "}
          {t("Yalnızca ön fikir vermek içindir; binanıza özel kesin değerler için bizimle iletişime geçin.")}
        </p>
        <Link href={L("/iletisim/")} className="btn btn-gilt shrink-0 !px-5 !py-3 print:hidden">
          {t("İletişime geç")} <span className="dir-arrow inline-block" aria-hidden="true">→</span>
        </Link>
      </div>
    </div>
  );
}

function Tool({ id, n, title, intro, children, result }: { id: string; n: string; title: string; intro: string; children: React.ReactNode; result: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-baslik`} className="scroll-mt-28 border-t hairline py-12 md:py-16 print:break-inside-avoid print:py-6">
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <p className="eyebrow text-accent">{n}</p>
          <h2 id={`${id}-baslik`} className="display mt-3 text-3xl leading-tight md:text-[2.6rem]">
            {title}
          </h2>
          <p className="mt-4 text-[17px] leading-relaxed text-stone-600">{intro}</p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">{children}</div>
        </div>
        <div className="lg:col-span-7 lg:pt-10">{result}</div>
      </div>
    </section>
  );
}

export function Calculators() {
  const t = useT();
  const L = useLocalize();
  const lang = useLang();
  const intl = useIntlLocale();
  const { fmt, num, tl, m2, dec } = useMemo(() => numberFormat(lang, intl), [lang, intl]);
  // 1) Emsal ve daire kapasitesi
  const [plot, setPlot] = useState("600");
  const [far, setFar] = useState(() => dec(2.07));
  const [dop, setDop] = useState("0");
  const [unit, setUnit] = useState("110");
  const [extra, setExtra] = useState("30");
  const cap = useMemo(() => {
    const net = num(plot) * (1 - Math.min(num(dop), 90) / 100);
    const emsal = net * num(far);
    const units = num(unit) ? Math.floor(emsal / num(unit)) : 0;
    return { net, emsal, gross: emsal * (1 + num(extra) / 100), units };
  }, [plot, far, dop, unit, extra, num]);

  // 2) İnşaat maliyeti
  const [area, setArea] = useState("");
  const [unitInput, setUnitInput] = useState(() => fmt(MIN_UNIT_COST));
  const [soft, setSoft] = useState("10");
  const cost = useMemo(() => {
    const a = num(area) || cap.gross;
    const unitCost = Math.max(num(unitInput), MIN_UNIT_COST);
    const build = a * unitCost;
    const softCost = (build * num(soft)) / 100;
    return { a, unitCost, build, softCost, total: build + softCost };
  }, [area, unitInput, soft, cap.gross, num]);

  // 3) Devlet destekleri: Yarısı Bizden VEYA Dünya Bankası destekli ÇŞB kredisi (aynı kişi ikisinden birden yararlanamaz) + kira yardımı
  const [plan, setPlan] = useState<"yb" | "wb">("yb");
  const [homes, setHomes] = useState("1");
  const [shops, setShops] = useState("0");
  const [months, setMonths] = useState("18");
  const [ibb, setIbb] = useState(false);
  const [loanInput, setLoanInput] = useState(() => fmt(WB_LOAN.limit));
  const [titleShare, setTitleShare] = useState("100");
  const [term, setTerm] = useState(String(WB_LOAN.maxTermMonths));
  const [income, setIncome] = useState("");
  const [discounts, setDiscounts] = useState<string[]>([]);
  const [epc, setEpc] = useState<"" | "A" | "B">("");
  const sup = useMemo(() => {
    const h = Math.floor(num(homes));
    const s = Math.floor(num(shops));
    const rent = RENT_ISTANBUL * Math.floor(num(months));
    const ibbRent = ibb && plan === "yb" ? rent : 0;
    if (plan === "wb") {
      const loan = wbLoan({ amount: num(loanInput), titleSharePct: num(titleShare) || 100, termMonths: num(term), discountKeys: discounts, epc });
      const minIncome = loan.installment / WB_LOAN.maxInstallmentToIncome;
      const inc = num(income);
      return { plan, rent, ibbRent, loan, minIncome, incomeOk: inc ? inc >= minIncome : null, total: loan.amount + rent };
    }
    const grant = (h ? YB.homeGrant : 0) + (s ? YB.shopGrant : 0);
    const loanYb = (h ? YB.homeLoan + (h - 1) * YB.extraHomeLoan : 0) + (s ? YB.shopLoan + (s - 1) * YB.extraShopLoan : 0);
    const move = (h ? YB.move : 0) + (s ? YB.move : 0);
    return { plan, grant, loanYb, move, rent, ibbRent, total: grant + loanYb + move + rent + ibbRent };
  }, [plan, homes, shops, months, ibb, loanInput, titleShare, term, income, discounts, epc, num]);
  const toggleDiscount = (key: string) => setDiscounts((d) => (d.includes(key) ? d.filter((k) => k !== key) : [...d, key]));

  // Yazdırırken yalnız araçlar basılır (sayfanın geri kalanı globals.css'te gizlenir)
  const print = () => {
    track("calculator_print");
    document.body.classList.add("print-calc");
    window.addEventListener("afterprint", () => document.body.classList.remove("print-calc"), { once: true });
    window.print();
  };

  return (
    <div data-calc>
      {/* Araç listesi: sayfa içi çapalar (parametre yok) */}
      <nav aria-label={t("Hesaplama araçları")} className="flex flex-wrap gap-2 pb-8 print:hidden">
        {[
          ["#kapasite", "Daire kapasitesi"],
          ["#maliyet", "İnşaat maliyeti"],
          ["#destek", "Devlet destekleri"],
        ].map(([href, label]) => (
          <a key={href} href={href} className="eyebrow border border-fg/20 inline-flex min-h-11 items-center px-4 text-fg transition-colors hover:border-accent hover:text-accent">
            {t(label)}
          </a>
        ))}
        <button type="button" onClick={print} className="eyebrow ms-auto bg-night inline-flex min-h-11 items-center px-4 text-fg hover:bg-accent">
          {t("Yazdır / PDF kaydet")}
        </button>
      </nav>

      <div role="note" className="mb-4 border-s-2 border-gilt bg-raised px-5 py-4 text-base leading-relaxed text-fg print:border-black print:bg-white">
        <b className="font-medium">{t("Önemli:")}</b>{" "}
        {t("Bu hesaplama araçları genel varsayımlarla çalışır ve kesin veri sunmaz; sonuçlar teklif veya taahhüt yerine geçmez. İmar durumu, arsa payları, zemin ve güncel maliyetlere göre gerçek değerler farklı olabilir.")}{" "}
        <Link href={L("/iletisim/")} className="text-accent underline underline-offset-4 print:text-black">{t("Kesin bilgi için bizimle iletişime geçiniz.")}</Link>
      </div>

      <Tool
        id="kapasite"
        n="01"
        title={t("Emsal ve daire kapasitesi")}
        intro={t("Arsanızın imar durumundaki emsal (KAKS) değeriyle yaklaşık yapılaşma alanını ve kaç daire çıkabileceğini görün. Emsal değerini belediyenin imar durumu belgesinden öğrenebilirsiniz.")}
        result={
          <Results
            rows={[
              [t("Net parsel alanı"), m2(cap.net)],
              [t("Emsale esas inşaat alanı"), m2(cap.emsal)],
              [t("Tahmini toplam brüt alan (emsal dışı dahil)"), m2(cap.gross)],
              [t("Tahmini daire sayısı"), t("{n} daire", { n: cap.units }), true],
            ]}
            note={t("Emsal dışı alanlar (merdiven, asansör, otopark, balkon vb.) plan notlarına göre değişir. Kesin sonuç için imar durumu ve mimari proje gerekir.")}
          />
        }
      >
        <Field label={t("Arsa (parsel) alanı")} value={plot} onChange={setPlot} suffix="m²" />
        <Field label={t("Emsal (KAKS)")} value={far} onChange={setFar} hint={t("Ör. {n}", { n: dec(2.07) })} />
        <Field label={t("İfraz / DOP kesintisi")} value={dop} onChange={setDop} suffix="%" hint={t("Yoksa 0 bırakın")} />
        <Field label={t("Ortalama daire büyüklüğü")} value={unit} onChange={setUnit} suffix="m²" hint={t("Emsale giren alan")} />
        <Field label={t("Emsal dışı ek alan")} value={extra} onChange={setExtra} suffix="%" hint={t("Genelde %25–40")} />
      </Tool>

      <Tool
        id="maliyet"
        n="02"
        title={t("İnşaat maliyeti")}
        intro={t("Brüt inşaat alanı ve birim maliyetle yaklaşık yapım bütçesini görün. İstanbul'da bugünkü piyasa koşullarında birim maliyet en az {min} TL/m²'den başlar; malzeme ve donatı kalitesi arttıkça yükselir.", { min: fmt(MIN_UNIT_COST) })}
        result={
          <Results
            rows={[
              [t("Brüt inşaat alanı"), m2(cost.a)],
              [t("Birim maliyet"), `${fmt(cost.unitCost)} TL/m²`],
              [t("Yapım maliyeti"), tl(cost.build)],
              [t("Ek giderler"), tl(cost.softCost)],
              [t("Tahmini toplam (KDV hariç)"), tl(cost.total), true],
            ]}
            note={t("{min} TL/m² altındaki değerler hesaba {min} TL/m² olarak girer. Bakanlığın 2026 resmî birim maliyetleri ({a}–{b} TL/m²) harç ve denetim ücretleri içindir, gerçek yapım maliyetini göstermez. Arsa, peyzaj ve KDV dahil değildir.", { min: fmt(MIN_UNIT_COST), a: fmt(21050), b: fmt(26450) })}
          />
        }
      >
        <Field label={t("Brüt inşaat alanı")} value={area} onChange={setArea} suffix="m²" hint={t("Boşsa {area} (kapasite sonucu)", { area: m2(cap.gross) })} />
        <Field label={t("Birim maliyet")} value={unitInput} onChange={setUnitInput} suffix="TL/m²" hint={t("En az {min} TL/m²", { min: fmt(MIN_UNIT_COST) })} />
        {/* Güncel birim fiyat tablosu bağlandığında (lib/unit-prices.ts) kalemler hızlı seçim olarak görünür */}
        {activeUnitPrices().length ? (
          <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-1 xl:col-span-2">
            {activeUnitPrices().map((it) => (
              <button key={it.key} type="button" onClick={() => setUnitInput(fmt(it.unit_price!))} className="min-h-11 border border-fg/20 px-4 text-base text-stone-700 hover:border-gilt hover:text-gilt">
                {t(it.label)}: {fmt(it.unit_price!)}
              </button>
            ))}
          </div>
        ) : null}
        <Field label={t("Ek giderler")} value={soft} onChange={setSoft} suffix="%" hint={t("Proje, ruhsat, yıkım, zemin etüdü, yapı denetim")} />
      </Tool>

      <Tool
        id="destek"
        n="03"
        title={t("Devlet destekleri ve kredi")}
        intro={t("İstanbul'da riskli yapınızı yenilerken iki ana finansman yolu var: Yarısı Bizden (hibe + kredi) ya da Dünya Bankası iş birliğiyle Bakanlığın sağladığı 3 milyon TL'ye kadar kredi. Aynı kişi ikisinden birden yararlanamaz; hangisinin size uygun olduğunu karşılaştırın.")}
        result={
          sup.plan === "wb" ? (
            <Results
              rows={[
                [t("Kullanılabilecek kredi (tapu hissesine göre)"), tl(sup.loan.amount)],
                [t("Aylık faiz oranı"), `%${fmt(sup.loan.monthlyRatePct, { minimumFractionDigits: 2, maximumFractionDigits: 3 })}`],
                ...(sup.loan.discountPoints ? ([[t("Uygulanan faiz indirimi (yıllık)"), t("{n} puan", { n: fmt(sup.loan.discountPoints) })]] as [string, string][]) : []),
                [t("İlk {n} ay", { n: WB_LOAN.graceMonths }), t("Ödemesiz")],
                [t("Aylık taksit ({n} ay)", { n: sup.loan.termMonths }), tl(sup.loan.installment), true],
                [t("Toplam geri ödeme"), tl(sup.loan.totalRepayment)],
                [t("Gereken en az belgeli hane geliri"), t("{amount} / ay", { amount: tl(sup.minIncome) })],
                ...(sup.incomeOk === null ? [] : ([[t("Gelir koşulu"), sup.incomeOk ? t("Karşılanıyor") : t("Karşılanmıyor")]] as [string, string][])),
                [t("Bakanlık kira yardımı ({n} ay × {amount})", { n: Math.floor(num(months)), amount: tl(RENT_ISTANBUL) }), tl(sup.rent)],
              ]}
              note={t("Koşullar Bakanlığın \"Riskli Yapı Malikleri İçin Uygulama Kılavuzu\"ndan (İklim ve Afetlere Dayanıklı Şehirler Projesi): bağımsız bölüm başına en çok 3.000.000 TL, aylık %0,69 faiz, ilk 12 ay ödemesiz, en çok 180 ay eşit taksit, taksit belgeli hane gelirinin %70'ini aşamaz, kredi tutarının en az iki katı ipotek. Her hak sahibi yalnız bir bağımsız bölüm için başvurabilir. İndirimli oran hesabı yaklaşıktır; kesin taksiti protokollü banka belirler.")}
            />
          ) : (
            <Results
              rows={[
                [t("Hibe (geri ödemesiz)"), tl(sup.grant ?? 0)],
                [t("Kredi (geri ödemeli)"), tl(sup.loanYb ?? 0)],
                [t("Taşınma desteği"), tl(sup.move ?? 0)],
                [t("Bakanlık kira yardımı ({n} ay × {amount})", { n: Math.floor(num(months)), amount: tl(RENT_ISTANBUL) }), tl(sup.rent)],
                ...(ibb ? ([[t("İBB ek kira desteği (aynı tutar)"), tl(sup.ibbRent)]] as [string, string][]) : []),
                [t("Toplam destek"), tl(sup.total), true],
              ]}
              note={t("Yarısı Bizden 31 Aralık 2027'ye kadar geçerli. Hibe yalnız ilk konut ve ilk iş yeri için verilir; diğer konutlara 1.750.000 TL, diğer iş yerlerine 875.000 TL kredi. Kira yardımı 2026'daki son resmî tutarla (aylık 8.000 TL) hesaplanır; 2027 tablosu henüz açıklanmadı. İBB ek kira desteği duyuruldu, açıklanmış bir meclis kararı yok. İBB'nin geri ödemesiz inşaat desteği bu hesaba dahil değildir.")}
            />
          )
        }
      >
        <fieldset className="sm:col-span-2 lg:col-span-1 xl:col-span-2">
          <legend className="text-base font-medium text-fg">{t("Destek seçeneği")}</legend>
          <div className="mt-2 grid gap-2">
            {(
              [
                ["yb", "Yarısı Bizden", "875.000 TL hibe + 875.000 TL kredi + 125.000 TL taşınma"],
                ["wb", "Dünya Bankası destekli Bakanlık kredisi", "3.000.000 TL'ye kadar, aylık %0,69, 180 ay"],
              ] as const
            ).map(([key, label, desc]) => (
              <label key={key} className={`flex cursor-pointer items-start gap-3 border px-4 py-3.5 transition-colors ${plan === key ? "border-gilt bg-surface" : "border-fg/20 hover:border-fg/40"}`}>
                <input type="radio" name="destek-plani" checked={plan === key} onChange={() => setPlan(key)} className="mt-1 size-5 accent-[var(--color-accent)]" />
                <span>
                  <span className="block text-base font-medium text-fg">{t(label)}</span>
                  <span className="block text-[15px] leading-snug text-stone-600">{t(desc)}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {plan === "yb" ? (
          <>
            <Field label={t("Riskli yapıdaki konut sayınız")} value={homes} onChange={setHomes} />
            <Field label={t("Riskli yapıdaki iş yeri sayınız")} value={shops} onChange={setShops} />
          </>
        ) : (
          <>
            <Field label={t("Talep edilen kredi")} value={loanInput} onChange={setLoanInput} suffix="TL" hint={t("Bağımsız bölüm başına en çok {n} TL", { n: fmt(WB_LOAN.limit) })} />
            <Field label={t("Tapudaki hisseniz")} value={titleShare} onChange={setTitleShare} suffix="%" hint={t("Kredi hisse oranında kullandırılır")} />
            <Field label={t("Vade")} value={term} onChange={setTerm} suffix={t("ay")} hint={t("En çok {n} ay", { n: WB_LOAN.maxTermMonths })} />
            <Field label={t("Belgeli aylık hane geliri")} value={income} onChange={setIncome} suffix="TL" hint={t("İsteğe bağlı; gelir koşulunu kontrol eder")} />
            <fieldset className="sm:col-span-2 lg:col-span-1 xl:col-span-2">
              <legend className="text-base font-medium text-fg">{t("Faiz indirimi koşulları")}</legend>
              <div className="mt-2 grid gap-1">
                {WB_LOAN.discounts.map((d) => (
                  <label key={d.key} className="flex min-h-11 cursor-pointer items-start gap-3 py-1.5 text-base leading-snug text-stone-700">
                    <input type="checkbox" checked={discounts.includes(d.key)} onChange={() => toggleDiscount(d.key)} className="mt-0.5 size-5 shrink-0 accent-[var(--color-accent)]" />
                    <span>{t(d.label)} <span className="text-stone-500">({t("yıllık {n} puan", { n: fmt(d.points) })})</span></span>
                  </label>
                ))}
                <label className="mt-2 block text-base text-stone-700">
                  {t("Yeni binanın Enerji Kimlik Belgesi")}
                  <select value={epc} onChange={(e) => setEpc(e.target.value as "" | "A" | "B")} className="mt-2 block w-full border border-fg/20 bg-surface px-4 py-3 text-base text-fg outline-none focus:border-accent">
                    <option value="">{t("Bilmiyorum / C ve altı")}</option>
                    <option value="A">{t("A sınıfı (yıllık {n} puan)", { n: dec(0.5) })}</option>
                    <option value="B">{t("B sınıfı (yıllık {n} puan)", { n: dec(0.25) })}</option>
                  </select>
                </label>
              </div>
            </fieldset>
          </>
        )}
        <Field label={t("Tahmini inşaat süresi")} value={months} onChange={setMonths} suffix={t("ay")} hint={t("Kira yardımı hesabı için")} />
        {plan === "yb" ? (
          <label className="flex min-h-11 items-start gap-3 text-base leading-snug text-fg sm:col-span-2 lg:col-span-1 xl:col-span-2">
            <input type="checkbox" checked={ibb} onChange={(e) => setIbb(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--color-accent)]" />
            <span>{t("İBB ek kira desteğini de ekle (Bakanlık tutarı kadar; 29.11.2026'da duyuruldu)")}</span>
          </label>
        ) : null}
        <p className="self-end text-[15px] text-stone-500 sm:col-span-2 lg:col-span-1 xl:col-span-2">
          {t("Ayrıntılar:")}{" "}
          <Link href={L("/devlet-destekleri/")} className="text-accent underline underline-offset-4">{t("Devlet destekleri")}</Link>
          {" · "}
          <Link href={L("/kentsel-donusum/bilgi-bankasi/dunya-bankasi-destekli-3-milyon-tl-kredi/")} className="text-accent underline underline-offset-4">{t("3 milyon TL kredi koşulları")}</Link>
        </p>
      </Tool>
    </div>
  );
}
