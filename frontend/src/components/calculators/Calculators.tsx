"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { track } from "@/lib/analytics";

/**
 * Ziyaretçiye açık ön hesaplama araçları. Hesap tamamen tarayıcıda yapılır; girilen değerler
 * sunucuya gönderilmez ve URL'ye yazılmaz (parametre URL'si üretmez: indeks hijyeni).
 * Resmî rakamlar (kaynak ve tarih sayfada yazar):
 *  - Yapı yaklaşık birim maliyetleri 2026, RG 03.02.2026/33157: III-B 21.050, IV-A 26.450 TL/m² (KDV hariç)
 *  - Yarısı Bizden (Bakanlık, 30.04.2025): konut 875.000 hibe + 875.000 kredi + 125.000 taşınma;
 *    diğer konut 1.750.000 kredi; iş yeri 437.500 + 437.500 + 125.000; diğer iş yeri 875.000 kredi
 *  - Kira yardımı İstanbul aylık 8.000 TL (Bakanlık, 22.12.2024; 2025'ten itibaren)
 */

const COST_CLASSES = [
  { id: "IIIB", label: "21,5 m'ye kadar konut (III-B) · 21.050 TL/m²", value: 21050 },
  { id: "IVA", label: "30,5–51,5 m yüksek konut (IV-A) · 26.450 TL/m²", value: 26450 },
  { id: "custom", label: "Kendi birim maliyetim", value: 0 },
];
const RENT_ISTANBUL = 8000;
const YB = { homeGrant: 875000, homeLoan: 875000, move: 125000, extraHomeLoan: 1750000, shopGrant: 437500, shopLoan: 437500, extraShopLoan: 875000 };

const tl = (n: number) => `${Math.round(n).toLocaleString("tr-TR")} TL`;
const m2 = (n: number) => `${Math.round(n).toLocaleString("tr-TR")} m²`;
const num = (s: string) => {
  const v = Number(s.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(v) && v > 0 ? v : 0;
};

function Field({ label, hint, value, onChange, suffix }: { label: string; hint?: string; value: string; onChange: (v: string) => void; suffix?: string }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink">{label}</span>
      <span className="mt-2 flex items-center border border-ink/20 bg-white focus-within:border-brand">
        <input
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-transparent px-4 py-3 text-base outline-none"
        />
        {suffix ? <span className="px-4 text-sm text-stone-500">{suffix}</span> : null}
      </span>
      {hint ? <span className="mt-1.5 block text-[13px] leading-snug text-stone-500">{hint}</span> : null}
    </label>
  );
}

function Results({ rows, note }: { rows: [string, string, boolean?][]; note?: string }) {
  return (
    <div className="bg-night p-6 text-[#ede7dc] md:p-8 print:border print:border-black print:bg-white print:text-black">
      <p className="eyebrow text-gilt print:text-black">Tahmini sonuç</p>
      <dl className="mt-4 divide-y divide-white/10 print:divide-black/20">
        {rows.map(([k, v, strong]) => (
          <div key={k} className="flex items-baseline justify-between gap-4 py-3">
            <dt className="text-[15px] font-light text-[#cfc6b6] print:text-black">{k}</dt>
            <dd className={`phone shrink-0 text-right ${strong ? "text-2xl text-gilt print:text-black" : "text-lg"}`}>{v}</dd>
          </div>
        ))}
      </dl>
      {note ? <p className="mt-4 text-[13px] leading-relaxed text-[#a69d8e] print:text-black">{note}</p> : null}
    </div>
  );
}

function Tool({ id, n, title, intro, children, result }: { id: string; n: string; title: string; intro: string; children: React.ReactNode; result: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-baslik`} className="scroll-mt-28 border-t hairline py-12 md:py-16 print:break-inside-avoid print:py-6">
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <p className="eyebrow text-brand">{n}</p>
          <h2 id={`${id}-baslik`} className="display mt-3 text-3xl leading-tight md:text-[2.6rem]">
            {title}
          </h2>
          <p className="mt-4 text-[15px] font-light leading-relaxed text-stone-600">{intro}</p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">{children}</div>
        </div>
        <div className="lg:col-span-7 lg:pt-10">{result}</div>
      </div>
    </section>
  );
}

export function Calculators() {
  // 1) Emsal ve daire kapasitesi
  const [plot, setPlot] = useState("600");
  const [far, setFar] = useState("2,07");
  const [dop, setDop] = useState("0");
  const [unit, setUnit] = useState("110");
  const [extra, setExtra] = useState("30");
  const cap = useMemo(() => {
    const net = num(plot) * (1 - Math.min(num(dop), 90) / 100);
    const emsal = net * num(far);
    const units = num(unit) ? Math.floor(emsal / num(unit)) : 0;
    return { net, emsal, gross: emsal * (1 + num(extra) / 100), units };
  }, [plot, far, dop, unit, extra]);

  // 2) Kat karşılığı paylaşım
  const [newUnits, setNewUnits] = useState("");
  const [owners, setOwners] = useState("8");
  const [share, setShare] = useState("50");
  const share2 = useMemo(() => {
    const total = num(newUnits) || cap.units;
    const ownerUnits = (total * Math.min(num(share), 100)) / 100;
    return { total, ownerUnits, perOwner: num(owners) ? ownerUnits / num(owners) : 0, contractor: total - ownerUnits };
  }, [newUnits, owners, share, cap.units]);

  // 3) İnşaat maliyeti
  const [area, setArea] = useState("");
  const [cls, setCls] = useState("IIIB");
  const [custom, setCustom] = useState("");
  const [soft, setSoft] = useState("10");
  const cost = useMemo(() => {
    const a = num(area) || cap.gross;
    const unitCost = cls === "custom" ? num(custom) : (COST_CLASSES.find((c) => c.id === cls)?.value ?? 0);
    const build = a * unitCost;
    const softCost = (build * num(soft)) / 100;
    return { a, unitCost, build, softCost, total: build + softCost };
  }, [area, cls, custom, soft, cap.gross]);

  // 4) Devlet destekleri (Yarısı Bizden + kira yardımı)
  const [homes, setHomes] = useState("1");
  const [shops, setShops] = useState("0");
  const [months, setMonths] = useState("18");
  const sup = useMemo(() => {
    const h = Math.floor(num(homes));
    const s = Math.floor(num(shops));
    const grant = (h ? YB.homeGrant : 0) + (s ? YB.shopGrant : 0);
    const loan = (h ? YB.homeLoan + (h - 1) * YB.extraHomeLoan : 0) + (s ? YB.shopLoan + (s - 1) * YB.extraShopLoan : 0);
    const move = (h ? YB.move : 0) + (s ? YB.move : 0);
    const rent = RENT_ISTANBUL * Math.floor(num(months));
    return { grant, loan, move, rent, total: grant + loan + move + rent };
  }, [homes, shops, months]);

  const print = () => {
    track("calculator_print");
    window.print();
  };

  return (
    <>
      {/* Araç listesi: sayfa içi çapalar (parametre yok) */}
      <nav aria-label="Hesaplama araçları" className="flex flex-wrap gap-2 pb-8 print:hidden">
        {[
          ["#kapasite", "Daire kapasitesi"],
          ["#kat-karsiligi", "Kat karşılığı payı"],
          ["#maliyet", "İnşaat maliyeti"],
          ["#destek", "Devlet destekleri"],
        ].map(([href, label]) => (
          <a key={href} href={href} className="eyebrow border border-ink/20 px-4 py-2.5 !text-[10px] text-ink transition-colors hover:border-brand hover:text-brand">
            {label}
          </a>
        ))}
        <button type="button" onClick={print} className="eyebrow ml-auto bg-night px-4 py-2.5 !text-[10px] text-[#ede7dc] hover:bg-brand">
          Yazdır / PDF kaydet
        </button>
      </nav>

      <Tool
        id="kapasite"
        n="01"
        title="Emsal ve daire kapasitesi"
        intro="Arsanızın imar durumundaki emsal (KAKS) değeriyle yaklaşık yapılaşma alanını ve kaç daire çıkabileceğini görün. Emsal değerini belediyenin imar durumu belgesinden öğrenebilirsiniz."
        result={
          <Results
            rows={[
              ["Net parsel alanı", m2(cap.net)],
              ["Emsale esas inşaat alanı", m2(cap.emsal)],
              ["Tahmini toplam brüt alan (emsal dışı dahil)", m2(cap.gross)],
              ["Tahmini daire sayısı", `${cap.units} daire`, true],
            ]}
            note="Emsal dışı alanlar (merdiven, asansör, otopark, balkon vb.) plan notlarına göre değişir. Kesin sonuç için imar durumu ve mimari proje gerekir."
          />
        }
      >
        <Field label="Arsa (parsel) alanı" value={plot} onChange={setPlot} suffix="m²" />
        <Field label="Emsal (KAKS)" value={far} onChange={setFar} hint="Ör. 2,07" />
        <Field label="İfraz / DOP kesintisi" value={dop} onChange={setDop} suffix="%" hint="Yoksa 0 bırakın" />
        <Field label="Ortalama daire büyüklüğü" value={unit} onChange={setUnit} suffix="m²" hint="Emsale giren alan" />
        <Field label="Emsal dışı ek alan" value={extra} onChange={setExtra} suffix="%" hint="Genelde %25–40" />
      </Tool>

      <Tool
        id="kat-karsiligi"
        n="02"
        title="Kat karşılığı paylaşım"
        intro="Yeni binada maliklere kalacak daire sayısını, anlaşılan paylaşım oranına göre hesaplayın. Toplam daire boş bırakılırsa üstteki kapasite sonucu kullanılır."
        result={
          <Results
            rows={[
              ["Yeni binadaki toplam daire", `${share2.total} daire`],
              ["Maliklere kalan toplam", `${share2.ownerUnits.toLocaleString("tr-TR", { maximumFractionDigits: 1 })} daire`, true],
              ["Malik başına ortalama", `${share2.perOwner.toLocaleString("tr-TR", { maximumFractionDigits: 2 })} daire`],
              ["Müteahhide kalan", `${share2.contractor.toLocaleString("tr-TR", { maximumFractionDigits: 1 })} daire`],
            ]}
            note="Gerçek paylaşım daire sayısına değil, her malikin arsa payına ve daire konumlarına göre yapılır; kesirli kısımlar denkleştirme (bedel veya m²) ile karşılanır."
          />
        }
      >
        <Field label="Yeni binadaki toplam daire" value={newUnits} onChange={setNewUnits} hint={`Boşsa ${cap.units} (kapasite sonucu)`} />
        <Field label="Mevcut bağımsız bölüm (malik) sayısı" value={owners} onChange={setOwners} />
        <Field label="Maliklere kalacak pay" value={share} onChange={setShare} suffix="%" hint="Sözleşmede anlaşılan oran" />
      </Tool>

      <Tool
        id="maliyet"
        n="03"
        title="İnşaat maliyeti"
        intro="Brüt inşaat alanı ve birim maliyetle yaklaşık yapım bütçesini görün. Hazır seçenekler Bakanlığın 2026 yapı yaklaşık birim maliyetleridir (KDV hariç); piyasa maliyeti genellikle daha yüksektir."
        result={
          <Results
            rows={[
              ["Brüt inşaat alanı", m2(cost.a)],
              ["Birim maliyet", `${cost.unitCost.toLocaleString("tr-TR")} TL/m²`],
              ["Yapım maliyeti", tl(cost.build)],
              ["Ek giderler", tl(cost.softCost)],
              ["Tahmini toplam (KDV hariç)", tl(cost.total), true],
            ]}
            note="Kaynak: Çevre, Şehircilik ve İklim Değişikliği Bakanlığı, 2026 Yılı Yapı Yaklaşık Birim Maliyetleri (RG 03.02.2026/33157). Arsa, peyzaj ve altyapı bu maliyetlere dahil değildir."
          />
        }
      >
        <Field label="Brüt inşaat alanı" value={area} onChange={setArea} suffix="m²" hint={`Boşsa ${m2(cap.gross)} (kapasite sonucu)`} />
        <label className="block sm:col-span-2 lg:col-span-1 xl:col-span-2">
          <span className="text-sm font-medium text-ink">Yapı sınıfı / birim maliyet</span>
          <select value={cls} onChange={(e) => setCls(e.target.value)} className="mt-2 w-full border border-ink/20 bg-white px-4 py-3 text-base outline-none focus:border-brand">
            {COST_CLASSES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        {cls === "custom" ? <Field label="Birim maliyet" value={custom} onChange={setCustom} suffix="TL/m²" /> : null}
        <Field label="Ek giderler" value={soft} onChange={setSoft} suffix="%" hint="Proje, ruhsat, yıkım, zemin etüdü, yapı denetim" />
      </Tool>

      <Tool
        id="destek"
        n="04"
        title="Devlet destekleri"
        intro="İstanbul'da Yarısı Bizden kampanyası ve kira yardımıyla alabileceğiniz yaklaşık desteği hesaplayın. Hak kazanma koşulları riskli yapı tespitine ve tapudaki hak sahipliğine bağlıdır."
        result={
          <Results
            rows={[
              ["Hibe (geri ödemesiz)", tl(sup.grant)],
              ["Kredi (geri ödemeli)", tl(sup.loan)],
              ["Taşınma desteği", tl(sup.move)],
              [`Kira yardımı (${Math.floor(num(months))} ay × ${tl(RENT_ISTANBUL)})`, tl(sup.rent)],
              ["Toplam destek", tl(sup.total), true],
            ]}
            note="Hibe yalnız ilk konut ve ilk iş yeri için verilir; diğer konutlara 1.750.000 TL, diğer iş yerlerine 875.000 TL kredi. Kira yardımının süresi başvuruda İl Müdürlüğü'nce belirlenir. Kaynaklar ve koşullar Devlet destekleri sayfasında."
          />
        }
      >
        <Field label="Riskli yapıdaki konut sayınız" value={homes} onChange={setHomes} />
        <Field label="Riskli yapıdaki iş yeri sayınız" value={shops} onChange={setShops} />
        <Field label="Tahmini inşaat süresi" value={months} onChange={setMonths} suffix="ay" hint="Kira yardımı hesabı için" />
        <p className="self-end text-[13px] text-stone-500 sm:col-span-2 lg:col-span-1 xl:col-span-2">
          Ayrıntılar: <Link href="/devlet-destekleri/" className="text-brand underline underline-offset-4">Devlet destekleri</Link>
        </p>
      </Tool>
    </>
  );
}
