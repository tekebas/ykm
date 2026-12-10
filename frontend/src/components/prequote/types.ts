export type PreQuoteLine = {
  label: string;
  detail: string;
  quantity: string | null;
  unit: string;
  unit_price: string | null;
  amount: string | null;
};

export type PreQuoteData = {
  number: string;
  status: "sent" | "viewed" | "accepted" | "rejected" | "expired";
  status_label: string;
  can_respond: boolean;
  kind: string;
  kind_label: string;
  customer_first_name: string;
  district: string;
  neighbourhood: string;
  request_ref: string;
  sent_at: string | null;
  valid_until: string;
  summary: string;
  terms: { label: string; value: string }[];
  lines: PreQuoteLine[];
  total: string | null;
  prices_include_vat: boolean;
  assumptions: string[];
  support_program_note: string;
  disclaimer: string;
  responded_at: string | null;
  company: { name: string; phone: string; whatsapp: string; email: string };
};

const tl = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });

export const money = (v: string | null) => (v == null ? "" : `${tl.format(Number(v))} TL`);
export const qty = (v: string | null, unit: string) => (v == null ? unit : `${tl.format(Number(v))} ${unit}`.trim());
export const date = (iso: string) => new Date(iso).toLocaleDateString("tr-TR", { day: "2-digit", month: "long", year: "numeric", timeZone: "Europe/Istanbul" });
