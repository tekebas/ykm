// Backend apps/leads/choices.py ile birebir aynı tutulmalı.
export const REQUEST_TYPES = [
  ["kat_karsiligi", "Kat karşılığı"],
  ["anahtar_teslim", "Anahtar teslim / müteahhitlik"],
  ["riskli_yapi_tespiti", "Riskli yapı tespiti"],
  ["kira_destek_danismanlik", "Kira / devlet desteği danışmanlığı"],
  ["emin_degilim", "Emin değilim"],
] as const;
export const BUILDING_TYPES = [
  ["apartman", "Apartman"],
  ["mustakil", "Müstakil"],
  ["site", "Site / çok bloklu"],
  ["ticari", "Ticari / karma"],
  ["arsa", "Boş arsa"],
] as const;
export const CONSTRUCTION_YEARS = [
  ["before_2000", "2000 öncesi"],
  ["2000_2007", "2000–2007"],
  ["after_2007", "2007 sonrası"],
  ["unknown", "Bilmiyorum"],
] as const;
export const RISK_REPORT = [
  ["var", "Var"],
  ["basvuruldu", "Başvuruldu"],
  ["yok", "Yok"],
  ["unknown", "Bilmiyorum"],
] as const;
export const APPLICANT_ROLES = [
  ["malik", "Malik"],
  ["yonetici", "Yönetici / temsilci"],
  ["kiraci", "Kiracı"],
  ["diger", "Diğer"],
] as const;
export const AGREEMENT = [
  ["none", "Henüz görüşme yok"],
  ["less_half", "Yarıdan az malik"],
  ["more_half", "Yarıdan fazla (salt çoğunluk)"],
  ["all", "Tüm malikler"],
  ["unknown", "Bilmiyorum"],
] as const;
export const CHANNELS = [
  ["phone", "Telefon"],
  ["whatsapp", "WhatsApp"],
  ["email", "E-posta"],
] as const;
export const ATTACHMENT_KINDS = [
  ["photo", "Fotoğraf"],
  ["tapu", "Tapu"],
  ["risk_report", "Riskli yapı raporu"],
  ["permit", "Ruhsat / proje"],
  ["other", "Diğer"],
] as const;
