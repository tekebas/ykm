/**
 * Dünya Bankası iş birliğiyle Çevre, Şehircilik ve İklim Değişikliği Bakanlığı'nın (ÇŞB) riskli yapı
 * maliklerine sağladığı kredi: "İklim ve Afetlere Dayanıklı Şehirler Projesi" (AFDİS).
 *
 * Kaynak: ÇŞB Kentsel Dönüşüm Başkanlığı, "Riskli Yapı Malikleri İçin Uygulama Kılavuzu" (06/2026,
 * kentseldirenclilik.csb.gov.tr) ve Bakanlığın 3 Nisan 2026 açıklaması. Son kontrol: 18.12.2026.
 * Rakam değişirse YALNIZ bu dosya ve content/kentsel-donusum/bilgi-bankasi/ içindeki kredi maddesi güncellenir.
 */
export const WB_LOAN = {
  /** Bağımsız bölüm başına üst limit (TL). Ekim 2025'ten önce 2.500.000 TL idi. */
  limit: 3_000_000,
  /** Aylık akdi faiz (%) */
  monthlyRatePct: 0.69,
  /** Ödemesiz dönem (ay) */
  graceMonths: 12,
  /** En uzun geri ödeme süresi (ay), eşit taksit */
  maxTermMonths: 180,
  /** Aylık taksit, belgeli hane gelirinin en çok bu oranı olabilir */
  maxInstallmentToIncome: 0.7,
  /** Teminat: kredi tutarının en az bu katı kadar 1. derece ipotek */
  mortgageMultiple: 2,
  /** Ek faiz indirimleri (yıllık puan). Sosyal ölçütlerden yalnız biri sayılır. */
  discounts: [
    { key: "tek-konut", label: "Riskli yapı dışında tapulu konutum yok", points: 0.25 },
    { key: "gelir", label: "Hane gelirim il eşiğinin altında (İstanbul: 72.314 TL)", points: 0.25 },
    { key: "sosyal", label: "Emekli, 65 yaş üstü, şehit yakını, gazi, dul/yetim, %40 engelli veya kadın hane reisi", points: 0.25 },
  ],
  epcDiscount: { A: 0.5, B: 0.25 } as Record<string, number>,
  /** Kılavuzdaki en yüksek toplam indirim (yıllık puan) */
  maxDiscountPoints: 1.25,
  /** Kapsamdaki iller (ilk etap) */
  provinces: ["İstanbul", "İzmir", "Kocaeli", "Sakarya", "Tekirdağ", "Manisa", "Kahramanmaraş"],
} as const;

export type WbLoanInput = { amount: number; titleSharePct?: number; termMonths?: number; discountKeys?: string[]; epc?: "" | "A" | "B" };

/**
 * Eşit taksitli (anüite) geri ödeme. Yıllık indirim puanı, aylık oranın 12 katından düşülüp tekrar 12'ye
 * bölünür (yaklaşım; kesin oranı banka belirler). Örnek doğrulama: 3.000.000 TL, %0,69, 180 ay → 29.156,59 TL.
 */
export function wbLoan({ amount, titleSharePct = 100, termMonths = WB_LOAN.maxTermMonths, discountKeys = [], epc = "" }: WbLoanInput) {
  const share = Math.min(Math.max(titleSharePct, 0), 100) / 100;
  const capped = Math.min(Math.max(amount, 0), WB_LOAN.limit) * share;
  const term = Math.min(Math.max(Math.round(termMonths) || WB_LOAN.maxTermMonths, 12), WB_LOAN.maxTermMonths);
  const social = WB_LOAN.discounts.filter((d) => discountKeys.includes(d.key)).reduce((sum, d) => sum + d.points, 0);
  const discountPoints = Math.min(social + (WB_LOAN.epcDiscount[epc] ?? 0), WB_LOAN.maxDiscountPoints);
  const monthlyRatePct = Math.max((WB_LOAN.monthlyRatePct * 12 - discountPoints) / 12, 0);
  const r = monthlyRatePct / 100;
  const installment = capped === 0 ? 0 : r === 0 ? capped / term : (capped * r) / (1 - Math.pow(1 + r, -term));
  return { amount: capped, termMonths: term, discountPoints, monthlyRatePct, installment, totalRepayment: installment * term };
}
