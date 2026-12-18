import data from "../../content/kentsel-donusum/birim-fiyatlar.json";

/**
 * m² birim fiyatları: HESAPLAMA GİRDİSİ SÖZLEŞMESİ (backlog).
 *
 * TODO(birim-fiyat): Güncel birim fiyat tablosu iletildiğinde content/kentsel-donusum/birim-fiyatlar.json
 * doldurulur: `status: "active"`, her kalemde `unit_price`, `source` ve `updated`. Kod değişmez:
 * hesaplayıcı (components/calculators/Calculators.tsx) alt sınırı ve kalemleri buradan okur.
 * Ayrıntı: CLAUDE.md > Bekleyen entegrasyonlar.
 */
export type UnitPriceItem = { key: string; label: string; unit_price: number | null };
export type UnitPriceTable = {
  status: "placeholder" | "active";
  updated: string;
  currency: "TRY";
  unit: string;
  /** Hesaplayıcının kabul ettiği en düşük birim maliyet (TL/m²) */
  min_unit_cost: number;
  items: UnitPriceItem[];
  source: { name: string; date: string; url?: string } | null;
};

export const UNIT_PRICES = data as UnitPriceTable;

/** Tablo bağlandıysa fiyatı girilmiş kalemler; yer tutucu durumda boş dizi. */
export const activeUnitPrices = () => (UNIT_PRICES.status === "active" ? UNIT_PRICES.items.filter((i) => i.unit_price) : []);
