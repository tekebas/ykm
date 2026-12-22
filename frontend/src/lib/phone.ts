/** Arapça ve Farsça klavyenin rakamlarını (٠-٩, ۰-۹) 0-9'a çevirir; diğer karakterlere dokunmaz. */
export const latinDigits = (s: string) =>
  s.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (c) => String((c.codePointAt(0) ?? 0) & 0xf));

/**
 * Telefon ön denetimi; backend `apps.leads.serializers.normalize_phone` ile aynı kural:
 * "+" ya da "00" ile başlayan numara ülke koduyla, diğerleri Türkiye numarası olarak okunur.
 */
export function isValidPhone(raw: string): boolean {
  const s = latinDigits(raw).replace(/[^\d+]/g, "");
  const digits = s.replace(/\D/g, "");
  const intl = s.startsWith("+") ? digits : s.startsWith("00") ? digits.slice(2) : null;
  if (intl !== null && !intl.startsWith("90")) return /^[1-9]\d{7,14}$/.test(intl);
  return /^[2-5]\d{9}$/.test((intl ?? digits).replace(/^90/, "").replace(/^0/, ""));
}
